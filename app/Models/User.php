<?php

namespace App\Models;

use App\Support\Organization;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Collection;

class User extends Authenticatable
{
    use HasFactory, Notifiable;

    protected $fillable = ['name', 'email', 'employee_id', 'password', 'role_code', 'department', 'location', 'active', 'must_change_password', 'capabilities', 'theme', 'locale', 'font_size'];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return ['email_verified_at' => 'datetime', 'password' => 'hashed', 'active' => 'boolean', 'must_change_password' => 'boolean', 'capabilities' => 'array'];
    }

    public function teams()
    {
        return $this->belongsToMany(Team::class);
    }

    private ?Collection $teamRows = null;

    /** The person's teams, read once per request: the frame, the counts and the pages all ask. */
    public function teamRows(): Collection
    {
        return $this->teamRows ??= $this->teams()->get(['teams.id', 'teams.code']);
    }

    /** @return list<int> */
    public function teamIds(): array
    {
        return $this->teamRows()->pluck('id')->all();
    }

    /** @return list<string> */
    public function teamCodes(): array
    {
        return $this->teamRows()->pluck('code')->all();
    }

    public function hasCapability(string $cap): bool
    {
        return in_array($cap, $this->effectiveCapabilities(), true);
    }

    public function effectiveCapabilities(): array
    {
        return $this->role_code === 'SUPERADMIN' ? Organization::CAPABILITIES : ($this->role_code === 'DEVELOPER' ? [] : ($this->capabilities ?? []));
    }

    public function isSystemRole(): bool
    {
        return isset(Organization::SYSTEM_ROLES[$this->role_code]);
    }

    public function canManageFeedback(): bool
    {
        return $this->isSystemRole();
    }

    /** Penyimpanan Bukti Transfer belongs to the AR Officer alone (DEC-084); no head, admin or capability opens it. */
    public function managesTransferProofs(): bool
    {
        return $this->role_code === 'AR_OFFICER';
    }

    public function isHead(): bool
    {
        return in_array($this->role_code, ['BM', 'ADH', 'PDH', 'SDH'], true);
    }

    public function inTeam(int $id): bool
    {
        return $this->teams()->where('teams.id', $id)->exists();
    }

    public function getRoleNameAttribute(): string
    {
        return Organization::roles()[$this->role_code][0] ?? $this->role_code;
    }

    public function canEnterDepartment(string $dept): bool
    {
        return $this->department === $dept || $this->isHead();
    }
}
