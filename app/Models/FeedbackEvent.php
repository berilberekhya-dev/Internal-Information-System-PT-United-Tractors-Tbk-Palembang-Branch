<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FeedbackEvent extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return ['data' => 'array'];
    }

    public function guestApplicant()
    {
        return $this->belongsTo(GuestApplicant::class)->select(['id', 'name']);
    }

    public function actor()
    {
        return $this->belongsTo(User::class, 'actor_id')->select(['id', 'name', 'role_code', 'department']);
    }
}
