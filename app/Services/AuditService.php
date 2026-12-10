<?php

namespace App\Services;

use App\Models\AuditEvent;
use App\Models\GuestApplicant;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class AuditService
{
    public static function record(User|GuestApplicant|null $actor, string $action, Model $subject, array $data = []): void
    {
        AuditEvent::create(['actor_id' => $actor instanceof User ? $actor->id : null, 'action' => $action, 'subject_type' => class_basename($subject), 'subject_id' => $subject->getKey(), 'data' => $actor instanceof GuestApplicant ? [...$data, 'guest_applicant_id' => $actor->id] : $data, 'request_id' => app()->bound('request') ? request()->attributes->get('request_id', Str::uuid()->toString()) : null]);
    }
}
