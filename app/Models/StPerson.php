<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StPerson extends Model
{
    protected $table = 'st_people';

    protected $guarded = [];

    protected function casts(): array
    {
        return ['active' => 'boolean'];
    }
}
