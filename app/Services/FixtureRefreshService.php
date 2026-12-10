<?php

namespace App\Services;

use App\Models\Asset;
use App\Models\CaseRecord;
use App\Models\Information;
use App\Models\Stocktake;
use App\Models\User;
use App\Models\Vehicle;
use App\Support\FixtureCatalog;
use App\Support\Organization;
use Illuminate\Support\Facades\DB;

class FixtureRefreshService
{
    public function refresh(bool $apply = false): array
    {
        if (! app()->environment('local') || ! config('portal.demo')) {
            throw new \RuntimeException('Fixture refresh hanya di lingkungan local dengan PORTAL_DEMO_MODE=true.');
        }

        return DB::transaction(function () use ($apply) {
            $changes = [];
            $update = function ($row, array $data) use ($apply, &$changes) {
                if ($data === []) {
                    return;
                }
                $changes[] = ['table' => $row->getTable(), 'id' => $row->id, 'fields' => array_keys($data)];
                if ($apply) {
                    $row->update($data);
                }
            };
            foreach (Organization::ROLES as $code => [$role]) {
                $user = User::where('employee_id', strtolower($code).'.demo')->lockForUpdate()->first();
                if ($user && $user->name === 'Demo · '.$role) {
                    $data = ['name' => FixtureCatalog::NAMES[$code]];
                    if ($user->location === 'Palembang (demo)') {
                        $data['location'] = 'UT Palembang';
                    }
                    $update($user, $data);
                }
            }
            for ($number = 1; $number <= 43; $number++) {
                $vehicle = Vehicle::where('plate', 'DEMO-'.str_pad($number, 3, '0', STR_PAD_LEFT))->lockForUpdate()->first();
                if ($vehicle && $vehicle->name === 'Unit demo '.str_pad($number, 2, '0', STR_PAD_LEFT)) {
                    $update($vehicle, FixtureCatalog::vehicle($number));
                }
            }
            for ($number = 1; $number <= 12; $number++) {
                $asset = Asset::where('asset_number', 'DEMO-IT-'.str_pad($number, 3, '0', STR_PAD_LEFT))
                    ->where('serial_number', 'DEMO-SN-'.str_pad($number, 4, '0', STR_PAD_LEFT))->lockForUpdate()->first();
                if ($asset) {
                    $data = FixtureCatalog::asset($number);
                    unset($data['material']);
                    if ($asset->brand !== 'Perangkat contoh') {
                        unset($data['brand']);
                    }
                    if ($asset->location === 'Palembang (demo)') {
                        $data['location'] = 'UT Palembang';
                    }
                    foreach (['external_name' => ['Pengguna mitra demo', 'Rudi Hartono'],
                        'external_position' => ['Operator demo', 'Operator'],
                        'external_organization' => ['Mitra demo', 'PT Mitra Teknik Palembang']] as $key => [$old, $new]) {
                        if ($asset->{$key} === $old) {
                            $data[$key] = $new;
                        }
                    }
                    $update($asset, $data);
                }
            }
            // Only exact original, editable seed records; never rewrite cases/consent/audit history.
            $cases = [
                ['secretary.demo', 'Demo · Galon ruang kerja kosong', 'Galon ruang kerja kosong', 'Data contoh: galon di ruang kerja perlu diganti.', 'Galon di ruang kerja perlu diganti.', 'Ruang ADM (demo)', 'Ruang ADM'],
                ['warehouse.demo', 'Demo · Lampu area gudang', 'Lampu area gudang', 'Data contoh: lampu area gudang membutuhkan pemeriksaan.', 'Lampu area gudang membutuhkan pemeriksaan.', 'Gudang (demo)', 'Gudang'],
                ['cashier.demo', 'Demo · Perangkat terasa lambat', 'Perangkat terasa lambat', 'Data contoh: perangkat memerlukan pemeriksaan IT.', 'Perangkat memerlukan pemeriksaan IT.', 'ADM (demo)', 'Ruang ADM'],
            ];
            foreach ($cases as [$employee, $oldTitle, $newTitle, $oldDescription, $newDescription, $oldLocation, $newLocation]) {
                $reporter = User::where('employee_id', $employee)->first();
                if (! $reporter) {
                    continue;
                }
                foreach (CaseRecord::where('reporter_id', $reporter->id)->where('status', 'open')->where('title', $oldTitle)->lockForUpdate()->get() as $case) {
                    $data = ['title' => $newTitle];
                    if ($case->description === $oldDescription) {
                        $data['description'] = $newDescription;
                    }
                    if ($case->location === $oldLocation) {
                        $data['location'] = $newLocation;
                    }
                    $update($case, $data);
                }
            }
            $secretary = User::where('employee_id', 'secretary.demo')->first();
            if ($secretary) {
                foreach ([
                    ['Demo · Pelatihan operasional cabang', 'Pelatihan operasional cabang', 'Jadwal contoh untuk demonstrasi portal.', 'Pelatihan prosedur dan koordinasi operasional cabang.'],
                    ['Demo · Pendataan perangkat dimulai', 'Pendataan perangkat dimulai', 'Informasi contoh: konfirmasi perangkat pada menu stock taking.', 'Konfirmasikan kondisi dan lokasi perangkat pada menu konfirmasi perangkat.'],
                ] as [$old, $new, $oldDescription, $newDescription]) {
                    foreach (Information::where('created_by', $secretary->id)->where('title', $old)->lockForUpdate()->get() as $info) {
                        $data = ['title' => $new];
                        if ($info->description === $oldDescription) {
                            $data['description'] = $newDescription;
                        }
                        if ($info->location === 'Ruang pelatihan (demo)') {
                            $data['location'] = 'Ruang pelatihan';
                        }
                        $update($info, $data);
                    }
                }
            }
            $it = User::where('employee_id', 'it_officer.demo')->first();
            if ($it) {
                foreach (Stocktake::where('created_by', $it->id)->where('title', 'Demo · Pendataan perangkat')->lockForUpdate()->get() as $campaign) {
                    $update($campaign, ['title' => 'Pendataan perangkat cabang']);
                }
            }

            return $changes;
        });
    }
}
