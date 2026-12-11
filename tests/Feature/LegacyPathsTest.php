<?php

namespace Tests\Feature;

use App\Models\Team;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LegacyPathsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    public function test_every_renamed_page_answers_301_to_its_new_path_and_keeps_the_query(): void
    {
        $map = ['/login' => '/masuk', '/home' => '/beranda', '/services' => '/layanan', '/notification-center' => '/kotak-masuk', '/settings' => '/pengaturan',
            '/adm/dashboard' => '/dasbor', '/letters' => '/surat', '/letters/create' => '/surat/baru', '/assets' => '/aset', '/stocktakes' => '/aset/stock-opname',
            '/admin/users' => '/kelola/akun', '/admin/vehicles' => '/kelola/kendaraan', '/admin/gate' => '/kelola/pos', '/admin/data-readiness' => '/kelola/kesiapan-data',
            '/admin/email-deliveries' => '/kelola/email', '/letters/12' => '/surat/12', '/stocktakes/3' => '/aset/stock-opname/3'];
        foreach ($map as $old => $new) {
            $this->get($old)->assertStatus(301)->assertRedirect($new);
            $this->get($old.'?page=2&scope=mine')->assertStatus(301)->assertRedirect($new.'?page=2&scope=mine');
        }
    }

    public function test_old_post_endpoints_keep_working_as_aliases_and_login_lands_on_beranda(): void
    {
        $user = User::factory()->create(['employee_id' => 'alias.test', 'password' => 'Rahasia-12345-aman', 'role_code' => 'MECHANIC', 'department' => 'Service', 'active' => true]);
        $this->post('/login', ['employee_id' => 'alias.test', 'password' => 'Rahasia-12345-aman'])->assertRedirect('/beranda');
        $this->post('/logout')->assertRedirect('/masuk');
        $this->get('/masuk')->assertOk()->assertInertia(fn (Assert $page) => $page->component('Login'));
        $this->get('/beranda')->assertRedirect('/masuk');
    }

    public function test_pekerjaan_leads_each_person_to_the_queue_that_applies_to_them(): void
    {
        $team = Team::create(['code' => 'GA', 'name' => 'GA']);
        $member = User::factory()->create(['role_code' => 'GA_OFFICER', 'department' => 'ADM']);
        $team->users()->attach($member);
        $this->actingAs($member)->get('/pekerjaan')->assertRedirect('/cases?kind=all&scope=team&assigned=me&status=open&actionable=1');
        $employee = User::factory()->create(['role_code' => 'MECHANIC', 'department' => 'Service']);
        $this->actingAs($employee)->get('/pekerjaan')->assertRedirect('/cases?kind=all&scope=mine');
        $head = User::factory()->create(['role_code' => 'SDH', 'department' => 'Service']);
        $this->actingAs($head)->get('/pekerjaan')->assertRedirect('/cases?kind=all&scope=all');
    }

    public function test_bantuan_opens_for_a_signed_in_person(): void
    {
        $this->actingAs(User::factory()->create(['role_code' => 'MECHANIC', 'department' => 'Service']))->get('/bantuan')->assertOk()->assertInertia(fn (Assert $page) => $page->component('Help'));
    }

    public function test_the_old_surat_tugas_form_address_answers_301_and_keeps_previous(): void
    {
        $user = \App\Models\User::factory()->create();
        $this->actingAs($user)->get('/st/new?previous=3')->assertStatus(301)->assertRedirect('/layanan/surat-tugas/baru?previous=3');
        $this->actingAs($user)->get('/st/new')->assertStatus(301)->assertRedirect('/layanan/surat-tugas/baru');
    }
}
