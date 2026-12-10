<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LetterEvent extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return ['snapshot' => 'array'];
    }

    public function actor()
    {
        return $this->belongsTo(User::class, 'actor_id');
    }
}
