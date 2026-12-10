<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GateDevice extends Model
{
    protected $guarded = [];

    protected $hidden = ['activation_hash', 'token_hash'];

    protected function casts(): array
    {
        return ['activation_expires_at' => 'datetime', 'paired_at' => 'datetime', 'revoked_at' => 'datetime'];
    }
}
