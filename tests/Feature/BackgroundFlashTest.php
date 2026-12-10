<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BackgroundFlashTest extends TestCase
{
    use RefreshDatabase;

    public function test_notification_polling_preserves_validation_and_success_for_the_interactive_page(): void
    {
        $this->withoutVite();
        $user = User::factory()->create(['role_code' => 'SECRETARY', 'department' => 'ADM', 'capabilities' => ['manage_letters']]);
        $letter = ['applicant_name' => 'QA', 'department' => 'ADM', 'letter_type' => 'LUT', 'submission_key' => (string) Str::uuid(), 'on' => '2026-10-21', 'subject' => 'Fictitious letter', 'recipient' => 'Fictitious recipient'];
        $this->actingAs($user)->post('/letters', $letter)->assertRedirect();
        $this->getJson('/notifications')->assertOk()->assertSessionHas('success');
        $this->get('/letters')->assertOk()->assertInertia(fn (Assert $page) => $page->where('flash.success', 'Register surat keluar tersimpan. LUT/1/1300-A/2026')->where('registered.number', 'LUT/1/1300-A/2026'));
        $this->get('/letters')->assertOk()->assertInertia(fn (Assert $page) => $page->where('flash.success', null));
        $this->post('/letters', [...$letter, 'number' => 'CUSTOM'])->assertRedirect();
        $this->getJson('/notifications?after=0')->assertOk();
        $this->get('/letters')->assertOk()->assertInertia(fn (Assert $page) => $page->has('errors.number'));
    }
}
