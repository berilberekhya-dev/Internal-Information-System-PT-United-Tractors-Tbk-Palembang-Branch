<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GateShift extends Model
{
    protected $guarded = [];

    protected $hidden = ['token_hash'];

    protected function casts(): array
    {
        return ['expires_at' => 'datetime', 'last_action_at' => 'datetime', 'ended_at' => 'datetime'];
    }

    public function officer()
    {
        return $this->belongsTo(GateGuard::class, 'gate_guard_id');
    }
}
