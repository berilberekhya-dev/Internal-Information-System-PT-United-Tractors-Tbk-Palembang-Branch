<?php

namespace Tests\Feature;

use App\Models\PortalNotification;
use App\Models\StPerson;
use App\Models\StRequest;
use App\Models\User;
use App\Services\St\Directory;
use App\Services\St\Notices;
use App\Services\St\Workflow;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Page;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\Mailer\Exception\TransportException;
use Tests\TestCase;

class StWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private StPerson $employee;

    private array $staff = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        $this->clock('2026-11-23 08:00');
        config(['public_services.simulation' => true, 'st.email_enabled' => false]);
        foreach (['SUPERVISOR', 'SDH', 'PDH', 'BM', 'ADH', 'CASHIER'] as $role) {
            $this->staff[$role] = $this->staff($role);
        }
        $this->employee = StPerson::create(['nrp' => 'QA-001', 'name' => 'Pegawai Uji', 'branch' => 'QA', 'email' => 'pegawai@example.test', 'department' => 'Service', 'classification' => 'Mekanik']);
        foreach ($this->staff as $role => $user) {
            if ($role !== 'CASHIER') {
                DB::table('st_reporting')->insert(['person_id' => $this->employee->id, 'role' => $role, 'user_id' => $user->id]);
            }
        }
    }

    private function staff(string $role, string $branch = 'QA'): User
    {
        $u = User::factory()->create(['role_code' => $role]);
        StPerson::create(['user_id' => $u->id, 'name' => $u->name, 'email' => $u->employee_id.'@example.test', 'nrp' => $u->employee_id, 'branch' => $branch, 'department' => 'Service', 'duty' => $role]);

        return $u;
    }

    private function clock(string $time): void
    {
        $this->travelTo(CarbonImmutable::parse($time, 'Asia/Jakarta')->utc());
    }

    private function form(): array
    {
        return ['submission_key' => (string) Str::uuid(), 'route_token' => Workflow::fingerprint(Directory::route($this->employee)),
            'departure' => '2026-11-30', 'return_date' => '2026-12-01', 'destination' => 'Lokasi uji', 'purpose' => 'Pemeriksaan unit', 'advance' => 0, 'rough' => false, 'expenses' => []];
    }

    public function test_mail_retry_checks_window_and_suppresses_resolved_assignment(): void
    {
        $this->employee->update(['classification' => 'Staff Adm']);
        StPerson::where('user_id', $this->staff['ADH']->id)->update(['email' => 'adh@qa.invalid']);
        config(['st.email_enabled' => true, 'public_services.mail_enabled' => true, 'public_services.mail_from' => 'sender@qa.invalid',
            'public_services.url' => 'https://qa.invalid', 'mail.mailers.public_services.transport' => 'array', 'cache.default' => 'array']);
        $this->clock('2026-11-23 16:59');
        $st = $this->submit();
        Mail::shouldReceive('mailer')->with('public_services')->once()->andReturnSelf();
        Mail::shouldReceive('send')->once()->andThrow(new TransportException('Connection could not be established'));
        app(Notices::class)->tick();
        $delivery = DB::table('st_deliveries')->where('kind', 'approval')->first();
        $this->assertSame('pending', $delivery->state);
        $this->assertDatabaseHas('st_mail_attempts', ['delivery_id' => $delivery->id, 'result' => 'temporary_refusal']);
        $this->clock('2026-11-23 17:01');
        app(Notices::class)->tick();
        $this->assertSame(1, DB::table('st_mail_attempts')->count());
        $this->act($st)->assertRedirect();
        $this->clock('2026-11-24 08:00');
        app(Notices::class)->tick();
        $this->assertDatabaseHas('st_deliveries', ['id' => $delivery->id, 'state' => 'obsolete']);
    }

    public function test_rate_limit_and_permanent_ambiguity_do_not_claim_delivery(): void
    {
        $this->employee->update(['classification' => 'Staff Adm']);
        StPerson::where('user_id', $this->staff['ADH']->id)->update(['email' => 'adh@qa.invalid']);
        config(['st.email_enabled' => true, 'public_services.mail_enabled' => true, 'public_services.mail_from' => 'sender@qa.invalid',
            'public_services.url' => 'https://qa.invalid', 'cache.default' => 'array']);
        for ($i = 0; $i < 30; $i++) {
            RateLimiter::hit('st-mail-rate', 60);
        }
        $this->submit();
        app(Notices::class)->tick();
        $this->assertSame(0, DB::table('st_mail_attempts')->count());
        $this->clock('2026-11-23 08:02');
        Mail::shouldReceive('mailer')->once()->andReturnSelf();
        Mail::shouldReceive('send')->once()->andThrow(new \RuntimeException('Uncertain test transport'));
        app(Notices::class)->tick();
        app(Notices::class)->tick();
        $this->assertDatabaseHas('st_deliveries', ['state' => 'unknown', 'attempts' => 1]);
        $this->assertDatabaseMissing('st_deliveries', ['state' => 'accepted']);
    }

    public function test_history_requires_own_mail_and_identity_and_portal_link(): void
    {
        $this->clock('2026-11-23 12:00');
        $st = $this->submit();
        $other = User::factory()->create();
        $person = StPerson::create(['user_id' => $other->id, 'nrp' => $other->employee_id, 'email' => 'other@example.test', 'name' => 'Pegawai Lain', 'branch' => 'QA', 'department' => 'ADM']);
        $this->get('/public/st/history')->assertRedirect('/public/identity');
        $this->post('/public/identity/code', ['email' => $person->email]);
        $this->post('/public/identity/verify', ['code' => session('public_challenge.simulation_code')])->assertRedirect('/public/st/history');
        $this->get('/public/st/history')->assertInertia(fn (Page $p) => $p->where('records.total', 0));
        $this->get('/public/st/history/'.$st->id)->assertNotFound();
        $this->get('/public/st/new')->assertRedirect('/public/identity');
        $this->actingAs($other)->get('/st/mine/'.$st->id)->assertNotFound();
        $this->get('/st/tasks')->assertForbidden();
        $this->post('/st/tasks/'.$st->id.'/checkpoint', ['kind' => 'completed', 'confirmed' => true])->assertForbidden();
    }

    public function test_directory_import_is_atomic_idempotent_and_assigns_two_supervisors(): void
    {
        $two = $this->staff('SUPERVISOR');
        $supervisors = [$this->staff['SUPERVISOR'], $two];
        $people = [];
        foreach ($supervisors as $i => $spv) {
            $people[] = ['nrp' => 'QA-M'.$i, 'name' => 'Mekanik Uji '.$i, 'email' => 'mekanik'.$i.'@example.test', 'branch' => 'QA', 'department' => 'Service', 'classification' => 'Mekanik', 'active' => true,
                'reports_to' => ['SUPERVISOR' => $spv->employee_id, 'SDH' => $this->staff['SDH']->employee_id, 'ADH' => $this->staff['ADH']->employee_id]];
        }
        $path = tempnam(sys_get_temp_dir(), 'st-master');
        try {
            file_put_contents($path, json_encode(['people' => $people]));
            $this->artisan('portal:st-directory', ['file' => $path])->assertSuccessful();
            $this->assertDatabaseMissing('st_people', ['nrp' => 'QA-M0']);
            foreach ([1, 2] as $i) {
                $this->artisan('portal:st-directory', ['file' => $path, '--apply' => true])->assertSuccessful();
            }
            foreach ($supervisors as $i => $spv) {
                $person = StPerson::where('nrp', 'QA-M'.$i)->sole();
                $this->assertSame($spv->id, Directory::route($person)[0]['user_id']);
            }
            $this->assertSame(2, DB::table('audit_events')->where('action', 'st.reporting.updated')->count());
            $people[0]['reports_to']['SUPERVISOR'] = 'QA-TIDAK-ADA';
            $people[0]['name'] = 'Data yang seharusnya dibatalkan';
            file_put_contents($path, json_encode(['people' => $people]));
            $this->artisan('portal:st-directory', ['file' => $path, '--apply' => true])->assertFailed();
            $this->assertDatabaseHas('st_people', ['nrp' => 'QA-M0', 'name' => 'Mekanik Uji 0']);
        } finally {
            unlink($path);
        }
    }

    public function test_verified_email_transport_and_read_all_scoped_to_recipient(): void
    {
        $this->employee->update(['classification' => 'Staff Adm', 'email' => 'applicant@qa.invalid']);
        config(['st.email_enabled' => true, 'public_services.mail_enabled' => true, 'public_services.mail_from' => 'sender@qa.invalid', 'public_services.url' => 'https://qa.invalid',
            'mail.mailers.public_services.transport' => 'array']);
        $st = $this->submit();
        app(Notices::class)->tick();
        $this->assertDatabaseHas('st_deliveries', ['kind' => 'employee', 'state' => 'test_transport', 'attempts' => 1]);
        $this->assertDatabaseMissing('st_deliveries', ['state' => 'accepted']);
        $cash = $this->staff['CASHIER'];
        $this->actingAs($cash)->post('/notifications/read-all', ['through' => PortalNotification::max('id')])->assertRedirect();
        $this->assertSame(0, PortalNotification::visibleTo($cash)->whereNull('read_at')->count());
        $this->assertSame(1, PortalNotification::visibleTo($this->staff['ADH'])->whereNull('read_at')->count());
        StPerson::where('user_id', $cash->id)->update(['branch' => 'OTHER']);
        $this->assertSame(0, PortalNotification::visibleTo($cash)->count());
        $this->get('/st/tasks/'.$st->id)->assertNotFound();
    }

    private function submit(): StRequest
    {
        return app(Workflow::class)->submit($this->employee, $this->form())->refresh();
    }

    private function act(StRequest $st, string $decision = 'approved', ?string $note = null)
    {
        $step = $st->steps()->where('status', 'pending')->firstOrFail();

        return $this->actingAs($this->staff[$step->role])->post('/st/tasks/'.$st->id.'/decision', ['step' => $step->id, 'decision' => $decision, 'confirmed' => true, 'note' => $note]);
    }

    public function test_a_decision_sent_twice_with_the_same_key_counts_once_and_another_key_still_conflicts(): void
    {
        $st = $this->submit();
        $step = $st->steps()->where('status', 'pending')->firstOrFail();
        $actor = $this->staff[$step->role];
        $key = (string) \Illuminate\Support\Str::uuid();
        $send = fn (string $k) => $this->actingAs($actor)->post('/st/tasks/'.$st->id.'/decision', ['step' => $step->id, 'decision' => 'approved', 'confirmed' => true, 'decision_key' => $k]);
        $home = '/pekerjaan/'.\App\Services\WorkReference::for('surat-tugas', $st->id);
        $send($key)->assertRedirect($home)->assertSessionHas('success');
        $send($key)->assertRedirect($home)->assertSessionHas('success');   // the answer never arrived, the page sends it again
        $this->assertSame(1, \Illuminate\Support\Facades\DB::table('st_events')->where('request_id', $st->id)->where('kind', 'approved')->count());
        $this->assertSame($key, $step->fresh()->decision_key);
        $send((string) \Illuminate\Support\Str::uuid())->assertStatus(409);   // a different intent on a decided step is still refused
        $this->actingAs($actor)->post('/st/tasks/'.$st->id.'/decision', ['step' => $step->id, 'decision' => 'approved', 'confirmed' => true, 'decision_key' => 'not-a-uuid'])->assertSessionHasErrors('decision_key');
    }

    public function test_the_canonical_address_opens_the_detail_in_place_for_those_who_may_see_it(): void
    {
        $st = $this->submit();
        $nomor = \App\Services\WorkReference::for('surat-tugas', $st->id);
        $first = $st->steps()->where('status', 'pending')->firstOrFail();
        $this->actingAs($this->staff[$first->role])->get('/pekerjaan/'.$nomor)->assertOk()
            ->assertInertia(fn ($page) => $page->component('StDetail')->where('nomor', $nomor)->where('mode', 'approver')->where('record.id', $st->id));
        $this->actingAs($this->staff['CASHIER'])->get('/pekerjaan/'.$nomor)->assertOk()->assertInertia(fn ($page) => $page->where('mode', 'cashier'));
        $waiting = $st->steps()->where('status', 'waiting')->firstOrFail();
        $this->actingAs($this->staff[$waiting->role])->get('/pekerjaan/'.$nomor)->assertNotFound();   // a step that is not active yet sees nothing
        $this->actingAs($this->staff[$first->role])->post('/st/tasks/'.$st->id.'/decision', ['step' => $first->id, 'decision' => 'approved', 'confirmed' => true])->assertRedirect('/pekerjaan/'.$nomor);
    }

    public function test_the_cashier_queue_lists_what_is_past_its_target_first_then_the_nearest_departure(): void
    {
        $make = fn (string $departure, string $execution, string $approval = 'approved') => StRequest::where('id', $this->submit()->id)->tap(fn ($q) => $q->update(['departure' => $departure, 'return_date' => $departure, 'approval' => $approval, 'execution' => $execution]))->first();
        $done = $make(now('Asia/Jakarta')->subDays(5)->toDateString(), 'completed');
        $late = $make(now('Asia/Jakarta')->subDays(1)->toDateString(), 'ready');
        $soon = $make(now('Asia/Jakarta')->addDays(1)->toDateString(), 'ready');
        $later = $make(now('Asia/Jakarta')->addDays(4)->toDateString(), 'awaiting_cashout');
        $order = fn (string $query) => collect($this->actingAs($this->staff['CASHIER'])->get('/st/tasks'.$query)->viewData('page')['props']['records']['data'])->pluck('id')->all();
        $this->assertSame([$late->id, $soon->id, $later->id, $done->id], $order(''), 'the default for the Cashier: past target first, then the nearest departure, finished ones last');
        $this->assertSame([$done->id, $late->id, $soon->id, $later->id], $order('?sort=departure'), 'the plain departure order is still there');
    }

    public function test_a_wrong_email_code_says_how_many_tries_are_left_and_the_sixth_is_refused(): void
    {
        $this->post('/public/identity/code', ['name' => $this->employee->name, 'employee_id' => $this->employee->nrp, 'email' => $this->employee->email])->assertRedirect();
        $real = session('public_challenge.simulation_code');
        $wrong = $real === '111111' ? '222222' : '111111';
        foreach ([4, 3, 2, 1] as $left) {
            $this->post('/public/identity/verify', ['code' => $wrong])->assertSessionHasErrors(['code' => 'Kode tidak cocok. Sisa '.$left.' kali percobaan.']);
        }
        $this->post('/public/identity/verify', ['code' => $wrong])->assertSessionHasErrors(['code' => 'Kode tidak cocok. Tidak ada percobaan tersisa, minta kode baru.']);
        $this->post('/public/identity/verify', ['code' => $real])->assertSessionHasErrors(['code' => 'Kode berakhir. Minta kode baru.']);
    }

    public function test_the_cashier_can_filter_to_what_was_completed_in_the_last_seven_days(): void
    {
        $recent = $this->submit();
        $old = $this->submit();
        $open = $this->submit();
        foreach ([[$recent, 3], [$old, 9]] as [$st, $ago]) {
            $st->update(['approval' => 'approved', 'execution' => 'completed']);
            DB::table('st_events')->insert(['request_id' => $st->id, 'kind' => 'completed', 'created_at' => now()->subDays($ago), 'state' => '{}']);
        }
        $page = $this->actingAs($this->staff['CASHIER'])->get('/st/tasks?status=completed_week')->viewData('page')['props'];
        $this->assertSame([$recent->id], collect($page['records']['data'])->pluck('id')->all());
        $this->assertSame(1, $page['counts']['completed_week']);
        $this->assertSame(2, $page['counts']['completed'], 'the plain completed count still includes the older one');
        $nomor = \App\Services\WorkReference::for('surat-tugas', $recent->id);
        $this->assertMatchesRegularExpression('/^ST-\d{4}-\d{4,}$/', (string) $nomor);
        $found = $this->actingAs($this->staff['CASHIER'])->get('/st/tasks?q='.$nomor)->viewData('page')['props']['records']['data'];
        $this->assertSame([$recent->id], collect($found)->pluck('id')->all(), 'search finds a request by its short number, and the rows carry it');
        $this->assertSame($nomor, $found[0]['nomor']);
        $this->assertNotContains($open->id, collect($page['records']['data'])->pluck('id')->all());
    }

    public function test_requests_due_for_one_cashier_leave_as_one_email_and_each_keeps_its_own_records(): void
    {
        $this->employee->update(['classification' => 'Staff Adm']);
        StPerson::where('user_id', $this->staff['CASHIER']->id)->update(['email' => 'cashier@qa.invalid']);
        config(['st.email_enabled' => true, 'public_services.mail_enabled' => true, 'public_services.mail_from' => 'sender@qa.invalid',
            'public_services.url' => 'https://qa.invalid', 'mail.mailers.public_services.transport' => 'array', 'cache.default' => 'array']);
        $this->clock('2026-11-23 08:01');
        $made = [];
        foreach (['2026-11-30', '2026-11-24', '2026-11-22'] as $departure) {
            $st = $this->submit();
            $st->update(['departure' => $departure, 'return_date' => $departure]);
            $this->act($st)->assertRedirect();
            $made[$departure] = $st->fresh();
        }
        $this->assertSame(3, DB::table('st_deliveries')->where('kind', 'execution')->where('recipient', 'cashier@qa.invalid')->count());
        $sent = [];
        Mail::shouldReceive('mailer')->with('public_services')->once()->andReturnSelf();
        Mail::shouldReceive('send')->once()->with(\Mockery::on(function ($mail) use (&$sent) {
            $sent = $mail->content()->with;

            return true;
        }));
        app(Notices::class)->tick();
        $this->assertSame('3 Surat Tugas perlu kamu proses', $sent['notice']['title']);
        $lines = array_values(array_filter(explode("\n", $sent['notice']['body']), fn ($line) => preg_match('/^\d\. /', $line)));
        $this->assertCount(3, $lines);
        $this->assertStringContainsString('lewat target 1 hari', $lines[0], 'past target first');
        $this->assertStringContainsString('(H-1)', $lines[1]);
        $this->assertStringContainsString('(H-7)', $lines[2]);
        $this->assertStringContainsString('berangkat 22 Nov 2026', $lines[0]);
        $this->assertStringContainsString('/st/tasks', $sent['url']);
        foreach ($made as $st) {
            $delivery = DB::table('st_deliveries')->where('request_id', $st->id)->where('kind', 'execution')->first();
            $this->assertSame('test_transport', $delivery->state, 'each request keeps its own delivery row, settled by the one email');
            $this->assertSame(1, DB::table('st_mail_attempts')->where('delivery_id', $delivery->id)->count());
            $items = \App\Models\PortalNotification::where('user_id', $this->staff['CASHIER']->id)->get()->filter(fn ($n) => ($n->payload['href'] ?? null) === '/st/tasks/'.$st->id);
            $this->assertNotEmpty($items, 'and its own Kotak masuk item, not folded into the email');
        }
        $this->assertSame(3, DB::table('st_mail_attempts')->count());
    }

    public function test_one_request_due_for_a_cashier_still_gets_its_own_email_with_the_ordinary_words(): void
    {
        $this->employee->update(['classification' => 'Staff Adm']);
        StPerson::where('user_id', $this->staff['CASHIER']->id)->update(['email' => 'cashier@qa.invalid']);
        config(['st.email_enabled' => true, 'public_services.mail_enabled' => true, 'public_services.mail_from' => 'sender@qa.invalid',
            'public_services.url' => 'https://qa.invalid', 'mail.mailers.public_services.transport' => 'array', 'cache.default' => 'array']);
        $this->clock('2026-11-23 08:01');
        $st = $this->submit();
        $this->act($st)->assertRedirect();
        $sent = [];
        Mail::shouldReceive('mailer')->with('public_services')->once()->andReturnSelf();
        Mail::shouldReceive('send')->once()->with(\Mockery::on(function ($mail) use (&$sent) {
            $sent = $mail->content()->with;

            return true;
        }));
        app(Notices::class)->tick();
        $this->assertSame('Surat Tugas siap diproses', $sent['notice']['title']);
        $this->assertSame('Buka Tugas Saya', $sent['action']);
        $this->assertStringContainsString('/st/tasks/'.$st->id, $sent['url']);
    }

    public static function routes(): array
    {
        return array_map(fn ($k, $v) => [$k, $v], array_keys(Directory::ROUTES), array_values(Directory::ROUTES));
    }

    #[DataProvider('routes')]
    public function test_authorized_decisions_only_ordered_cashier_checkpoints_and_pdf(string $classification, array $route): void
    {
        $this->employee->update(['classification' => $classification]);
        $st = $this->submit();
        $path = '/st/tasks/'.$st->id;
        $this->assertSame($route, $st->steps()->pluck('role')->all());
        $this->actingAs($this->staff['CASHIER'])->get($path.'/pdf/download')->assertStatus(409);
        $this->post($path.'/checkpoint', ['kind' => 'processed', 'confirmed' => true])->assertStatus(409);
        $this->actingAs($this->staff('CASHIER', 'OTHER'))->get($path.'/pdf/download')->assertNotFound();
        foreach ($route as $i => $role) {
            $this->act($st)->assertRedirect();
            $this->assertSame($i + 1, $st->steps()->where('status', 'approved')->count());
        }
        $this->actingAs($this->staff['ADH'])->get($path.'/pdf/download')->assertForbidden();
        $this->actingAs($this->staff['CASHIER']);
        $pdf = $this->get($path.'/pdf/download')->assertOk()->assertHeader('Content-Type', 'application/pdf');
        $this->assertStringStartsWith('%PDF-', $pdf->getContent());
        $this->assertStringContainsString($st->reference, $pdf->headers->get('Content-Disposition'));
        $this->get($path.'/pdf/print')->assertOk();
        $this->assertSame('ready', $st->fresh()->execution);
        $this->post($path.'/checkpoint', ['kind' => 'completed', 'confirmed' => true])->assertStatus(409);
        foreach (['processed', 'processed', 'completed', 'completed'] as $kind) {
            $this->post($path.'/checkpoint', ['kind' => $kind, 'confirmed' => true])->assertRedirect();
        }
        $this->assertSame('completed', $st->fresh()->execution);
        $this->assertSame(2, DB::table('st_events')->whereIn('kind', ['completed', 'processed'])->count());
        $this->assertSame(2, PortalNotification::where('user_id', $this->staff['CASHIER']->id)->count());
        $this->assertDatabaseMissing('st_streams', ['kind' => 'execution', 'request_id' => $st->id, 'serial' => 2]);
    }

    public function test_handoffs_windows_stale_jobs_restart_and_cashier_cooldown(): void
    {
        $this->clock('2026-11-23 06:00');
        $data = $this->form();
        $st = app(Workflow::class)->submit($this->employee, $data);
        $this->assertSame($st->id, app(Workflow::class)->submit($this->employee, $data)->id);
        $this->assertDatabaseCount('portal_notifications', 0);
        $this->clock('2026-11-25 08:00');
        $this->act($st)->assertRedirect();
        $tick = fn () => app(Notices::class)->tick();
        $tick();
        $tick();
        $this->assertSame(0, PortalNotification::where('user_id', $this->staff['SUPERVISOR']->id)->count());
        $this->assertSame(1, PortalNotification::where('user_id', $this->staff['SDH']->id)->count());
        $this->clock('2026-11-25 11:00');
        $tick();
        $tick();
        $this->assertSame(2, PortalNotification::where('user_id', $this->staff['SDH']->id)->count());
        $this->clock('2026-11-25 17:01');
        $this->act($st)->assertRedirect();
        $tick();
        $this->assertSame(0, PortalNotification::where('user_id', $this->staff['ADH']->id)->count());
        $this->clock('2026-11-26 07:00');
        $tick();
        $this->assertSame(1, PortalNotification::where('user_id', $this->staff['ADH']->id)->count());
        $this->clock('2026-11-26 21:01');
        $this->act($st)->assertRedirect();
        $this->assertSame('ready', $st->fresh()->execution);
        $cash = $this->staff['CASHIER'];
        $this->assertSame(1, PortalNotification::where('user_id', $cash->id)->count());
        $this->clock('2026-11-27 07:00');
        $tick();
        $tick();
        $this->assertSame(2, PortalNotification::where('user_id', $cash->id)->count());
        app(Workflow::class)->checkpoint($cash, $st->id, 'processed', null, null);
        $this->clock('2026-11-27 10:00');
        $tick();
        $this->assertSame(3, PortalNotification::where('user_id', $cash->id)->count());
        app(Workflow::class)->checkpoint($cash, $st->id, 'completed', null, null);
        $this->clock('2026-11-27 13:00');
        $tick();
        $this->assertSame(3, PortalNotification::where('user_id', $cash->id)->count());
        $this->assertDatabaseMissing('st_deliveries', ['state' => 'accepted']);
    }

    public function test_rejection_wrong_supervisor_peer_access_and_incomplete_configuration(): void
    {
        $st = $this->submit();
        $other = $this->staff('SUPERVISOR');
        DB::table('st_reporting')->where('person_id', $this->employee->id)->where('role', 'SUPERVISOR')->update(['user_id' => $other->id]);
        $second = $this->submit();
        $this->assertEquals($other->id, $second->steps()->first()->user_id);
        $this->actingAs($other)->get('/st/tasks/'.$st->id)->assertNotFound();
        $this->post('/st/tasks/'.$st->id.'/decision', ['step' => $st->steps()->first()->id, 'decision' => 'approved', 'confirmed' => true])->assertNotFound();
        $this->act($st, 'rejected', 'Singkat')->assertSessionHasErrors('note');
        $this->act($st, 'rejected', 'Mohon lengkapi tujuan kunjungan beserta lokasi pemeriksaan unit.')->assertRedirect();
        $this->assertSame(2, $st->steps()->where('status', 'not_reached')->count());
        $this->assertSame(2, PortalNotification::where('user_id', $this->staff['CASHIER']->id)->count());
        $this->assertNull($st->fresh()->subtotal);
        DB::table('st_reporting')->where('role', 'SUPERVISOR')->delete();
        $this->expectException(ValidationException::class);
        Directory::route($this->employee);
    }

    public function test_tracking_reverification_preserves_the_rejected_request_when_correcting(): void
    {
        $original = $this->submit();
        $this->act($original, 'rejected', 'Mohon lengkapi tujuan kunjungan beserta lokasi pemeriksaan unit.')->assertRedirect();
        $this->get('/public/st/history/'.$original->id)->assertRedirect('/public/identity');
        $this->post('/public/identity/code', ['email' => $this->employee->email])->assertRedirect();
        $this->post('/public/identity/verify', ['code' => session('public_challenge.simulation_code')])
            ->assertRedirect('/public/st/history/'.$original->id);

        $path = '/public/st/new?previous='.$original->id;
        $this->clock('2026-11-23 08:01:01');
        $this->get($path)->assertRedirect('/public/identity')->assertSessionHas('public_return', $path);
        $this->get('/public/identity')->assertInertia(fn (Page $p) => $p->where('requireProfile', true));
        $this->post('/public/identity/code', [
            'name' => $this->employee->name, 'employee_id' => $this->employee->nrp, 'email' => $this->employee->email,
        ])->assertRedirect();
        $this->post('/public/identity/verify', ['code' => session('public_challenge.simulation_code')])->assertRedirect($path);
        $this->get($path)->assertInertia(fn (Page $p) => $p->component('Public/StForm')->where('previous', $original->id));
        $this->post('/public/st/new', [...$this->form(), 'previous_id' => $original->id])->assertRedirect();
        $this->assertDatabaseHas('st_requests', ['previous_id' => $original->id, 'person_id' => $this->employee->id, 'approval' => 'pending']);
        $this->assertSame('rejected', $original->fresh()->approval);
    }

    public function test_public_binding_scope_expiry_privacy_and_financial_validation(): void
    {
        $this->get('/public/st/new')->assertRedirect('/public/identity');
        $this->post('/public/identity/code', ['profile' => false, 'name' => 'Pegawai Uji', 'employee_id' => 'QA-001', 'email' => 'asing@example.test']);
        $this->post('/public/identity/verify', ['code' => session('public_challenge.simulation_code')])->assertSessionHasErrors('email');
        $this->assertNull(session('st_grant'));
        $this->post('/public/identity/code', ['name' => 'Pegawai Uji', 'employee_id' => 'QA-001', 'email' => $this->employee->email])->assertRedirect();
        $this->post('/public/identity/verify', ['code' => session('public_challenge.simulation_code')])->assertRedirect('/public/st/new');
        $this->get('/public/st/new')->assertInertia(fn (Page $p) => $p->component('Public/StForm')->where('identity.nrp', 'QA-001'));
        $data = $this->form();
        $this->post('/public/st/new', [...$data, 'rough' => true])->assertSessionHasErrors('advance');
        $this->post('/public/st/new', [...$data, 'return_date' => '2026-11-01'])->assertSessionHasErrors('return_date');
        $this->post('/public/st/new', [...$data, 'expenses' => ['UPD' => -1]])->assertSessionHasErrors('expenses.UPD');
        $this->post('/public/st/new', [...$data, 'advance' => 500000, 'rough' => true, 'expenses' => ['UPD' => 0, 'TIKET' => 700000], 'name' => 'Nama pengganti'])->assertRedirect();
        $st = StRequest::sole();
        $this->assertSame(700000, $st->subtotal);
        $this->assertSame('Pegawai Uji', $st->name);
        $this->get('/public/st/history/'.$st->id)->assertOk();
        $this->clock('2026-11-23 10:00');
        $this->get('/public/st/history/'.$st->id)->assertRedirect('/public/identity');
        $this->post('/public/st/new', $data)->assertSessionHasErrors('identity');
    }

    private function verifyTracking(string $email, string $from): void
    {
        $this->get($from)->assertRedirect('/public/identity');
        $this->post('/public/identity/code', ['email' => $email])->assertRedirect('/public/identity');
        $this->post('/public/identity/verify', ['code' => session('public_challenge.simulation_code')])->assertRedirect();
    }

    public function test_staff_logout_in_another_tab_keeps_the_applicant_session(): void
    {
        $st = $this->submit();
        $this->verifyTracking($this->employee->email, '/public/st/history/'.$st->id);
        $this->get('/public/st/history/'.$st->id)->assertOk();
        $this->act($st)->assertRedirect();
        $this->post('/logout')->assertRedirect('/masuk');
        $this->assertGuest();
        $this->get('/public/st/history/'.$st->id)->assertOk();
        $this->get('/public/requests')->assertOk();
        $this->actingAs($this->staff['ADH'])->get('/')->assertInertia(fn (Page $p) => $p->component('Public/Landing'));
    }

    public function test_one_verified_mailbox_opens_both_trackers(): void
    {
        $st = $this->submit();
        $this->verifyTracking($this->employee->email, '/public/requests');
        $this->get('/public/requests')->assertOk();
        $this->get('/public/st/history/'.$st->id)->assertOk();
        $this->get('/public/st/new')->assertRedirect('/public/identity');
        $this->get('/public/identity')->assertInertia(fn (Page $p) => $p->where('flash.notice.title', 'Lengkapi identitas untuk mengajukan'));
        $this->post('/public/identity/end');
        $this->verifyTracking($this->employee->email, '/public/st/history');
        $this->get('/public/requests')->assertOk();
    }

    public function test_simulation_mailbox_is_not_rate_limited_and_expiry_is_explained(): void
    {
        foreach (range(1, 15) as $i) {
            $this->post('/public/identity/code', ['email' => $this->employee->email])->assertSessionHasNoErrors()->assertRedirect('/public/identity');
        }
        $this->post('/public/identity/verify', ['code' => session('public_challenge.simulation_code')])->assertRedirect();
        $this->get('/public/st/history')->assertOk();
        $this->actingAs($this->staff['ADH'])->get('/')->assertInertia(fn (Page $p) => $p->component('Public/Landing'));
        $this->clock('2026-11-23 10:01');
        $this->get('/', ['referer' => 'http://localhost/home'])->assertRedirect('/beranda');
        $this->get('/', ['referer' => 'http://localhost/public/st/history'])->assertInertia(fn (Page $p) => $p->component('Public/Landing'));
        $this->get('/public/st/history')->assertRedirect('/public/identity');
        $this->get('/public/identity')->assertInertia(fn (Page $p) => $p->where('flash.notice.title', 'Sesi pemohon berakhir'));
        $this->get('/public/requests')->assertRedirect('/public/identity');
        $this->get('/public/identity')->assertInertia(fn (Page $p) => $p->where('flash.notice.title', 'Sesi pemohon berakhir'));
    }
}
