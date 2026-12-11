<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AssetClaim extends Model
{
    use \App\Models\Concerns\HasWorkReference;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['decided_at' => 'datetime'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function asset()
    {
        return $this->belongsTo(Asset::class);
    }

    public function workKind(): string
    {
        return 'klaim-aset';
    }
}
