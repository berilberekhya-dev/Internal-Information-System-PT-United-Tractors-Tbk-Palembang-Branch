<?php

namespace App\Models;

use App\Services\St\Directory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;

class PortalNotification extends Model
{
    protected $guarded = [];

    /** @param  StPerson|false|null  $staff  the person's Surat Tugas record when the caller already has it; false asks the database */
    public static function visibleTo(User $user, StPerson|false|null $staff = false)
    {
        $query = self::where('user_id', $user->id);
        // The schema check costs a catalogue query; once the table exists it stays, so remember a positive answer.
        static $hasStaffTable = false;
        $hasStaffTable = $hasStaffTable || Schema::hasTable('st_people');
        if (! $hasStaffTable) {
            return $query;
        }
        $staff = $staff === false ? Directory::staff($user) : $staff;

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
