<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class PrivateStorageRouteTest extends TestCase
{
    public function test_private_disk_cannot_be_read_through_framework_storage_routes_even_with_a_signed_url(): void
    {
        $this->withoutVite();
        Storage::fake('local');
        Storage::disk('local')->put('evidence/private-test.png', 'private test evidence');
        $url = Route::has('storage.local')
            ? URL::temporarySignedRoute('storage.local', now()->addMinute(), ['path' => 'evidence/private-test.png'], false)
            : '/storage/evidence/private-test.png';
        $this->get($url)->assertNotFound();
    }
}
