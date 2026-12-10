<?php

namespace Database\Seeders;

use App\Models\Asset;
use App\Models\Information;
use App\Models\Team;
use App\Models\User;
use App\Models\Vehicle;
use App\Services\AssetService;
use App\Services\CaseService;
use App\Services\EventService;
use App\Services\VehicleService;
use App\Support\FixtureCatalog;
use App\Support\InspectionCatalog;
use App\Support\Organization;
use Illuminate\Database\Seeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local') || ! config('portal.demo') || ! env('DEMO_PASSWORD')) {
            throw new \RuntimeException('Seed demo hanya di local, password melalui environment.');
        }
        if (Vehicle::exists()) {
            throw new \RuntimeException('Seed demo membutuhkan database kosong; jangan menimpa data yang sudah ada.');
        }
        $users = [];
        $hash = Hash::make(env('DEMO_PASSWORD'));
        foreach (Organization::ROLES as $code => [$name,$department]) {
            $caps = match ($code) {
                'IT_OFFICER' => ['manage_users', 'manage_assets'],'GA_OFFICER' => ['manage_vehicles'],'SECRETARY' => ['manage_information'],'SECURITY' => ['view_security'],default => []
            };
            $users[$code] = User::create(['employee_id' => strtolower($code).'.demo', 'name' => FixtureCatalog::NAMES[$code], 'email' => strtolower($code).'@demo.invalid', 'password' => $hash, 'role_code' => $code, 'department' => $department, 'location' => 'UT Palembang', 'active' => true, 'must_change_password' => false, 'capabilities' => $caps]);
        }
        foreach (['GA' => 'General Affairs', 'IT' => 'IT Support', 'K3' => 'K3', 'SERVICE' => 'Service'] as $code => $name) {
            $teams[$code] = Team::create(['code' => $code, 'name' => $name]);
        }
        $teams['GA']->users()->sync([$users['GA_OFFICER']->id, $users['GA_MAINTENANCE']->id]);
        $teams['IT']->users()->sync([$users['IT_OFFICER']->id]);
        $teams['K3']->users()->sync([$users['FACILITY_OFFICER']->id]);
        $teams['SERVICE']->users()->sync([$users['MECHANIC']->id, $users['SUPERVISOR']->id]);
        for ($i = 1; $i <= 43; $i++) {
            $vehicles[$i] = Vehicle::create([...FixtureCatalog::vehicle($i), 'kind' => $i <= 8 ? 'official' : 'shared', 'holder_id' => $i <= 8 ? array_values($users)[($i - 1) % count($users)]->id : null, 'approver_id' => $users['ADH']->id, 'backup_approver_id' => $users['BM']->id, 'optional_equipment' => []]);
        }
        for ($i = 1; $i <= 12; $i++) {
            $assets[$i] = Asset::create([...FixtureCatalog::asset($i), 'condition' => $i === 3 ? 'suboptimal' : 'normal', 'location' => 'UT Palembang', 'user_id' => $i <= 5 ? array_values($users)[$i]->id : null, 'external_name' => $i === 12 ? 'Rudi Hartono' : null, 'external_position' => $i === 12 ? 'Operator' : null, 'external_organization' => $i === 12 ? 'PT Mitra Teknik Palembang' : null, 'pic_id' => $users['IT_OFFICER']->id]);
        }
        $image = imagecreatetruecolor(640, 360);
        $bg = imagecolorallocate($image, 240, 242, 244);
        $ink = imagecolorallocate($image, 32, 33, 36);
        imagefill($image, 0, 0, $bg);
        imagestring($image, 5, 150, 155, 'BUKTI PEMERIKSAAN', $ink);
        $file = storage_path('app/demo-evidence.jpg');
        imagejpeg($image, $file);
        imagedestroy($image);
        $photo = fn () => [new UploadedFile($file, 'bukti-pemeriksaan.jpg', 'image/jpeg', null, true)];
        $input = function (Vehicle $v, string $purpose) {
            $kind = InspectionCatalog::kind($v);
            $answers = [];
            foreach (InspectionCatalog::fields($kind, $v) as $f) {
                $answers[$f['key']] = $f['optional'] ? 'na' : 'ok';
            }

            return ['vehicle_id' => $v->id, 'submission_key' => Str::uuid()->toString(), 'purpose' => $purpose, 'snapshot_version' => $v->version, 'inspection_kind' => $kind, 'inspection_metadata' => ['odometer' => 1000, 'last_service_odometer' => 500, 'notes' => 'Pemeriksaan sebelum kegiatan operasional'], 'answers' => $answers, 'fitness' => ['rest' => 'gt6', 'no_drowsy_medication' => true, 'no_concentration_issue' => true, 'healthy' => true, 'driver_ready' => true, 'counselling_confirmed' => false], 'conclusion' => 'fit', 'consent' => ['unit' => true, 'fitness' => true, 'risk' => true]];
        };
        $service = app(VehicleService::class);
        $req = $service->submit($users['GA_OFFICER'], $input($vehicles[9], 'Kunjungan operasional'), $photo());
        $service->decide($users['ADH'], $req, true, null);
        $service->submit($users['MECHANIC'], $input($vehicles[9]->fresh(), 'Kunjungan area kerja'), $photo());
        $case = app(CaseService::class);
        $c = $case->create($users['SECRETARY'], ['kind' => 'finding', 'team_id' => $teams['GA']->id, 'title' => 'Galon ruang kerja kosong', 'description' => 'Galon di ruang kerja perlu diganti.', 'location' => 'Ruang ADM'], $photo());
        $case->assign($users['GA_OFFICER'], $c, $users['GA_OFFICER']->id);
        $case->resolve($users['GA_OFFICER'], $c, 'Galon telah diganti; mohon verifikasi.', $photo());
        $case->create($users['WAREHOUSE'], ['kind' => 'finding', 'team_id' => $teams['K3']->id, 'title' => 'Lampu area gudang', 'description' => 'Lampu area gudang membutuhkan pemeriksaan.', 'location' => 'Gudang'], $photo());
        $case->create($users['CASHIER'], ['kind' => 'it', 'team_id' => $teams['IT']->id, 'title' => 'Perangkat terasa lambat', 'description' => 'Perangkat memerlukan pemeriksaan IT.', 'location' => 'Ruang ADM'], $photo());
        $s = app(AssetService::class)->createStocktake($users['IT_OFFICER'], ['title' => 'Pendataan perangkat cabang', 'starts_on' => now()->subDays(5)->toDateString(), 'ends_on' => now()->addDays(14)->toDateString(), 'asset_ids' => array_map(fn ($a) => $a->id, $assets)]);
        app(AssetService::class)->confirm($users['IT_OFFICER'], $s, $assets[1]->id, 'normal', 'UT Palembang');
        Information::create(['title' => 'Pelatihan operasional cabang', 'kind' => 'training', 'description' => 'Pelatihan prosedur dan koordinasi operasional cabang.', 'starts_at' => now()->addDays(3), 'location' => 'Ruang pelatihan', 'published' => true, 'created_by' => $users['SECRETARY']->id]);
        Information::create(['title' => 'Pendataan perangkat dimulai', 'kind' => 'announcement', 'description' => 'Konfirmasikan kondisi dan lokasi perangkat pada menu konfirmasi perangkat.', 'published' => true, 'created_by' => $users['SECRETARY']->id]);
        app(EventService::class)->publishPending();
    }
}
