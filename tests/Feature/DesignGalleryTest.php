<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DesignGalleryTest extends TestCase
{
    public function test_component_gallery_exists_outside_production(): void
    {
        $this->withoutVite();
        $this->get('/dev/komponen')->assertOk()->assertInertia(fn (Assert $page) => $page->component('Dev/Components'));
    }
}
