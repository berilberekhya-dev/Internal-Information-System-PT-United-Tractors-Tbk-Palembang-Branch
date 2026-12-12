<?php

namespace App\Models;

use App\Models\Concerns\HasWorkReference;
use Illuminate\Database\Eloquent\Model;

class CaseRecord extends Model
{
    use HasWorkReference;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['closed_at' => 'datetime'];
    }

    public function guestApplicant()
    {
        return $this->belongsTo(GuestApplicant::class)->select(['id', 'name']);
    }

    public function reporter()
    {
        return $this->belongsTo(User::class, 'reporter_id');
    }

    public function team()
    {
        return $this->belongsTo(Team::class);
    }

    public function pic()
    {
        return $this->belongsTo(User::class, 'pic_id');
    }

    public function asset()
    {
        return $this->belongsTo(Asset::class);
    }

    public function events()
    {
        return $this->hasMany(CaseEvent::class)->orderBy('id');
    }

    public function attachments()
    {
        return $this->hasMany(Attachment::class, 'owner_id')->where('owner_type', 'case');
    }

    public function workKind(): string
    {
        return $this->kind === 'it' ? 'tiket-it' : 'temuan';
    }
}
