<?php

use App\Models\User;
use App\Models\Vehicle;
use App\Support\Organization;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\Hash;

// Katalog lokal dari akun aktif; tidak membuat akun atau mengubah password.
chdir(dirname(__DIR__));
require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

if (! app()->environment('local') || ! config('portal.demo')) {
    throw new RuntimeException('Katalog kredensial hanya untuk lingkungan demo lokal.');
}

$password = (string) env('DEMO_PASSWORD', '');
if ($password === '') {
    throw new RuntimeException('DEMO_PASSWORD lokal belum tersedia.');
}

$users = User::with('teams')->orderBy('employee_id')->get();
$demo = $users->filter(fn ($user) => str_ends_with($user->employee_id, '.demo'));
$capLabels = [
    'manage_users' => 'Administrasi akun/tim',
    'manage_vehicles' => 'Pengelolaan kendaraan',
    'manage_assets' => 'Pengelolaan aset/stock taking',
    'manage_information' => 'Pengelolaan informasi/showcase',
    'view_security' => 'Verifikasi izin kendaraan Security',
];
$lines = [
    'KREDENSIAL TESTING — UT PALEMBANG (LOKAL)',
    'Diperbarui: '.now('Asia/Jakarta')->format('Y-m-d H:i:s').' WIB',
    'Portal: '.config('app.url'),
    'Data akun dan nama diambil dari database aktif, bukan seed lama.',
    'File ini berisi password lokal. Simpan di .runtime yang diabaikan Git.',
    '',
    'PASSWORD DEMO BERSAMA: '.$password,
    'Password hanya berlaku pada akun yang berlabel "cocok" di bawah.',
    'Akun berpassword berbeda tidak direset dan tidak dapat diekspor dari hash.',
    '',
    'POV CEPAT',
    'Staff AR: ar_officer.demo (Kukuh)',
    'IT Officer / administrasi akun dan aset: it_officer.demo (Irawan)',
    'ADH / approver: adh.demo (Ega)',
    'BM: bm.demo | Petugas informasi/showcase: secretary.demo',
    'Security: security.demo | Pengelola kendaraan: ga_officer.demo',
    'Tidak mengasumsikan akun admin.demo; administrator mengikuti manage_users.',
    '',
    'LAYANAN DASAR',
    'Semua akun aktif: layanan pribadi (kendaraan, temuan, tiket IT, perangkat terkait),',
    'informasi dan showcase terpublikasi, notifikasi, profil serta Settings.',
    'Head dapat membaca lintas departemen; hak edit mengikuti kewenangan tambahan.',
    'Approval hanya kendaraan yang menunjuk akun tersebut sebagai approver/pengganti.',
    'Penanganan kasus mengikuti keanggotaan tim/PIC; close tetap melalui pelapor.',
    '',
    'DAFTAR SELURUH AKUN DEMO / ROLE',
];
$matched = 0;
$mismatched = 0;
foreach (Organization::ROLES as $code => [$role, $department]) {
    $lines[] = '';
    $lines[] = $role.' ['.$code.'] — '.($department ?? 'Seluruh cabang');
    $accounts = $demo->where('role_code', $code);
    if ($accounts->isEmpty()) {
        $lines[] = 'Akun testing untuk role ini belum tersedia.';

        continue;
    }
    foreach ($accounts as $user) {
        $matches = Hash::check($password, $user->password);
        $matches ? $matched++ : $mismatched++;
        $lines[] = 'Login: '.$user->employee_id.' | Nama: '.$user->name;
        $lines[] = 'Status: '.($user->active ? 'Aktif' : 'Nonaktif').' | Password demo: '.($matches ? 'cocok (terverifikasi hash)' : 'berbeda — gunakan password akun yang berlaku');
        $lines[] = 'Wajib ganti password: '.($user->must_change_password ? 'Ya' : 'Tidak');
        $lines[] = 'Kewenangan: '.(count($user->capabilities ?? []) ? implode('; ', array_map(fn ($cap) => ($capLabels[$cap] ?? $cap).' ['.$cap.']', $user->capabilities)) : 'Staff/akses jabatan saja; tidak ada kewenangan administrasi tambahan');
        $lines[] = 'Tim penanganan: '.($user->teams->isNotEmpty() ? $user->teams->pluck('name')->implode(', ') : 'Tidak tergabung');
        $primary = Vehicle::where('active', true)->where('approver_id', $user->id)->count();
        $backup = Vehicle::where('active', true)->where('backup_approver_id', $user->id)->count();
        $lines[] = 'Approval kendaraan aktif: utama '.$primary.'; pengganti '.$backup;
        if ($user->isHead()) {
            $lines[] = 'POV head: baca operasional lintas departemen; broadcast '.($code === 'BM' ? 'seluruh cabang' : 'departemen sendiri').'.';
        }
    }
}
$other = $users->reject(fn ($user) => str_ends_with($user->employee_id, '.demo'));
if ($other->isNotEmpty()) {
    $lines[] = '';
    $lines[] = 'AKUN LOKAL LAIN (BUKAN .demo; PASSWORD TIDAK DIEKSPOR)';
    foreach ($other as $user) {
        $lines[] = $user->employee_id.' | '.$user->name.' | '.$user->role_name.' | '.($user->active ? 'Aktif' : 'Nonaktif');
    }
}
$unknownRoles = $demo->reject(fn ($user) => array_key_exists($user->role_code, Organization::ROLES));
if ($unknownRoles->isNotEmpty()) {
    throw new RuntimeException('Ada role demo yang tidak ada dalam katalog organisasi.');
}
$target = base_path('.runtime/demo-credentials.txt');
if (! is_dir(dirname($target))) {
    mkdir(dirname($target), 0700, true);
}
$temporary = $target.'.tmp';
if (file_put_contents($temporary, implode(PHP_EOL, $lines).PHP_EOL, LOCK_EX) === false || ! rename($temporary, $target)) {
    throw new RuntimeException('Gagal menyimpan katalog kredensial lokal.');
}
echo json_encode(['file' => '.runtime/demo-credentials.txt', 'demo_accounts' => $demo->count(), 'roles_covered' => $demo->pluck('role_code')->unique()->count(), 'password_matches' => $matched, 'password_mismatches' => $mismatched, 'other_local_accounts' => $other->count()], JSON_UNESCAPED_SLASHES).PHP_EOL;
