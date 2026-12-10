<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class GuestApplicant extends Model
{
    protected $guarded = [];

    protected $hidden = ['email', 'email_key', 'employee_id'];

    protected function casts(): array
    {
        return ['email' => 'encrypted'];
    }

    public static function ownerColumns(User|self $actor, string $userColumn): array
    {
        return [$userColumn => $actor instanceof User ? $actor->id : null,
            'guest_applicant_id' => $actor instanceof self ? $actor->id : null];
    }

    public static function owns(User|self $actor, Model $record, string $userColumn): bool
    {
        return $actor instanceof self ? $record->guest_applicant_id === $actor->id : $record->{$userColumn} === $actor->id;
    }

    public static function byOwner(Builder $query, User|self $actor, string $userColumn): Builder
    {
        return $query->where($actor instanceof self ? 'guest_applicant_id' : $userColumn, $actor->id);
    }
}
