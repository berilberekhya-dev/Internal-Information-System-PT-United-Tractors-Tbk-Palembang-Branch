<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StStep extends Model
{
    public $timestamps = false;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['activated_at' => 'immutable_datetime', 'decided_at' => 'immutable_datetime'];
    }
}
