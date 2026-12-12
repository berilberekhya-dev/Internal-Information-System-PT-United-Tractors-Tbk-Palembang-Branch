<?php

namespace App\Services\St;

use App\Mail\StNotice;
use App\Models\PortalNotification;
use App\Models\StPerson;
use App\Models\StRequest;
use App\Models\StStep;
use App\Services\GuestNotices;
use App\Services\WorkReference;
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
            foreach ($this->batches($rows) as $batch) {
                $this->send($batch);
            }
        });
    }

    /**
     * Cashier reminders due together for one mailbox leave as one email (DEC-078, plan 11.4); every request keeps its own delivery row,
     * its own attempt rows and its own Kotak masuk item. Every other delivery is one email on its own.
     *
     * @return list<list<object>>
     */
    private function batches($rows): array
    {
        $kinds = DB::table('st_streams')->whereIn('id', $rows->pluck('stream_id')->filter()->all())->pluck('kind', 'id');
        $batches = [];
        foreach ($rows as $row) {
            $batches[($row->stream_id && ($kinds[$row->stream_id] ?? null) === 'execution') ? 'cashier:'.$row->recipient : 'row:'.$row->id][] = $row;
        }

        return array_values($batches);
    }

    /** @param  list<object>  $batch */
    private function send(array $batch): void
    {
        // Commit the claims before SMTP. An interrupted or ambiguous handoff needs operator review.
        $claimed = array_values(array_filter($batch, fn ($row) => DB::table('st_deliveries')->where('id', $row->id)->where('state', 'pending')->where('next_attempt', '<=', now())
            ->update(['state' => 'sending', 'attempted_at' => now()])));
        if (! $claimed) {
            return;
        }
        usort($claimed, fn ($a, $b) => $a->request_id <=> $b->request_id); // one lock order for every batch
        DB::transaction(function () use ($claimed) {
            $now = Clock::now();
            $ready = [];
            foreach ($claimed as $row) {
                $st = StRequest::lockForUpdate()->findOrFail($row->request_id);
                $stream = $row->stream_id ? DB::table('st_streams')->find($row->stream_id) : null;
                if ($hold = $this->hold($st, $row, $stream, $now)) {
                    DB::table('st_deliveries')->where('id', $row->id)->update(['state' => $hold[0], 'attempts' => $row->attempts, 'next_attempt' => $hold[1], 'delivered_at' => null]);
                } else {
                    $ready[] = [$row, $st, $stream];
                }
            }
            if (! $ready) {
                return;
            }
            if (! RateLimiter::attempt('st-mail-rate', 30, fn () => true, 60)) {
                foreach ($ready as [$row]) {
                    DB::table('st_deliveries')->where('id', $row->id)->update(['state' => 'pending', 'attempts' => $row->attempts, 'next_attempt' => $now->addMinute(), 'delivered_at' => null]);
                }

                return;
            }
            $outcome = 'sent';
            $transient = $permanent = false;
            $category = null;
            try {
                Mail::mailer('public_services')->send(new StNotice($ready[0][0]->recipient, count($ready) > 1 ? $this->groupedNotice($ready, $now) : $this->notice($ready[0], $now)));
            } catch (TransportExceptionInterface $e) {
                // Only explicit transient SMTP refusal or failure to connect is safe to retry.
                $transient = (bool) preg_match('/expected response code.*got code "4\d\d"|connection could not be established/i', $e->getMessage());
                $permanent = (bool) preg_match('/expected response code.*got code "5\d\d"/i', $e->getMessage());
                $category = $transient ? 'temporary_refusal' : ($permanent ? 'permanent_refusal' : 'uncertain');
                $outcome = 'transport';
            } catch (\Throwable) {
                $outcome = 'other';
            }
            foreach ($ready as [$row]) {
                $attempts = $row->attempts + 1;
                $state = 'pending';
                $retry = null;
                if ($outcome === 'sent') {
                    $state = config('mail.mailers.public_services.transport') === 'smtp' ? 'accepted' : 'test_transport';
                } elseif ($outcome === 'transport' && $transient && $attempts < 4) {
                    $retry = $now->addMinutes(2 ** $attempts);
                } else {
                    $state = $outcome === 'transport' && ($transient || $permanent) ? 'failed' : 'unknown';
                }
                DB::table('st_mail_attempts')->insert(['delivery_id' => $row->id, 'attempt' => $attempts, 'result' => $category ?? $state, 'attempted_at' => $now]);
                DB::table('st_deliveries')->where('id', $row->id)->update(['state' => $state, 'attempts' => $attempts, 'next_attempt' => $retry, 'delivered_at' => $state === 'accepted' ? $now : null]);
            }
        });
    }

    /** Why a delivery cannot go to SMTP now, as [state, retry]; null when it is clear to send. */
    private function hold(StRequest $st, object $row, ?object $stream, Clock $now): ?array
    {
        $recent = $stream && $stream->kind !== 'submission' ? DB::table('st_deliveries')
            ->join('st_streams', 'st_streams.id', '=', 'st_deliveries.stream_id')
            ->where('st_deliveries.request_id', $st->id)->where('st_streams.user_id', $stream->user_id)
            ->where('st_streams.kind', '!=', 'submission')->where('st_deliveries.state', 'accepted')->max('delivered_at') : null;
        $cooldown = $recent ? Clock::parse($recent)->addHours(config('st.cooldown_hours')) : null;

        return match (true) {
            $stream && ($this->recipient($st, $stream)?->email !== $row->recipient || 'st:'.$stream->id.':'.$stream->serial !== $row->event_key) => ['obsolete', null],
            ! config('st.email_enabled') || ! GuestNotices::available() => ['unavailable', null],
            $stream && ! $this->policy->open($st->submitted_at, $now) => ['pending', $this->policy->next($st->submitted_at, $st->departure, $now, null, 0)],
            $cooldown && $row->kind === 'reminder' && $cooldown->gt($now) => ['pending', $cooldown],
            default => null,
        };
    }

    /** One delivery, one email: the words stored with the delivery plus the departure date the reader needs. */
    private function notice(array $item, Clock $now): array
    {
        [$row, $st, $stream] = $item;
        $path = $stream ? '/st/tasks/'.$st->id : '/public/st/history';
        $body = $stream?->kind === 'execution' && $st->execution === 'awaiting_cashout'
            ? 'Konfirmasikan kas keluar sebelum keberangkatan.' : $row->body;
        if ($stream && $stream->kind !== 'submission') {
            $body .= "\nTanggal berangkat: ".Clock::parse($st->departure)->format('d/m/Y').'.';
            if ($stream->kind === 'approval') {
                $body .= ' Hari pengajuan ke-'.(1 + (int) $st->submitted_at->diffInDays($now)).'.';
            }
        }

        return [
            'notice' => ['title' => $row->title, 'body' => $body], 'reference' => $st->reference,
            'at' => $now->setTimezone(config('st.timezone'))->format('d/m/Y H:i').' WIB',
            'url' => rtrim(config('public_services.url'), '/').$path, 'banner' => 'Pengajuan Surat Tugas',
            'action' => $stream ? 'Buka Tugas Saya' : 'Lacak Pengajuan',
            'guidance' => $stream ? 'Masuk ke portal untuk melihat tugas kamu.' : 'Verifikasi email kamu untuk melihat riwayat pengajuan.',
            'footer' => 'Pesan otomatis dari Portal Operasional Internal.',
        ];
    }

    /** Several requests due for one Cashier: one list with the number, the requester, the departure and the open action, past target first. */
    private function groupedNotice(array $items, Clock $now): array
    {
        $today = $now->setTimezone(config('st.timezone'))->startOfDay();
        $months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        $numbers = WorkReference::forMany(array_map(fn ($item) => ['kind' => 'surat-tugas', 'record_id' => $item[1]->id], $items));
        $lines = array_map(function ($item) use ($today, $months, $numbers) {
            $st = $item[1];
            $day = Clock::parse($st->departure, config('st.timezone'))->startOfDay();
            $left = (int) round($today->diffInDays($day, false));
            $when = $left < 0 ? 'lewat target '.(-$left).' hari' : ($left === 0 ? 'hari ini' : 'H-'.$left);
            $action = $st->execution === 'awaiting_cashout' ? 'Catat kas keluar' : 'Proses ST, lalu catat kas keluar';

            return ['rank' => $left < 0 ? 0 : 1, 'on' => $st->departure, 'text' => ($numbers['surat-tugas:'.$st->id] ?? $st->reference).' · '.$st->name.' · berangkat '.$day->day.' '.$months[$day->month - 1].' '.$day->year.' ('.$when.') · '.$action];
        }, $items);
        usort($lines, fn ($a, $b) => [$a['rank'], $a['on']] <=> [$b['rank'], $b['on']]);
        $list = implode("\n", array_map(fn ($line, $n) => ($n + 1).'. '.$line['text'], $lines, array_keys($lines)));

        return [
            'notice' => ['title' => count($items).' Surat Tugas perlu kamu proses', 'body' => 'Ada '.count($items)." pengajuan Surat Tugas yang menunggu kamu, urut dari yang paling mendesak.\n\n".$list],
            'reference' => count($items).' pengajuan', 'at' => $now->setTimezone(config('st.timezone'))->format('d/m/Y H:i').' WIB',
            'url' => rtrim(config('public_services.url'), '/').'/st/tasks', 'banner' => 'Pengajuan Surat Tugas', 'action' => 'Buka antrean Cashier',
            'guidance' => 'Masuk ke portal untuk melihat tugas kamu.', 'footer' => 'Pesan otomatis dari Portal Operasional Internal.',
        ];
    }
}
