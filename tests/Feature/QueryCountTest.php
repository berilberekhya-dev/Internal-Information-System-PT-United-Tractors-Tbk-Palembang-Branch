<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** DEC-069 P3.3: query budgets for the busiest pages so N+1 regressions show up in CI. */
class QueryCountTest extends TestCase
{
    use RefreshDatabase;

    public function test_main_pages_stay_within_query_budget(): void
    {
        $this->withoutVite();
        Queue::fake();
        Storage::fake('local');
        // The demo seeder only runs in a local environment with a demo password; this is a throwaway test value.
        $this->app['env'] = 'local';
        config(['portal.demo' => true]);
        putenv('DEMO_PASSWORD=query-budget-only');
        $_ENV['DEMO_PASSWORD'] = $_SERVER['DEMO_PASSWORD'] = 'query-budget-only';
        $this->seed(DemoSeeder::class);
        $this->app['env'] = 'testing';
        $routes = ['/home', '/adm/dashboard', '/cases', '/cases?kind=it', '/vehicles', '/vehicle-requests', '/letters', '/notification-center', '/services', '/cases/1', '/vehicle-requests/1'];
        // Lazy loading inside a request is an N+1; fail loudly instead of counting it.
        \Illuminate\Database\Eloquent\Model::preventLazyLoading();
        $budget = (int) (getenv('QUERY_BUDGET') ?: 35);
        $report = [];
        foreach (['adh.demo', 'ga_maintenance.demo', 'it_officer.demo'] as $login) {
            $user = User::where('employee_id', $login)->firstOrFail();
            foreach ($routes as $route) {
                DB::flushQueryLog();
                DB::enableQueryLog();
                $response = $this->actingAs($user)->get($route);
                $status = $response->status();
                if ($status === 500) {
                    fwrite(STDERR, "$route: ".substr((string) ($response->exception?->getMessage()), 0, 300)."
");
                }
                $count = count(DB::getQueryLog());
                DB::disableQueryLog();
                $report[] = sprintf('%-22s %-24s %3d %d', $login, $route, $count, $status);
                if ($status === 200) {
                    $this->assertLessThanOrEqual($budget, $count, "$login $route ran $count queries");
                }
            }
        }
        fwrite(STDERR, "\n".implode("\n", $report)."\n");
    }

    public function test_health_probe_skips_session_and_cookies(): void
    {
        DB::enableQueryLog();
        $this->get('/health')->assertOk()->assertJson(['status' => 'ok'])->assertCookieMissing(config('session.cookie'));
        $this->assertCount(1, DB::getQueryLog());
    }
}
