<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StocktakeTarget extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return ['snapshot' => 'array', 'confirmed_at' => 'datetime'];
    }

    public function asset()
    {
        return $this->belongsTo(Asset::class);
    }
}
