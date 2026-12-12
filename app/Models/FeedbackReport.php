<?php

namespace App\Models;

use App\Models\Concerns\HasWorkReference;
use Illuminate\Database\Eloquent\Model;

class FeedbackReport extends Model
{
    use HasWorkReference;

    protected $guarded = [];

    public const STATUSES = ['backlog' => 'Backlog', 'in_progress' => 'In progress', 'dev_done' => 'Dev Done', 'ready_for_test' => 'Ready for Test', 'closed' => 'Closed', 'blocked' => 'Blocked', 're_open' => 'Re-Open'];

    public const TYPES = ['bug' => 'Bug', 'idea' => 'Ide', 'other' => 'Lainnya'];

    public const PAGES = [
        '/home' => 'Beranda', '/services' => 'Layanan', '/vehicles' => 'Kendaraan / P2H',
        '/security/vehicles' => 'Security', '/cases' => 'Temuan / tiket IT', '/assets' => 'Aset',
        '/stocktakes' => 'Stocktake', '/information' => 'Informasi', '/showcase' => 'Showcase',
        '/adm/dashboard' => 'Dashboard', '/admin/users' => 'Akun / pengguna',
        '/admin/vehicles' => 'Master kendaraan', '/admin/assets' => 'Master aset',
        '/notification-center' => 'Notifikasi', '/settings' => 'Pengaturan / Personalisasi',
        '/admin/data-readiness' => 'Kesiapan data', '/departments/ADM' => 'Ruang ADM',
        '/profile' => 'Profil', '/letters' => 'Surat', '/feedback' => 'Feedback & Bug',
        '/login' => 'Login', 'other' => 'Lainnya',
    ];

    protected function casts(): array
    {
        return ['archived_at' => 'datetime', 'revision' => 'integer'];
    }

    public function reporter()
    {
        return $this->belongsTo(User::class, 'reporter_id')->select(['id', 'name', 'role_code', 'department']);
    }

    public function visibleTo(User $user): bool
    {
        return $user->canManageFeedback() || (! $this->archived_at && ! $this->guest_applicant_id);
    }

    public function scopeVisibleTo($query, User $user)
    {
        return $user->canManageFeedback() ? $query : $query->whereNull('guest_applicant_id')->whereNull('archived_at');
    }

    public function guestApplicant()
    {
        return $this->belongsTo(GuestApplicant::class)->select(['id', 'name']);
    }

    public function comments()
    {
        return $this->hasMany(FeedbackComment::class)->orderBy('id');
    }

    public function events()
    {
        return $this->hasMany(FeedbackEvent::class)->orderBy('id');
    }

    public function attachments()
    {
        return $this->hasMany(Attachment::class, 'owner_id')->where('owner_type', 'feedback');
    }

    public function workKind(): string
    {
        return 'feedback';
    }
}
