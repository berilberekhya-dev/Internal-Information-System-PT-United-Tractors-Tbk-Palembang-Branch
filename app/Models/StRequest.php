<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StRequest extends Model
{
    use \App\Models\Concerns\HasWorkReference;

    public $timestamps = false;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['expenses' => 'array', 'rough' => 'boolean', 'advance' => 'integer', 'submitted_at' => 'immutable_datetime', 'approved_at' => 'immutable_datetime'];
    }

    protected $appends = ['subtotal'];

    public function getSubtotalAttribute(): ?int
    {
        $entered = array_filter($this->expenses, fn ($v) => $v !== null);

        return $entered === [] ? null : array_sum($entered);
    }

    public function steps()
    {
        return $this->hasMany(StStep::class, 'request_id')->orderBy('sequence');
    }

    public function workKind(): string
    {
        return 'surat-tugas';
    }
}
