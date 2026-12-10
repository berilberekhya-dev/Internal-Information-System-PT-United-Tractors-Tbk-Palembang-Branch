<?php

namespace Tests;

use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    public function actingAs(Authenticatable $user, $guard = null)
    {
        // actingAs models a fresh authentication; explicit stale-hash tests override this with withSession.
        $this->app['session']->put('password_hash_'.($guard ?? config('auth.defaults.guard')), $user->getAuthPassword());

        return parent::actingAs($user, $guard);
    }
}
