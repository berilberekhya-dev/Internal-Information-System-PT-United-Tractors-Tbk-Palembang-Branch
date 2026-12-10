<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GateGuard extends Model
{
    protected $guarded = [];

    protected $hidden = ['pin_hash'];

    protected function casts(): array
    {
        return ['active' => 'boolean'];
    }
}
