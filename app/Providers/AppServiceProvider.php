<?php

namespace App\Providers;

use App\Services\AttachmentService;
use App\Support\PublicSession;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(AttachmentService::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if (! $this->app->environment('local', 'testing') && config('portal.demo')) {
            throw new \RuntimeException('PORTAL_DEMO_MODE wajib false di staging/production.');
        }

        // Verification code limits. Fictitious @example.test simulation (local/testing only) is unlimited so
        // prepilot demos and tests can repeat the flow; real mailboxes keep the production limits.
        RateLimiter::for('public-code', fn (Request $r) => PublicSession::simulates($r->input('email'))
            ? Limit::none() : Limit::perMinutes(10, 12)->by('public-code|'.$r->ip()));
        RateLimiter::for('public-verify', fn (Request $r) => PublicSession::simulates($r->session()->get('public_challenge.email'))
            ? Limit::none() : Limit::perMinutes(10, 30)->by('public-verify|'.$r->ip()));
    }
}
