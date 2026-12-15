<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Str;

/**
 * The workspace navigation (spec 01, plan section 4): at most five destinations per person, chosen from capabilities and
 * assignments. A role code only picks the row of the plan's table (ADH and Secretary are the dashboard and letter roles of
 * DEC-057 and DEC-067); it never grants an approval or a page: policies on the server still decide every action. Everything
 * else sits under "Lainnya" (a sheet) or in the account menu. The server marks the current destination and the browser
 * renders exactly this list.
 */
final class PortalNav
{
    /** key => [label, Lucide icon, href, path prefixes that make it the current destination] */
    private const DESTINATIONS = [
        'beranda' => ['Beranda', 'house', '/beranda', ['/beranda']],
        'pekerjaan' => ['Pekerjaan', 'clipboard-list', '/pekerjaan', ['/pekerjaan', '/cases', '/vehicle-requests', '/st/mine', '/st/tasks']],
        'layanan' => ['Layanan', 'square-plus', '/layanan', ['/layanan', '/cases/create', '/vehicles']],
        'kotak' => ['Kotak masuk', 'inbox', '/kotak-masuk', ['/kotak-masuk', '/notifications']],
        'aset' => ['Aset', 'package', '/aset', ['/aset']],
        'kendaraan' => ['Kendaraan', 'car', '/vehicles', ['/vehicles', '/vehicle-requests', '/kelola/kendaraan']],
        'surat' => ['Surat', 'file-text', '/surat', ['/surat']],
        'bukti-transfer' => ['Bukti transfer', 'receipt-text', '/bukti-transfer', ['/bukti-transfer']],
        'surat-tugas' => ['Surat Tugas', 'briefcase-business', '/st/tasks', ['/st/tasks', '/st/mine']],
        'dasbor' => ['Dasbor', 'chart-column', '/dasbor', ['/dasbor']],
        'kelola' => ['Kelola', 'settings-2', '/kelola/akun', ['/kelola']],
        'feedback' => ['Feedback', 'message-square-warning', '/feedback', ['/feedback']],
        'status' => ['Status kendaraan', 'shield-check', '/security/vehicles', ['/security']],
    ];

