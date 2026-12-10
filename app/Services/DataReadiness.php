<?php

namespace App\Services;

use App\Models\Asset;
use App\Models\Attachment;
use App\Models\CaseRecord;
use App\Models\EmployeeAchievement;
use App\Models\Information;
use App\Models\Team;
use App\Models\User;
use App\Models\Vehicle;
use App\Support\Organization;
use Illuminate\Support\Facades\Storage;

class DataReadiness
{
    public function inspect(User $actor): array
    {
        $groups = [];
        $add = function (string $group, string $title, string $message, string $href) use (&$groups) {
            $groups[$group] ??= ['total' => 0, 'issues' => []];
            $groups[$group]['total']++;
            if (count($groups[$group]['issues']) < 100) {
                $groups[$group]['issues'][] = compact('title', 'message', 'href');
            }
        };
        if ($actor->hasCapability('manage_users')) {
            $groups['accounts'] = ['total' => 0, 'issues' => []];
            User::orderBy('id')->chunkById(100, function ($users) use ($add) {
                foreach ($users as $u) {
                    if (! isset(Organization::roles()[$u->role_code]) || $u->department !== Organization::roles()[$u->role_code][1]) {
                        $add('accounts', $u->name, 'Jabatan atau departemen tidak sesuai.', '/admin/users?editor=user&record='.$u->id);
                    }
                }
            });
            Team::with(['users' => fn ($q) => $q->where('active', false)])->orderBy('id')->chunkById(100, function ($teams) use ($add) {
                foreach ($teams as $team) {
                    foreach ($team->users as $u) {
                        $add('accounts', $team->name.' · '.$u->name, 'Anggota tim sudah nonaktif. Tinjau pekerjaan sebelum mengubah anggota.', '/admin/users?editor=team&record='.$team->id);
                    }
                }
            });
            CaseRecord::where('status', 'open')->whereNotNull('pic_id')->whereHas('pic', fn ($q) => $q->where('active', false))->with('pic')->chunkById(100, function ($cases) use ($add) {
                foreach ($cases as $c) {
                    $add('accounts', $c->title.' · '.$c->pic->name, 'PIC nonaktif; tim perlu menetapkan pengganti.', '/admin/users?editor=team&record='.$c->team_id);
                }
            });
        }
        if ($actor->hasCapability('manage_vehicles')) {
            $groups['vehicles'] = ['total' => 0, 'issues' => []];
            Vehicle::inPortal()->where('active', true)->with(['holder', 'approver', 'backupApprover'])->chunkById(100, function ($vehicles) use ($add) {
                foreach ($vehicles as $v) {
                    $href = '/admin/vehicles?editor=vehicle&record='.$v->id;
                    if (! $v->approver?->active) {
                        $add('vehicles', $v->plate, 'Approver utama tidak tersedia atau nonaktif.', $href);
                    }
                    if (! $v->backupApprover?->active) {
                        $add('vehicles', $v->plate, 'Approver pengganti belum tersedia atau nonaktif.', $href);
                    }
                    if ($v->backup_approver_id === $v->approver_id) {
                        $add('vehicles', $v->plate, 'Approver utama dan pengganti harus berbeda.', $href);
                    }
                    if ($v->kind === 'official' && ! $v->holder?->active) {
                        $add('vehicles', $v->plate, 'Holder dinas tidak tersedia atau nonaktif.', $href);
                    }
                }
            });
        }
        if ($actor->hasCapability('manage_assets')) {
            $groups['assets'] = ['total' => 0, 'issues' => []];
            Asset::with(['pic', 'user'])->chunkById(100, function ($assets) use ($add) {
                foreach ($assets as $a) {
                    $href = '/assets?scope=manage&editor=asset&record='.$a->id;
                    if (! $a->pic?->active) {
                        $add('assets', $a->asset_number, 'PIC UT tidak tersedia atau nonaktif.', $href);
                    }
                    if ($a->user_id && ! $a->user?->active) {
                        $add('assets', $a->asset_number, 'Pengguna UT sudah nonaktif; tinjau alokasi.', $href);
                    }
                    if ($a->external_name && (! $a->external_position || ! $a->external_organization)) {
                        $add('assets', $a->asset_number, 'Identitas jabatan atau organisasi mitra belum lengkap.', $href);
                    }
                    if ($a->user_id && $a->external_name) {
                        $add('assets', $a->asset_number, 'Pengguna UT dan mitra terisi bersamaan.', $href);
                    }
                }
            });
        }
        if ($actor->hasCapability('manage_information')) {
            $groups['information'] = ['total' => 0, 'issues' => []];
            $ids = EmployeeAchievement::whereDoesntHave('employee')->pluck('id');
            foreach ($ids as $id) {
                $add('information', 'Showcase #'.$id, 'Pegawai pencapaian tidak tersedia.', '/showcase/'.$id.'/edit');
            }
            Information::whereNotIn('created_by', User::select('id'))->chunkById(100, function ($rows) use ($add) {
                foreach ($rows as $row) {
                    $add('information', $row->title, 'Pengelola sumber tidak tersedia.', '/information');
                }
            });
            Attachment::where('owner_type', 'showcase')->chunkById(100, function ($files) use ($add) {
                foreach ($files as $file) {
                    if (! Storage::disk('local')->exists($file->path)) {
                        $add('information', $file->original_name, 'Lampiran pencapaian tidak tersedia di storage.', '/showcase/'.$file->owner_id.'/edit');
                    }
                }
            });
        }

        return ['groups' => $groups, 'total' => array_sum(array_column($groups, 'total')), 'checked_at' => now()->toIso8601String()];
    }
}
