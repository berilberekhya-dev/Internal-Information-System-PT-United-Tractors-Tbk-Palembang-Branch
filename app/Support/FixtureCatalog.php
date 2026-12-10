<?php

namespace App\Support;

final class FixtureCatalog
{
    // Identitas fiktif khusus pengembangan, bukan pegawai/master resmi UT.
    public const NAMES = [
        'BM' => 'Arif Pratama', 'ADH' => 'Ega', 'SECRETARY' => 'Nadia Putri',
        'CASHIER' => 'Siska Amelia', 'GA_OFFICER' => 'Rizky Ramadhan',
        'GA_MAINTENANCE' => 'Agus Setiawan', 'IT_OFFICER' => 'Irawan',
        'AR_OFFICER' => 'Kukuh', 'SECURITY' => 'Hendra Wijaya',
        'PDH' => 'Andi Kurniawan', 'PTO' => 'Rina Permatasari', 'COP' => 'Yoga Prasetyo',
        'WAREHOUSE' => 'Budi Santoso', 'ASC' => 'Aulia Rahma', 'PSC' => 'Reza Firmansyah',
        'PART_ADMIN' => 'Dewi Anggraini', 'SDH' => 'Aditya Wibowo',
        'SERVICE_ADMIN' => 'Intan Maharani', 'BOO' => 'Teguh Handoko',
        'SCHEDULER' => 'Nanda Saputra', 'SUPERVISOR' => 'Eko Purnomo',
        'MECHANIC' => 'Wahyu Hidayat', 'FACILITY_OFFICER' => 'Satria Mahendra',
    ];

    public static function vehicle(int $number): array
    {
        $models = ['Toyota Innova', 'Toyota Hilux', 'Mitsubishi Triton', 'Toyota Avanza', 'Daihatsu Xenia'];

        return ['plate' => 'BG '.(2000 + $number).' UT', 'name' => $models[($number - 1) % count($models)]];
    }

    public static function asset(int $number): array
    {
        return ['asset_number' => 'UT-PLB-IT-'.str_pad($number, 3, '0', STR_PAD_LEFT),
            'serial_number' => 'PF4PLB'.str_pad($number, 4, '0', STR_PAD_LEFT),
            'material' => $number % 3 === 0 ? 'pc' : 'laptop',
            'brand' => $number % 3 === 0 ? 'Dell OptiPlex' : ($number % 2 === 0 ? 'HP ProBook' : 'Lenovo ThinkPad')];
    }
}
