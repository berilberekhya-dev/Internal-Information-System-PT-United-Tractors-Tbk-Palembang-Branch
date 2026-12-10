<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Information extends Model
{
    protected $table = 'information';

    protected $guarded = [];

    protected function casts(): array
    {
        return ['published' => 'boolean', 'starts_at' => 'datetime'];
    }
}
