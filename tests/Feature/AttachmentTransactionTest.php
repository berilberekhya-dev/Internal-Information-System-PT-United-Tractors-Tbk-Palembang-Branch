<?php

namespace Tests\Feature;

use App\Models\Attachment;
use App\Models\User;
use App\Services\AttachmentService;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AttachmentTransactionTest extends TestCase
{
    use DatabaseMigrations;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
    }

    public function test_outer_rollback_removes_nested_uploaded_files_but_keeps_prior_evidence(): void
    {
        $u = User::factory()->create();
        $s = app(AttachmentService::class);
        $s->transaction(fn () => $s->save($u, 'case', 1, [UploadedFile::fake()->image('prior.jpg')]));
        $prior = Attachment::firstOrFail()->path;
        try {
            $s->transaction(function () use ($u, $s) {
                $s->transaction(fn () => $s->save($u, 'case', 2, [UploadedFile::fake()->image('nested.jpg')]));
                throw new \RuntimeException('Outer transaction interrupted');
            });
            $this->fail('Rollback expected');
        } catch (\RuntimeException $e) {
            $this->assertSame('Outer transaction interrupted', $e->getMessage());
        }
        $this->assertSame(1, Attachment::count());
        $this->assertSame([$prior], Storage::disk('local')->allFiles('evidence'));
    }

    public function test_after_commit_failure_never_deletes_committed_evidence(): void
    {
        $u = User::factory()->create();
        $s = app(AttachmentService::class);
        try {
            $s->transaction(function () use ($u, $s) {
                $s->save($u, 'case', 1, [UploadedFile::fake()->image('committed.jpg')]);
                DB::afterCommit(fn () => throw new \RuntimeException('Notification interrupted after commit'));
            });
            $this->fail('After commit failure expected');
        } catch (\RuntimeException $e) {
            $this->assertSame('Notification interrupted after commit', $e->getMessage());
        }
        $this->assertSame(1, Attachment::count());
        Storage::disk('local')->assertExists(Attachment::firstOrFail()->path);
    }
}
