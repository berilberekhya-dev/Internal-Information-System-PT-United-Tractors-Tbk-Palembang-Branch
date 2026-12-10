<?php

namespace App\Http\Controllers;

use App\Services\DataReadiness;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DataReadinessController extends Controller
{
    public function __invoke(Request $r, DataReadiness $service)
    {
        abort_unless(count(array_intersect($r->user()->effectiveCapabilities(), ['manage_users', 'manage_vehicles', 'manage_assets', 'manage_information'])) > 0, 403);

        return Inertia::render('DataReadiness', $service->inspect($r->user()));
    }
}
