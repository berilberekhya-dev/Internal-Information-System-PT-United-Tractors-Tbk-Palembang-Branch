<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PortalDraft extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return ['payload' => 'array', 'context' => 'array', 'expires_at' => 'datetime'];
    }

    public function photos()
    {
        return $this->hasMany(Attachment::class, 'owner_id')->where('owner_type', 'draft');
    }
}
