<?php

namespace App\Console\Commands;

use App\Models\EmployeeAchievement;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ShowcaseExamples extends Command
{
    protected $signature = 'portal:showcase-examples';

    protected $description = 'Add three clearly fictitious showcase examples only in the local fixture environment';

    public function handle(): int
    {
        if (! app()->environment('local') || ! config('portal.demo')) {
            $this->error('Only local development fixtures are allowed.');

            return self::FAILURE;
        }
        $editor = User::where('employee_id', 'secretary.demo')->firstOrFail();
        DB::transaction(function () use ($editor) {
            foreach (['it_officer.demo' => 'Pengelolaan perangkat dan keamanan informasi', 'mechanic.demo' => 'Keselamatan dan pemeriksaan alat kerja', 'ar_officer.demo' => 'Administrasi dan ketelitian data transaksi'] as $employee => $title) {
                $subject = User::where('employee_id', $employee)->firstOrFail();
                $row = EmployeeAchievement::firstOrCreate(['user_id' => $subject->id, 'title' => $title, 'created_by' => $editor->id], ['kind' => 'training', 'achieved_on' => '2026-10-01', 'description' => 'Contoh lingkungan pengembangan untuk mencoba tampilan lintas departemen. Bukan riwayat pelatihan, kualifikasi, atau sertifikat asli pegawai.', 'published' => true, 'published_at' => now()]);
                if ($row->wasRecentlyCreated) {
                    AuditService::record($editor, 'showcase.fixture_created', $row, ['development_only' => true]);
                }
            }
        });
        $this->info('Three development examples available; no real qualifications or certificates fabricated.');

        return self::SUCCESS;
    }
}
