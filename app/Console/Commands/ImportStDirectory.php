<?php

namespace App\Console\Commands;

use App\Models\StPerson;
use App\Models\User;
use App\Services\AuditService;
use App\Services\St\Directory;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class ImportStDirectory extends Command
{
    protected $signature = 'portal:st-directory {file : Berkas JSON privat dari pengelola data cabang} {--apply}';

    protected $description = 'Validasi atau terapkan master terverifikasi dan penugasan ST';

    public function handle(): int
    {
        try {
            $path = realpath($this->argument('file'));
            if (! $path || ! is_file($path) || filesize($path) > 8_000_000) {
                throw new \DomainException('Berkas tidak tersedia atau terlalu besar.');
            }
            $data = json_decode(file_get_contents($path), true, 64, JSON_THROW_ON_ERROR);
            Validator::make($data, [
                'people' => 'required|array|min:1', 'people.*.nrp' => 'required|string|max:80|distinct:ignore_case',
                'people.*.name' => 'required|string|min:2|max:160', 'people.*.email' => 'required|email:rfc|max:254|distinct:ignore_case',
                'people.*.branch' => 'required|string|max:80', 'people.*.department' => 'required|string|max:80',
                'people.*.classification' => ['nullable', Rule::in(array_keys(Directory::ROUTES))],
                'people.*.portal_nrp' => 'nullable|string|max:80', 'people.*.active' => 'required|boolean',
                'people.*.duty' => 'nullable|in:SUPERVISOR,SDH,PDH,BM,ADH,CASHIER', 'people.*.reports_to' => 'sometimes|array',
            ])->validate();
            DB::transaction(function () use ($data) {
                DB::statement('LOCK TABLE st_people IN SHARE ROW EXCLUSIVE MODE');
                foreach ($data['people'] as $row) {
                    $nrp = strtoupper(trim($row['nrp']));
                    $user = isset($row['portal_nrp']) ? User::where('employee_id', $row['portal_nrp'])->firstOrFail() : null;
                    if ($user && strtoupper($user->employee_id) !== $nrp) {
                        throw new \DomainException('NRP akun harus cocok dengan master.');
                    }
                    if (($row['duty'] ?? null) && (! $user || $user->role_code !== $row['duty'] || ($row['active'] && ! $user->active))) {
                        throw new \DomainException('Periksa jabatan dan status akun penerima tugas.');
                    }
                    $email = mb_strtolower(trim($row['email']));
                    if (str_ends_with($email, '.invalid') || (app()->isProduction() && str_ends_with($email, '.test'))) {
                        throw new \DomainException('Email belum dapat digunakan.');
                    }
                    $person = StPerson::firstOrNew(['nrp' => $nrp]);
                    $person->fill(['name' => trim($row['name']), 'email' => $email, 'branch' => trim($row['branch']), 'department' => trim($row['department']),
                        'user_id' => $user?->id, 'classification' => $row['classification'] ?? null, 'active' => $row['active'], 'duty' => $row['duty'] ?? null]);
                    if ($person->isDirty()) {
                        $person->save();
                        AuditService::record(null, 'st.directory.updated', $person, ['fields' => array_keys($person->getChanges())]);
                    }
                }
                foreach ($data['people'] as $row) {
                    $p = StPerson::where('nrp', strtoupper(trim($row['nrp'])))->firstOrFail();
                    if (! array_key_exists('reports_to', $row)) {
                        continue;
                    }
                    $roles = Directory::ROUTES[$p->classification] ?? [];
                    $new = [];
                    foreach ($roles as $role) {
                        $staff = Directory::recipients($p->branch, $role)->where('st_people.nrp', strtoupper($row['reports_to'][$role] ?? ''))->first();
                        if (! $staff || $staff->id === $p->id) {
                            throw new \DomainException('Rute tidak lengkap atau penugasan tidak sesuai cabang.');
                        }
                        $new[$role] = $staff->user_id;
                    }
                    if (count($new) !== count($row['reports_to'])) {
                        throw new \DomainException('Peran tambahan pada rute.');
                    }
                    $q = DB::table('st_reporting')->where('person_id', $p->id);
                    if ($q->pluck('user_id', 'role')->all() != $new) {
                        $q->delete();
                        foreach ($new as $role => $id) {
                            DB::table('st_reporting')->insert(['person_id' => $p->id, 'role' => $role, 'user_id' => $id]);
                        }
                        AuditService::record(null, 'st.reporting.updated', $p, ['assignments' => $new]);
                    }
                }
                if (! $this->option('apply')) {
                    throw new \UnderflowException;
                }
            });
        } catch (\UnderflowException) {
            $this->info('Validasi berhasil. Gunakan --apply untuk menyimpan.');

            return self::SUCCESS;
        } catch (\Throwable $error) {
            $this->error($error instanceof \DomainException ? $error->getMessage() : 'Impor dibatalkan. Periksa format, keunikan identitas, akun dan penugasan.');

            return self::FAILURE;
        }
        $this->info('Master terverifikasi dan penugasan tersimpan.');

        return self::SUCCESS;
    }
}
