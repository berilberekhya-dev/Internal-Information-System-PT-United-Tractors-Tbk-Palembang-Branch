<?php

namespace App\Services;

use App\Models\GuestApplicant;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

class GuestNotices
{
    public static function add(?int $applicant, string $event, string $title, string $path): void
    {
        if ($applicant) {
            DB::table('guest_notices')->insertOrIgnore(['guest_applicant_id' => $applicant, 'event_key' => $event,
                'title' => $title, 'path' => $path, 'created_at' => now(), 'updated_at' => now()]);
        }
    }

    public static function available(): bool
    {
        return config('public_services.mail_enabled') && filled(config('public_services.mail_from'))
            && str_starts_with((string) config('public_services.url'), 'https://');
    }

    public static function mail(string $email, string $title, string $body): void
    {
        Mail::mailer('public_services')->raw($body, fn ($message) => $message
            ->from(config('public_services.mail_from'), 'UT Palembang')
            ->to($email)->subject('UT Palembang · '.$title));
    }

    public function sendPending(): int
    {
        if (! self::available()) {
            return 0;
        }

        $sent = 0;
        $floor = now()->subDay();
        foreach (DB::table('guest_notices')->where('state', 'pending')->where('created_at', '>=', $floor)->orderBy('id')->limit(50)->get() as $notice) {
            if (! DB::table('guest_notices')->where('id', $notice->id)->where('state', 'pending')->update(['state' => 'sending', 'updated_at' => now()])) {
                continue;
            }
            $state = 'unknown';
            try {
                $email = GuestApplicant::findOrFail($notice->guest_applicant_id)->email;
                if (str_ends_with($email, '.test')) {
                    $state = 'simulation';
                } else {
                    self::mail($email, $notice->title, $notice->title."\n\nCek pengajuan Anda dengan kode verifikasi email:\n".rtrim(config('public_services.url'), '/').$notice->path);
                    $state = 'accepted';
                    $sent++;
                }
            } catch (\Throwable) {
                // The provider may already have accepted the message. Do not send a duplicate.
            }
            DB::table('guest_notices')->where('id', $notice->id)->update(['state' => $state, 'updated_at' => now()]);
        }

        return $sent;
    }
}
