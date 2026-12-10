<?php

namespace App\Models;

use App\Services\St\Directory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;

class PortalNotification extends Model
{
    protected $guarded = [];

    public static function visibleTo(User $user)
    {
        $query = self::where('user_id', $user->id);
        if (! Schema::hasTable('st_people')) {
            return $query;
        }
        $staff = Directory::staff($user);

        return $query->where(function ($q) use ($staff) {
            $q->whereNull('payload->st_branch');
            if ($staff) {
                $q->orWhere(fn ($s) => $s->where('payload->st_branch', $staff->branch)->where('payload->st_duty', $staff->duty));
            }
        });
    }

    protected function casts(): array
    {
        return ['payload' => 'array', 'read_at' => 'datetime'];
    }
}
