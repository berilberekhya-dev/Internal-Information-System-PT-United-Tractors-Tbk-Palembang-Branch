<?php

namespace App\Models;

use App\Models\Concerns\HasWorkReference;
use Illuminate\Database\Eloquent\Model;

class Letter extends Model
{
    use HasWorkReference;

    protected $guarded = [];

    protected $hidden = ['submission_key', 'submission_hash'];

    protected function casts(): array
    {
        return ['on' => 'date:Y-m-d', 'voided_at' => 'datetime', 'automatic_number' => 'boolean', 'number_year' => 'integer', 'sequence' => 'integer'];
    }

    public function events()
    {
        return $this->hasMany(LetterEvent::class);
    }

    public function workKind(): string
    {
        return 'nomor-surat';
    }
}
