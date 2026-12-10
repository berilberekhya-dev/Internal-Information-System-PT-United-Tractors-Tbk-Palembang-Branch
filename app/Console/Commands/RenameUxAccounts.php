<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Support\FixtureCatalog;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class RenameUxAccounts extends Command
{
    protected $signature = 'portal:rename-ux-accounts {--apply} {--backup=}';

    protected $description = 'Rename only the three user-approved local fixture accounts, retaining IDs and permissions';

    public function handle(): int
    {
        if (! app()->environment('local') || ! config('portal.demo')) {
            $this->error('Only the local development fixture environment is allowed.');

            return self::FAILURE;
        }
        if ($this->option('apply')) {
            $backup = realpath((string) $this->option('backup'));
            $root = realpath(base_path('.runtime'));
            if (! $backup || ! $root || ! str_starts_with(strtolower($backup), strtolower($root.DIRECTORY_SEPARATOR)) || ! is_file($backup.'/manifest.json')) {
                $this->error('A project-local safety backup manifest is required before applying names.');

                return self::FAILURE;
            }
            $manifest = json_decode(file_get_contents($backup.'/manifest.json'), true);
            $archive = $backup.'/database.enc';
            if (! is_file($archive) || ($manifest['archive_sha256'] ?? '') !== hash_file('sha256', $archive) || ($manifest['database'] ?? '') !== config('database.connections.pgsql.database')) {
                $this->error('Backup archive does not match its manifest/database.');

                return self::FAILURE;
            }
        }
        DB::transaction(function () {
            foreach (['IT_OFFICER', 'ADH', 'AR_OFFICER'] as $code) {
                $user = User::where('employee_id', strtolower($code).'.demo')->lockForUpdate()->firstOrFail();
                if ($user->role_code !== $code) {
                    throw new \RuntimeException('Unexpected role on fixture account; no changes applied.');
                }
                $next = FixtureCatalog::NAMES[$code];
                if ($user->name !== $next && $this->option('apply')) {
                    $user->update(['name' => $next]);
                }
                $this->line($user->employee_id.' -> '.$next);
            }
        });
        $this->info($this->option('apply') ? 'Names applied; IDs, passwords, capabilities and business history retained.' : 'Dry run only.');

        return self::SUCCESS;
    }
}
