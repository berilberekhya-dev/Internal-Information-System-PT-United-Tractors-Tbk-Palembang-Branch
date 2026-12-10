<?php

namespace App\Services;

use App\Mail\PortalNotice;
use App\Models\NotificationDelivery;
use App\Models\NotificationOutbox;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class NotificationEmailService
{
    public function enqueue(NotificationOutbox $out): void
    {
        $after = config('notification_channels.email_enabled_after');
        if (! config('notification_channels.email_enabled') || ! $after || $out->created_at->lte(Carbon::parse($after))) {
            return;
        }
        $eligible = User::whereKey($out->user_id)->where('active', true)->where('role_code', 'IT_OFFICER')->where('employee_id', config('notification_channels.employee_id'))->exists();
        if ($eligible) {
            NotificationDelivery::firstOrCreate(['notification_outbox_id' => $out->id, 'channel' => 'email'], ['recipient' => config('notification_channels.recipient')]);
        }
    }

    public function deliver(int $id): void
    {
        if (! config('notification_channels.email_enabled')) {
            return;
        }
        $delivery = DB::transaction(function () use ($id) {
            $d = NotificationDelivery::lockForUpdate()->find($id);
            if (! $d || $d->status !== 'queued') {
                return null;
            }
            // Do not deliver if the account has since been disabled or the test mapping changed.
            if ($d->recipient !== config('notification_channels.recipient') || ! User::whereKey($d->outbox->user_id)->where('active', true)->where('role_code', 'IT_OFFICER')->where('employee_id', config('notification_channels.employee_id'))->exists()) {
                $d->update(['status' => 'skipped']);

                return null;
            }
            if (! config('mail.mailers.portal.username') || ! config('mail.mailers.portal.password')) {
                $d->update(['status' => 'failed', 'error' => 'SMTP belum diotorisasi.']);

                return null;
            }
            $d->update(['status' => 'sending', 'attempts' => $d->attempts + 1, 'attempted_at' => now(), 'error' => null]);

            return $d;
        });
        if (! $delivery) {
            return;
        }
        try {
            Mail::mailer('portal')->to($delivery->recipient)->send(new PortalNotice($delivery->outbox));
            $delivery->update(['status' => 'accepted', 'accepted_at' => now()]);
        } catch (\Throwable $e) {
            // A transport failure can occur after DATA has been accepted. Never blindly resend.
            // Only an explicit SMTP 4xx/5xx rejection is known not to have been accepted.
            $known = $e instanceof TransportExceptionInterface && preg_match('/got code "([45]\d\d)"/', $e->getMessage(), $match);
            $delivery->update(['status' => $known ? 'failed' : 'unknown', 'error' => $known ? 'SMTP menolak pesan ('.$match[1].').' : 'Hasil kirim belum dapat dipastikan. Periksa pengirim sebelum mencoba kembali.']);
        }
    }

    public function pending(): int
    {
        NotificationDelivery::where('status', 'sending')->where('attempted_at', '<', now()->subMinutes(2))->update(['status' => 'unknown', 'error' => 'Proses kirim terhenti. Periksa pengirim; pesan tidak dikirim ulang otomatis.']);
        $ids = NotificationDelivery::where('status', 'queued')->orderBy('id')->limit(100)->pluck('id');
        foreach ($ids as $id) {
            $this->deliver($id);
        }

        return $ids->count();
    }
}
