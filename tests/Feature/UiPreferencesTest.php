<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\CaseRecord;
use App\Models\PortalNotification;
use App\Models\Team;
use App\Models\User;
use App\Models\Vehicle;
use App\Services\EventService;
use App\Services\FixtureRefreshService;
use App\Support\FixtureCatalog;
use App\Support\InspectionCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UiPreferencesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Queue::fake();
    }

    public function test_guest_preferences_are_validated_and_login_errors_follow_language(): void
    {
        $this->patchJson('/preferences', ['theme' => 'dark', 'locale' => 'en'])
            ->assertOk()->assertJson(['theme' => 'dark', 'locale' => 'en'])
            ->assertCookie('portal_theme')->assertCookie('portal_locale');
        $this->patchJson('/preferences', ['theme' => 'invalid', 'locale' => 'invalid'])->assertUnprocessable();
        $this->withCookie('portal_locale', 'en')->post('/login', ['employee_id' => 'missing', 'password' => 'incorrect'])
            ->assertSessionHasErrors(['employee_id' => 'Employee ID or password is incorrect.']);
    }

    public function test_preferences_only_change_the_current_account_and_survive_requests(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $this->actingAs($user)->patchJson('/preferences', [
            'theme' => 'dark', 'locale' => 'en', 'user_id' => $other->id,
            'role_code' => 'BM', 'capabilities' => ['manage_users'],
        ])->assertOk();
        $this->assertSame('dark', $user->fresh()->theme);
        $this->assertSame('en', $user->fresh()->locale);
        $this->assertSame('MECHANIC', $user->fresh()->role_code);
        $this->assertSame([], $user->fresh()->capabilities);
        $this->assertSame('system', $other->fresh()->theme);
        $this->withCookie('portal_locale', 'id')->get('/beranda')->assertInertia(fn (Assert $page) => $page
            ->where('preferences.locale', 'en')->where('preferences.theme', 'dark'));
    }

    public function test_font_size_defaults_cookie_validation_and_legacy_guest_request(): void
    {
        $this->get('/masuk')->assertSee('data-font-size="medium"', false);
        $this->patchJson('/preferences', ['theme' => 'light', 'locale' => 'id', 'font_size' => 'large'])
            ->assertOk()->assertJsonPath('font_size', 'large')->assertCookie('portal_font_size');
        $this->withCredentials()->withCookie('portal_font_size', 'small')->patchJson('/preferences', ['theme' => 'dark', 'locale' => 'en'])
            ->assertOk()->assertJsonPath('font_size', 'small');
        foreach (['giant', '', null, 120] as $invalid) {
            $this->patchJson('/preferences', ['theme' => 'light', 'locale' => 'id', 'font_size' => $invalid])
                ->assertUnprocessable()->assertJsonValidationErrors('font_size');
        }
    }

    public function test_font_size_is_account_scoped_preserved_by_legacy_requests_and_present_before_paint(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $this->assertSame('medium', $user->fresh()->font_size);
        $this->actingAs($user)->patchJson('/preferences', ['theme' => 'dark', 'locale' => 'id', 'font_size' => 'large', 'user_id' => $other->id])
            ->assertOk()->assertJsonPath('font_size', 'large');
        $this->assertSame('large', $user->fresh()->font_size);
        $this->assertSame('medium', $other->fresh()->font_size);
        $this->patchJson('/preferences', ['theme' => 'light', 'locale' => 'id'])->assertOk()->assertJsonPath('font_size', 'large');
        $this->withCookie('portal_font_size', 'small')->get('/beranda')
            ->assertSee('data-font-size="large"', false)->assertCookie('portal_font_size')
            ->assertInertia(fn (Assert $page) => $page->where('preferences.font_size', 'large'));
        $this->actingAs($other)->withCookie('portal_font_size', 'large')->get('/beranda')
            ->assertInertia(fn (Assert $page) => $page->where('preferences.font_size', 'medium'));
    }

    public function test_gate_font_size_uses_browser_cookie_without_exposing_or_changing_portal_account(): void
    {
        $user = User::factory()->create(['font_size' => 'large']);
        $this->actingAs($user)->withCookie('portal_font_size', 'small')->get('/gate')
            ->assertSee('data-font-size="small"', false)
            ->assertInertia(fn (Assert $page) => $page->where('auth.user', null)->where('preferences.font_size', 'small'));
        $this->assertSame('large', $user->fresh()->font_size);
        $this->withCookie('portal_font_size', 'invalid')->get('/gate')
            ->assertInertia(fn (Assert $page) => $page->where('preferences.font_size', 'medium'));
    }

    public function test_personal_assets_remain_personal_for_managers_and_staff_cannot_force_management(): void
    {
        $manager = User::factory()->create(['capabilities' => ['manage_assets']]);
        $staff = User::factory()->create();
        $own = Asset::create(['asset_number' => 'UT-OWN', 'serial_number' => 'SN-OWN', 'material' => 'laptop', 'brand' => 'Lenovo', 'location' => 'ADM', 'user_id' => $manager->id, 'pic_id' => $manager->id]);
        Asset::create(['asset_number' => 'UT-OTHER', 'serial_number' => 'SN-OTHER', 'material' => 'laptop', 'brand' => 'HP', 'location' => 'Service', 'user_id' => $staff->id, 'pic_id' => $staff->id]);
        $this->actingAs($manager)->get('/aset?scope=mine')->assertInertia(fn (Assert $page) => $page
            ->has('assets.data', 1)->where('assets.data.0.id', $own->id)->where('scope', 'mine'));
        $this->get('/aset?scope=manage')->assertInertia(fn (Assert $page) => $page->has('assets.data', 2));
        $this->actingAs($staff)->get('/aset?scope=manage')->assertForbidden();
        $this->get('/aset?scope=mine')->assertInertia(fn (Assert $page) => $page->has('assets.data', 1));
    }

    public function test_case_scopes_separate_personal_team_and_branch_without_granting_access(): void
    {
        $it = User::factory()->create();
        $reporter = User::factory()->create();
        $head = User::factory()->create(['role_code' => 'ADH', 'department' => 'ADM']);
        $team = Team::create(['code' => 'IT', 'name' => 'IT Support']);
        $otherTeam = Team::create(['code' => 'GA', 'name' => 'General Affairs']);
        $team->users()->attach($it);
        foreach ([[$it, $team], [$reporter, $team], [$reporter, $otherTeam]] as [$user, $destination]) {
            CaseRecord::create(['kind' => 'it', 'reporter_id' => $user->id, 'team_id' => $destination->id, 'title' => 'Perangkat bermasalah', 'description' => 'Mohon diperiksa.', 'status' => 'open', 'stage' => 'assigned']);
        }
        $this->actingAs($it)->get('/cases?kind=it&scope=mine')->assertInertia(fn (Assert $page) => $page->has('records.data', 1));
        $this->get('/cases?kind=it&scope=team')->assertInertia(fn (Assert $page) => $page->has('records.data', 2));
        $this->get('/cases?scope=all')->assertForbidden();
        $this->actingAs($reporter)->get('/cases?scope=team')->assertForbidden();
        $this->actingAs($head)->get('/cases?scope=all')->assertInertia(fn (Assert $page) => $page->has('records.data', 3));
    }

    public function test_notification_keys_keep_deduplication_and_broadcast_text_is_literal(): void
    {
        $user = User::factory()->create();
        $events = app(EventService::class);
        $events->notify([$user->id], 'case.created:123', 'Laporan baru untuk tim', 'Tulisan asli pelapor', '/cases/123');
        $events->notify([$user->id], 'case.created:123', 'Laporan baru untuk tim', 'Tulisan asli pelapor', '/cases/123');
        $events->notify([$user->id], 'broadcast:123', 'Judul saya', 'Teks saya', '/home');
        $events->publishPending();
        $this->assertSame(2, PortalNotification::count());
        $system = PortalNotification::where('dedupe_key', 'case.created:123:'.$user->id)->firstOrFail();
        $this->assertSame('Laporan baru untuk tim', $system->payload['title_key']);
        $this->assertSame('Tulisan asli pelapor', $system->payload['body']);
        $broadcast = PortalNotification::where('dedupe_key', 'broadcast:123:'.$user->id)->firstOrFail();
        $this->assertArrayNotHasKey('title_key', $broadcast->payload);
    }

    public function test_consent_contains_exact_language_and_version_without_mutating_old_catalog(): void
    {
        $en = InspectionCatalog::consent('en');
        $id = InspectionCatalog::consent('id');
        $this->assertSame('p2h-v2', $en['version']);
        $this->assertSame('en', $en['locale']);
        $this->assertStringStartsWith('I truthfully declare', $en['unit']);
        $this->assertSame(InspectionCatalog::CONSENT['unit'], $id['unit']);
        $this->assertSame('p2h-v1', InspectionCatalog::CONSENT['version']);
    }

    public function test_fixture_refresh_is_idempotent_and_preserves_custom_master_fields(): void
    {
        $this->app['env'] = 'local';
        config(['portal.demo' => true]);
        $user = User::factory()->create(['employee_id' => 'warehouse.demo', 'role_code' => 'WAREHOUSE', 'name' => 'Demo · Warehouse', 'location' => 'Palembang (demo)']);
        $custom = User::factory()->create(['employee_id' => 'ga_officer.demo', 'role_code' => 'GA_OFFICER', 'name' => 'Nama pilihan pengguna']);
        $vehicle = Vehicle::create(['plate' => 'DEMO-010', 'name' => 'Unit demo 10', 'kind' => 'shared', 'approver_id' => $user->id, 'version' => 7, 'current_borrower_id' => $custom->id]);
        $asset = Asset::create(['asset_number' => 'DEMO-IT-001', 'serial_number' => 'DEMO-SN-0001', 'material' => 'laptop', 'brand' => 'Merek pilihan pengguna', 'location' => 'Lokasi pilihan pengguna', 'user_id' => $user->id, 'pic_id' => $custom->id, 'version' => 9]);
        $service = app(FixtureRefreshService::class);
        $this->assertCount(3, $service->refresh());
        $this->assertSame('DEMO-010', $vehicle->fresh()->plate);
        $this->assertCount(3, $service->refresh(true));
        $this->assertSame(FixtureCatalog::NAMES['WAREHOUSE'], $user->fresh()->name);
        $this->assertSame('warehouse.demo', $user->fresh()->employee_id);
        $this->assertSame('Nama pilihan pengguna', $custom->fresh()->name);
        $this->assertSame(7, $vehicle->fresh()->version);
        $this->assertSame($custom->id, $vehicle->fresh()->current_borrower_id);
        $this->assertSame('Merek pilihan pengguna', $asset->fresh()->brand);
        $this->assertSame('Lokasi pilihan pengguna', $asset->fresh()->location);
        $this->assertSame(9, $asset->fresh()->version);
        $this->assertSame([], $service->refresh(true));
    }

    public function test_fixture_refresh_is_rejected_outside_local_development(): void
    {
        config(['portal.demo' => true]);
        $this->expectException(\RuntimeException::class);
        app(FixtureRefreshService::class)->refresh(true);
    }
}
