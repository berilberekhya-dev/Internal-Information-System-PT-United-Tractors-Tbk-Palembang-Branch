<?php

namespace App\Models;

use App\Models\Concerns\HasWorkReference;
use Illuminate\Database\Eloquent\Model;

class VehicleRequest extends Model
{
    use HasWorkReference;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['inspection_metadata' => 'array', 'answers' => 'array', 'fitness' => 'array', 'consent' => 'array', 'inspection_on' => 'date', 'decided_at' => 'datetime', 'permit_revoked_at' => 'datetime'];
    }

    public function vehicle()
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function guestApplicant()
    {
        return $this->belongsTo(GuestApplicant::class);
    }

    public function borrowerIdentity(): User|GuestApplicant|null
    {
        return $this->guest_applicant_id ? $this->guestApplicant : $this->user;
    }

    public function decider()
    {
        return $this->belongsTo(User::class, 'decided_by');
    }

    public function revisions()
    {
        return $this->hasMany(RequestRevision::class);
    }

    public function attachments()
    {
        return $this->hasMany(Attachment::class, 'owner_id')->where('owner_type', 'vehicle_request');
    }

    public function workKind(): string
    {
        return 'pinjam-kendaraan';
    }
}