    /** @return array{primary: list<array<string,mixed>>, more: list<array{group: string, items: list<array<string,string>>}>} */
    public static function for(User $user, string $path, bool $canApproveVehicles = false, ?string $stDuty = null): array
    {
        $path = '/'.ltrim($path, '/');
        $teams = $user->teamCodes();
        $has = fn (string $cap) => $user->hasCapability($cap);
        $head = $user->isHead();
        $lainnya = ['lainnya'];

        $keys = match (true) {
            $user->isSystemRole() => ['beranda', 'kelola', 'feedback', 'pekerjaan', 'kotak'],
            $user->role_code === 'ADH' => ['beranda', 'dasbor', 'pekerjaan', 'surat', 'kotak'],
            $stDuty === 'CASHIER' || $user->role_code === 'CASHIER' => ['beranda', 'surat-tugas', 'pekerjaan', 'layanan', 'kotak'],
            $user->role_code === 'SECRETARY' => ['beranda', 'surat', 'pekerjaan', 'layanan', 'kotak'],
            $user->managesTransferProofs() => ['beranda', 'bukti-transfer', 'pekerjaan', 'layanan', 'kotak'],
            in_array('IT', $teams, true) => ['beranda', 'pekerjaan', 'aset', 'layanan', 'kotak'],
            array_intersect(['GA', 'K3'], $teams) !== [] => $has('manage_vehicles') ? ['beranda', 'pekerjaan', 'kendaraan', 'layanan', 'kotak'] : ['beranda', 'pekerjaan', 'layanan', 'kotak', ...$lainnya],
            $user->role_code === 'SECURITY' => ['beranda', $has('view_security') ? 'status' : 'layanan', 'kotak'],
            default => ['beranda', 'pekerjaan', 'layanan', 'kotak', ...$lainnya],
        };

        $primary = [];
        foreach ($keys as $key) {
            if ($key === 'lainnya') {
                $primary[] = ['key' => 'lainnya', 'label' => 'Lainnya', 'icon' => 'ellipsis'];

                continue;
            }
            [$label, $icon, $href] = self::DESTINATIONS[$key];
            $primary[] = ['key' => $key, 'label' => $label, 'icon' => $icon, 'href' => $href, 'current' => false];
        }
        // The most specific matching prefix wins, so /cases/create is Layanan and /cases/7 is Pekerjaan.
        $best = null;
        $bestLength = -1;
        foreach ($primary as $i => $item) {
            foreach (self::DESTINATIONS[$item['key']][3] ?? [] as $prefix) {
                if ((Str::startsWith($path, $prefix.'/') || $path === $prefix) && strlen($prefix) > $bestLength) {
                    [$best, $bestLength] = [$i, strlen($prefix)];
                }
            }
        }
        if ($best !== null) {
            $primary[$best]['current'] = true;
        }

        $inPrimary = array_column($primary, 'key');
        $more = [];
        $add = function (string $group, string $label, string $icon, string $href, bool $show = true) use (&$more, $inPrimary) {
            if ($show) {
                $more[$group][] = compact('label', 'icon', 'href');
            }
        };
        $add('Layanan dan pekerjaan', 'Layanan', 'square-plus', '/layanan', ! in_array('layanan', $inPrimary, true));
        $add('Layanan dan pekerjaan', 'Pengajuan Surat Tugas', 'briefcase-business', '/st/mine', ! in_array('surat-tugas', $inPrimary, true) && $stDuty !== 'CASHIER');
        $add('Layanan dan pekerjaan', 'Antrean Surat Tugas', 'briefcase-business', '/st/tasks', $stDuty !== null && ! in_array('surat-tugas', $inPrimary, true));
        $add('Layanan dan pekerjaan', 'Register nomor surat', 'file-text', '/surat', ! in_array('surat', $inPrimary, true));
        $add('Layanan dan pekerjaan', 'Kendaraan', 'car', '/vehicles', ! in_array('kendaraan', $inPrimary, true));
        $add('Layanan dan pekerjaan', 'Persetujuan kendaraan', 'car', '/vehicles?scope=approvals&status=pending', $canApproveVehicles);
        $add('Layanan dan pekerjaan', 'Pemeriksaan izin', 'shield-check', '/security/vehicles', $has('view_security'));
        $add('Layanan dan pekerjaan', 'Aset dan perangkat', 'package', '/aset?scope=mine', ! in_array('aset', $inPrimary, true));
        $add('Layanan dan pekerjaan', 'Konfirmasi perangkat', 'check', '/aset/stock-opname');
        $add('Informasi', 'Informasi cabang', 'info', '/information');
        $add('Informasi', 'Pelatihan dan pencapaian', 'circle-check', '/showcase');
        $add('Informasi', 'Feedback dan bug portal', 'message-square-warning', '/feedback', ! in_array('feedback', $inPrimary, true));
        $add('Pengelolaan', 'Dasbor', 'chart-column', '/dasbor', $head && ! in_array('dasbor', $inPrimary, true));
        $add('Pengelolaan', 'Pengguna dan tim', 'clipboard-list', '/kelola/akun', $has('manage_users') && ! in_array('kelola', $inPrimary, true));
        $add('Pengelolaan', 'Master kendaraan', 'car', '/kelola/kendaraan', $has('manage_vehicles'));
        $add('Pengelolaan', 'Pos gerbang', 'shield-check', '/kelola/pos', $user->role_code === 'SUPERADMIN');
        $add('Pengelolaan', 'Kesiapan data', 'circle-check', '/kelola/kesiapan-data', $user->capabilities !== null && array_intersect(['manage_users', 'manage_assets', 'manage_vehicles', 'manage_information'], $user->effectiveCapabilities()) !== []);
        $add('Pengelolaan', 'Pengiriman email', 'info', '/kelola/email', $user->role_code === 'SUPERADMIN');

        return [
            'primary' => $primary,
            'more' => array_map(fn ($group, $items) => ['group' => $group, 'items' => $items], array_keys($more), array_values($more)),
        ];
    }
}
