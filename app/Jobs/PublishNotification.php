<?php

namespace App\Jobs;

use App\Services\EventService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class PublishNotification implements ShouldQueue
{
    use Queueable;

    public int $tries = 5;

    public function __construct(public int $outboxId) {}

    public function backoff(): array
    {
        return [5, 30, 60, 120];
    }

    public function handle(EventService $service): void
    {
        $service->publish($this->outboxId);
    }
}
