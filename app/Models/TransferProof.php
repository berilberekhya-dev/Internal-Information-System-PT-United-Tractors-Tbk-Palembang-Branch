<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TransferProof extends Model
{
    protected $guarded = [];

    protected $hidden = ['submission_key', 'submission_hash'];

    protected function casts(): array
    {
        return ['transferred_on' => 'date:Y-m-d'];
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** Removed files keep their row and file (phase "removed") but are never listed or served. */
    public function attachments()
    {
        return $this->hasMany(Attachment::class, 'owner_id')->where('owner_type', 'transfer_proof')->where('phase', 'transfer_proof')->orderBy('id');
    }
}
