<?php

namespace App\Services\St;

use App\Mail\StNotice;
use App\Models\PortalNotification;
use App\Models\StPerson;
use App\Models\StRequest;
use App\Models\StStep;
use App\Services\GuestNotices;
use Carbon\CarbonImmutable as Clock;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class Notices
{
    public function __construct(private ReminderPolicy $policy) {}

    public function employee(StRequest $st, int $event, string $title, ?string $detail = null): void
    {
        $this->delivery($st, null, "employee:$event", $st->email, 'employee', $title, $detail ?: 'Lihat perkembangan pengajuan melalui pelacakan terverifikasi.', Clock::now());
    }

    public function assign(StRequest $st, StStep $step): void
    {
        $this->start($st, $step->user_id, 'approval', $step->id);
    }

    public function cashiers(StRequest $st, string $kind): void
    {
        foreach (Directory::recipients($st->branch, 'CASHIER')->pluck('user_id') as $user) {
            $this->start($st, $user, $kind);
        }
    }

    private function start(StRequest $st, int $user, string $kind, ?int $step = null): void
    {
        $id = DB::table('st_streams')->insertGetId(['request_id' => $st->id, 'user_id' => $user, 'step_id' => $step, 'kind' => $kind,
            'stream_key' => implode(':', [$st->id, $kind, $user, $step]), 'next_at' => now()]);
        $this->evaluate($st, DB::table('st_streams')->find($id));
    }

    public function close(StRequest $st, ?int $step = null): void
    {
        DB::table('st_streams')->where('request_id', $st->id)->when($step, fn ($q) => $q->where('step_id', $step), fn ($q) => $q->where('kind', 'execution'))->update(['next_at' => null]);
    }

    private function recipient(StRequest $st, object $stream)
    {
        $role = 'CASHIER';
        if ($stream->kind === 'approval') {
            $role = $st->steps()->whereKey($stream->step_id)->where('status', 'pending')->where('user_id', $stream->user_id)->value('role');
            if (! $role) {
                return null;
            }
        } elseif ($stream->kind === 'execution' && ! in_array($st->execution, ['ready', 'awaiting_cashout'], true)) {
            return null;
        }

        return Directory::recipients($st->branch, $role)->where('user_id', $stream->user_id)->first();
    }

    private function evaluate(StRequest $st, object $stream): void
    {
        $table = DB::table('st_streams')->where('id', $stream->id);
        $recipient = $this->recipient($st, $stream);
        if (! $recipient) {
            $table->update(['next_at' => null]);
            if ($stream->kind === 'approval' && $st->steps()->whereKey($stream->step_id)->where('status', 'pending')->exists()) {
                Directory::reportIssue(StPerson::findOrFail($st->person_id));
                $table->update(['next_at' => now()->addHour()]);
            }

            return;
        }
        $now = Clock::now();
        $last = $stream->last_at ? Clock::parse($stream->last_at) : null;
        $start = $now->setTimezone(config('st.timezone'))->startOfDay()->utc();
        $count = $last ? DB::table('st_deliveries')->where('stream_id', $stream->id)->where('created_at', '>=', $start)->count() : 0;
        $cashier = $stream->kind === 'execution';
        $next = $this->policy->next($st->submitted_at, $st->departure, $now, $last, $count, $cashier);
        if ($next->gt($now)) {
            $table->update(['next_at' => $next]);

            return;
        }
        $serial = $stream->serial + 1;
        $key = 'st:'.$stream->id.':'.$serial;
        $title = match ($stream->kind) {
            'submission' => 'Pengajuan Surat Tugas baru',
            'approval' => $last ? 'Pengingat persetujuan Surat Tugas' : 'Persetujuan Surat Tugas diperlukan',
            default => $last ? 'Pengingat pemrosesan Surat Tugas' : 'Surat Tugas siap diproses',
        };
        $body = match ($stream->kind) {
            'submission' => 'Pengajuan telah masuk dalam pemantauan cabang.',
            'approval' => 'Tinjau pengajuan melalui Tugas Saya.',
            default => $st->execution === 'awaiting_cashout' ? 'Konfirmasikan kas keluar sebelum keberangkatan.' : 'Proses ST di aplikasi internal dan konfirmasikan kas keluar sebelum keberangkatan.',
        };
        // A reconnect can restore history without replaying yesterday's desktop alerts.
        $local = $now->setTimezone(config('st.timezone'));
        $windowEnd = $local->setTimeFromTimeString($this->policy->window($st->submitted_at, $now)['close']);
        PortalNotification::firstOrCreate(['dedupe_key' => $key], ['user_id' => $stream->user_id, 'payload' => [
            'st_branch' => $st->branch, 'st_duty' => $recipient->duty, 'alert_until' => $now->addMinutes(2)->min($windowEnd)->toIso8601String(),
            'title' => $title, 'body' => $body, 'href' => '/st/tasks/'.$st->id]]);
        $this->delivery($st, $stream, $key, $recipient->email, $last ? 'reminder' : $stream->kind, $title, $body, Clock::parse($stream->next_at));
        $next = $stream->kind === 'submission' ? null : $this->policy->next($st->submitted_at, $st->departure, $now, $now, $count + 1, $cashier);
        $table->update(['next_at' => $next, 'last_at' => $now, 'serial' => $serial]);
    }

    private function delivery(StRequest $st, ?object $stream, string $key, string $email, string $kind, string $title, string $body, Clock $nominal): void
    {
        $state = match (true) {
            $stream && ! config('st.staff_email.'.$kind, false) => 'in_app_only',
            str_ends_with($email, '.test') => 'simulation',
            ! config('st.email_enabled') || ! GuestNotices::available() => 'unavailable',
            default => 'pending',
        };
        DB::table('st_deliveries')->insert(['request_id' => $st->id, 'stream_id' => $stream?->id, 'event_key' => $key, 'recipient' => $email,
            'kind' => $kind, 'title' => $title, 'body' => $body, 'state' => $state, 'scheduled_at' => $nominal, 'created_at' => now(), 'next_attempt' => $state === 'pending' ? now() : null]);
    }

    public function tick(): void
    {
        DB::table('st_streams')->whereNotNull('next_at')->where('next_at', '<=', now())->chunkById(100, function ($rows) {
            foreach ($rows as $row) {
                DB::transaction(function () use ($row) {
                    $st = StRequest::lockForUpdate()->findOrFail($row->request_id);
                    $stream = DB::table('st_streams')->where('id', $row->id)->where('next_at', '<=', now())->lockForUpdate()->first();
                    if ($stream) {
                        $this->evaluate($st, $stream);
                    }
                }, 3);
            }
        });
        DB::table('st_deliveries')->where('state', 'sending')->where('attempted_at', '<', now()->subMinutes(10))->update(['state' => 'unknown']);
        DB::table('st_deliveries')->where('state', 'pending')->where('next_attempt', '<=', now())->chunkById(50, function ($rows) {
            foreach ($rows as $row) {
                $this->send($row);
            }
        });
    }

    private function send(object $row): void
    {
        // Commit the claim before SMTP. An interrupted or ambiguous handoff needs operator review.
        $table = DB::table('st_deliveries')->where('id', $row->id);
        if (! (clone $table)->where('state', 'pending')->where('next_attempt', '<=', now())->update(['state' => 'sending', 'attempted_at' => now()])) {
            return;
        }
        DB::transaction(function () use ($row, $table) {
            $st = StRequest::lockForUpdate()->findOrFail($row->request_id);
            $now = Clock::now();
            $state = 'pending';
            $retry = null;
            $attempts = $row->attempts;
            $stream = $row->stream_id ? DB::table('st_streams')->find($row->stream_id) : null;
            $recent = $stream && $stream->kind !== 'submission' ? DB::table('st_deliveries')
                ->join('st_streams', 'st_streams.id', '=', 'st_deliveries.stream_id')
                ->where('st_deliveries.request_id', $st->id)->where('st_streams.user_id', $stream->user_id)
                ->where('st_streams.kind', '!=', 'submission')->where('st_deliveries.state', 'accepted')->max('delivered_at') : null;
            $cooldown = $recent ? Clock::parse($recent)->addHours(config('st.cooldown_hours')) : null;
            if ($stream && ($this->recipient($st, $stream)?->email !== $row->recipient || 'st:'.$stream->id.':'.$stream->serial !== $row->event_key)) {
                $state = 'obsolete';
            } elseif (! config('st.email_enabled') || ! GuestNotices::available()) {
                $state = 'unavailable';
            } elseif ($stream && ! $this->policy->open($st->submitted_at, $now)) {
                $retry = $this->policy->next($st->submitted_at, $st->departure, $now, null, 0);
            } elseif ($cooldown && $row->kind === 'reminder' && $cooldown->gt($now)) {
                $retry = $cooldown;
            } elseif (! RateLimiter::attempt('st-mail-rate', 30, fn () => true, 60)) {
                $retry = $now->addMinute();
            } else {
                $attempts++;
                $path = $stream ? '/st/tasks/'.$st->id : '/public/st/history';
                try {
                    $body = $stream?->kind === 'execution' && $st->execution === 'awaiting_cashout'
                        ? 'Konfirmasikan kas keluar sebelum keberangkatan.' : $row->body;
                    if ($stream && $stream->kind !== 'submission') {
                        $body .= "\nTanggal berangkat: ".Clock::parse($st->departure)->format('d/m/Y').'.';
                        if ($stream->kind === 'approval') {
                            $body .= ' Hari pengajuan ke-'.(1 + (int) $st->submitted_at->diffInDays($now)).'.';
                        }
                    }
                    Mail::mailer('public_services')->send(new StNotice($row->recipient, [
                        'notice' => ['title' => $row->title, 'body' => $body], 'reference' => $st->reference,
                        'at' => $now->setTimezone(config('st.timezone'))->format('d/m/Y H:i').' WIB',
                        'url' => rtrim(config('public_services.url'), '/').$path, 'banner' => 'Pengajuan Surat Tugas',
                        'action' => $stream ? 'Buka Tugas Saya' : 'Lacak Pengajuan',
                        'guidance' => $stream ? 'Masuk ke portal untuk melihat tugas kamu.' : 'Verifikasi email kamu untuk melihat riwayat pengajuan.',
                        'footer' => 'Pesan otomatis dari Portal Operasional Internal.',
                    ]));
                    $state = config('mail.mailers.public_services.transport') === 'smtp' ? 'accepted' : 'test_transport';
                } catch (TransportExceptionInterface $e) {
                    // Only explicit transient SMTP refusal or failure to connect is safe to retry.
                    $transient = preg_match('/expected response code.*got code "4\d\d"|connection could not be established/i', $e->getMessage());
                    $permanent = preg_match('/expected response code.*got code "5\d\d"/i', $e->getMessage());
                    $category = $transient ? 'temporary_refusal' : ($permanent ? 'permanent_refusal' : 'uncertain');
                    if ($transient && $attempts < 4) {
                        $retry = $now->addMinutes(2 ** $attempts);
                    } else {
                        $state = $transient || $permanent ? 'failed' : 'unknown';
                    }
                } catch (\Throwable) {
                    $state = 'unknown';
                }
                DB::table('st_mail_attempts')->insert(['delivery_id' => $row->id, 'attempt' => $attempts, 'result' => $category ?? $state, 'attempted_at' => $now]);
            }
            $table->update(['state' => $state, 'attempts' => $attempts, 'next_attempt' => $retry, 'delivered_at' => $state === 'accepted' ? $now : null]);
        });
    }
}
