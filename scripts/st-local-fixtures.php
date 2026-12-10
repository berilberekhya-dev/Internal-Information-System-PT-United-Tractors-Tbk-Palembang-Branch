<?php

use App\Models\User;
use App\Support\Organization;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\Artisan;

$root = dirname(__DIR__);
chdir($root);
require $root.'/vendor/autoload.php';
$app = require $root.'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$profile = match (config('database.connections.pgsql.database')) {
    'ut_portal_st_local' => 'manual',
    'ut_portal_st_browser' => 'browser',
    default => null,
};
$password = getenv('ST_LOCAL_FIXTURE_PASSWORD');
if (! $profile || ! app()->isLocal() || config('database.connections.pgsql.host') !== '127.0.0.1'
    || (string) config('database.connections.pgsql.port') !== '55441' || strlen($password ?: '') < 16
    || config('public_services.mail_enabled') || config('st.email_enabled')) {
    throw new RuntimeException('Fixture Surat Tugas memerlukan database simulasi lokal.');
}

$people = [];
$accounts = [];
$applicants = [];
$prepilotNames = [
    'SPV-A' => 'Eko Purnomo',
    'SDH' => 'Aditya Wibowo',
    'PDH' => 'Andi Kurniawan',
    'BM' => 'Arif Pratama',
    'ADH' => 'Ega',
    'CASHIER' => 'Siska Amelia',
];
foreach ($profile === 'manual' ? ['LAB'] : ['CHROMIUM', 'WEBKIT'] as $pack) {
    $branch = 'ST-'.$pack;
    $staff = [
        'SPV-A' => ['Raka Wijaya', 'SUPERVISOR'],
        'SPV-B' => ['Tari Mahendra', 'SUPERVISOR'],
        'SDH' => ['Yusuf Haryanto', 'SDH'],
        'PDH' => ['Elisa Wibowo', 'PDH'],
        'BM' => ['Nanda Prasetyo', 'BM'],
        'ADH' => ['Sinta Permata', 'ADH'],
        'CASHIER' => ['Dewi Anggraini', 'CASHIER'],
        'ADM' => ['Rani Saputri', 'AR_OFFICER'],
    ];
    foreach ($staff as $code => [$name, $role]) {
        $name = $profile === 'manual' ? ($prepilotNames[$code] ?? $name) : $name;
        $nrp = $branch.'-'.$code;
        $email = strtolower($nrp).'@example.test';
        $department = Organization::roles()[$role][1];
        User::firstOrCreate(['employee_id' => $nrp], [
            'name' => $name, 'email' => $email, 'password' => $password,
            'role_code' => $role, 'department' => $department, 'location' => 'Palembang',
            'active' => true, 'must_change_password' => false, 'capabilities' => [],
        ]);
        $accounts[$pack][$code] = $nrp;
        $people[$nrp] = [
            'nrp' => $nrp, 'portal_nrp' => $nrp, 'name' => $name, 'email' => $email,
            'branch' => $branch, 'department' => $department ?? 'Kantor Cabang', 'active' => true,
            'duty' => $code === 'ADM' ? null : $role,
        ];
    }

    $requests = [
        'MEK-A' => ['Agus Pradana', 'Mekanik', 'Service', ['SUPERVISOR' => 'SPV-A', 'SDH' => 'SDH', 'ADH' => 'ADH']],
        'MEK-B' => ['Wawan Setiawan', 'Mekanik', 'Service', ['SUPERVISOR' => 'SPV-B', 'SDH' => 'SDH', 'ADH' => 'ADH']],
        'PART' => ['Bayu Ramadhan', 'Staff Part', 'Sparepart', ['PDH' => 'PDH', 'ADH' => 'ADH']],
        'ADM' => ['Rani Saputri', 'Staff Adm', 'ADM', ['ADH' => 'ADH']],
        'BC' => ['Maya Nadira', 'Business Consultant', 'Marketing', ['BM' => 'BM', 'ADH' => 'ADH']],
    ];
    foreach ($requests as $code => [$name, $classification, $department, $route]) {
        $nrp = $branch.'-'.$code;
        $employee = [
            'nrp' => $nrp, 'name' => $name, 'email' => strtolower($nrp).'@example.test',
            'branch' => $branch, 'department' => $department, 'classification' => $classification, 'active' => true,
            'reports_to' => array_map(fn (string $stage) => $branch.'-'.$stage, $route),
        ];
        $people[$nrp] = array_replace($people[$nrp] ?? [], $employee);
        $applicants[$pack][$code] = $employee;
    }
}

$folder = $root.'/.runtime/st-local/'.$profile;
$directory = $folder.'/directory.json';
file_put_contents($directory, json_encode(['people' => array_values($people)], JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR));
foreach ([false, true] as $apply) {
    if (Artisan::call('portal:st-directory', ['file' => $directory, '--apply' => $apply]) !== 0) {
        fwrite(STDERR, trim(Artisan::output())."\n");
        exit(1);
    }
}
file_put_contents($folder.'/fixtures.json', json_encode(compact('accounts', 'applicants'), JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR));
echo count($people)." identitas fiktif siap. Perubahan master memakai importer Surat Tugas.\n";
