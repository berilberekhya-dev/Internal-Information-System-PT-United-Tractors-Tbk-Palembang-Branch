<?php

namespace App\Services;

use App\Models\Asset;
use App\Models\CaseRecord;
use App\Models\User;
use App\Models\Vehicle;

class AccountDependencies
{
    public function forUser(User $u): array
    {
        $vehicles = Vehicle::where('active', true)->where(fn ($q) => $q->where('holder_id', $u->id)->orWhere('approver_id', $u->id)->orWhere('backup_approver_id', $u->id)->orWhere('current_borrower_id', $u->id))->get();
        $assets = Asset::where(fn ($q) => $q->where('pic_id', $u->id)->orWhere('user_id', $u->id))->get();
        $cases = CaseRecord::where('status', 'open')->where('pic_id', $u->id)->get();

        return ['vehicles' => $vehicles->map(fn ($v) => ['id' => $v->id, 'title' => $v->plate, 'href' => '/kelola/kendaraan?editor=vehicle&record='.$v->id, 'roles' => array_values(array_filter(['holder' => $v->holder_id === $u->id ? 'Holder' : null, 'approver' => $v->approver_id === $u->id ? 'Approver' : null, 'backup' => $v->backup_approver_id === $u->id ? 'Pengganti' : null, 'responsible' => $v->current_borrower_id === $u->id ? 'Penanggung jawab terakhir' : null]))])->all(),
            'assets' => $assets->map(fn ($a) => ['id' => $a->id, 'title' => $a->asset_number, 'href' => '/aset?scope=manage&editor=asset&record='.$a->id, 'roles' => [$a->pic_id === $u->id ? 'PIC UT' : 'Pengguna']])->all(),
            'cases' => $cases->map(fn ($c) => ['id' => $c->id, 'title' => $c->title, 'href' => '/cases/'.$c->id, 'roles' => ['PIC']])->all()];
    }
}
