<?php

namespace App\Services;

use App\Jobs\PublishNotification;
use App\Models\NotificationOutbox;
use App\Models\PortalNotification;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class EventService
{
    public function notify(iterable $ids, string $key, string $title, string $body, string $href): void
    {
        $payload = compact('title', 'body', 'href');
        if (! str_starts_with($key, 'broadcast:')) {
            $payload['title_key'] = $title;
            $payload['parameters'] = [];
            if (str_ends_with($body, ' · pengajuan ditahan')) {
                $payload['body_key'] = ':vehicle · pengajuan ditahan';
                $payload['parameters']['vehicle'] = substr($body, 0, -strlen(' · pengajuan ditahan'));
            }
        }
        foreach (collect($ids)->filter()->unique() as $id) {
            if (! User::whereKey($id)->where('active', true)->exists()) {
                continue;
            }
            $out = NotificationOutbox::firstOrCreate(['dedupe_key' => $key.':'.$id], ['user_id' => $id, 'payload' => $payload]);
            if ($out->wasRecentlyCreated) {
                app(NotificationEmailService::class)->enqueue($out);
            }
            if (! $out->published_at) {
                PublishNotification::dispatch($out->id)->afterCommit();
            }
        }
    }

    public function publish(int $id): void
    {
        DB::transaction(function () use ($id) {
            $out = NotificationOutbox::lockForUpdate()->find($id);
            if (! $out || $out->published_at) {
                return;
            }
            PortalNotification::firstOrCreate(['dedupe_key' => $out->dedupe_key], ['user_id' => $out->user_id, 'payload' => $out->payload]);
            $out->update(['published_at' => now()]);
        });
    }

    public function publishPending(): int
    {
        $ids = NotificationOutbox::whereNull('published_at')->orderBy('id')->limit(500)->pluck('id');
        foreach ($ids as $id) {
            $this->publish($id);
        }

        return $ids->count();
    }
}
