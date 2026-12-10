<?php

namespace App\Services;

use App\Models\Attachment;
use App\Models\GuestApplicant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class AttachmentService
{
    private array $written = [];

    private int $depth = 0;

    public function transaction(callable $callback): mixed
    {
        if ($this->depth === 0) {
            $this->written = [];
        }
        $start = count($this->written);
        $this->depth++;
        $committed = false;
        try {
            return DB::transaction(function () use ($callback, &$committed) {
                DB::afterCommit(function () use (&$committed) {
                    $committed = true;
                });

                return $callback();
            });
        } catch (\Throwable $e) {
            if (! $committed) {
                Storage::disk('local')->delete(array_slice($this->written, $start));
                $this->written = array_slice($this->written, 0, $start);
            }
            throw $e;
        } finally {
            $this->depth--;
            if ($this->depth === 0) {
                $this->written = [];
            }
        }
    }

    public function save(User|GuestApplicant $u, string $type, int $id, array $files, string $phase = 'submission'): void
    {
        foreach ($files as $file) {
            if ($file instanceof Attachment) {
                $file->update(['owner_type' => $type, 'owner_id' => $id, 'phase' => $phase]);

                continue;
            }
            $path = $file->store('evidence', 'local');
            if (! $path) {
                throw new \RuntimeException('Private attachment storage failed.');
            }
            $this->written[] = $path;
            Attachment::create(['owner_type' => $type, 'owner_id' => $id, 'phase' => $phase, 'path' => $path, 'original_name' => $file->getClientOriginalName(), 'mime' => $file->getMimeType(), 'size' => $file->getSize(), 'sha256' => hash_file('sha256', $file->getRealPath()), ...GuestApplicant::ownerColumns($u, 'uploaded_by')]);
        }
    }
}
