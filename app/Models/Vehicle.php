<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Vehicle extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return ['optional_equipment' => 'array', 'active' => 'boolean', 'portal_enabled' => 'boolean', 'valid_p2h_on' => 'date'];
    }

    public function scopeInPortal($q)
    {
        return $q->where('kind', 'shared')->where('portal_enabled', true);
    }

    public function ensureInPortal(): void
    {
        abort_unless($this->kind === 'shared' && $this->portal_enabled, 410, 'Kendaraan holder/dinas di luar layanan portal. Draft ini tidak dapat dilanjutkan.');
    }

    public function holder()
    {
        return $this->belongsTo(User::class, 'holder_id');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approver_id');
    }

    public function backupApprover()
    {
        return $this->belongsTo(User::class, 'backup_approver_id');
    }

    public function borrower()
    {
        return $this->belongsTo(User::class, 'current_borrower_id');
    }

    public function guestBorrower()
    {
        return $this->belongsTo(GuestApplicant::class, 'guest_borrower_id');
    }

    public function currentRequest()
    {
        return $this->belongsTo(VehicleRequest::class, 'current_request_id');
    }

    public function requests()
    {
        return $this->hasMany(VehicleRequest::class);
    }

    public function latestRequest()
    {
        return $this->hasOne(VehicleRequest::class)->latestOfMany();
    }
}
