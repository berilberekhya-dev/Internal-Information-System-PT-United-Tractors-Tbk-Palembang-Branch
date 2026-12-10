<?php

namespace App\Services;

use App\Models\FeedbackComment;
use App\Models\FeedbackReport;
use App\Models\GuestApplicant;
use App\Models\User;
use App\Support\UiText;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class FeedbackService
{
    public function __construct(private AttachmentService $files, private EventService $notifications) {}

    private function event(User|GuestApplicant $u, FeedbackReport $f, string $action, ?string $note = null, array $data = []): void
    {
        $f->events()->create([...GuestApplicant::ownerColumns($u, 'actor_id'), 'action' => $action, 'note' => $note, 'data' => $data]);
        AuditService::record($u, 'feedback.'.$action, $f, $data);
    }

    private function revision(FeedbackReport $f, int $revision): void
    {
        if ($f->revision !== $revision) {
            throw ValidationException::withMessages(['action' => UiText::translate('Laporan berubah. Muat ulang sebelum menyimpan; isian Anda tetap tersedia.')]);
        }
    }

    private function participants(FeedbackReport $f): array
    {
        return $f->comments()->pluck('author_id')->push($f->reporter_id)->unique()->all();
    }

    public function create(User|GuestApplicant $u, array $d, array $photos, string $source = 'participant'): FeedbackReport
    {
        return $this->files->transaction(function () use ($u, $d, $photos, $source) {
            // Per-author lock serializes retries before the report exists.
            $u->newQuery()->whereKey($u->id)->lockForUpdate()->firstOrFail();
            $prior = GuestApplicant::byOwner(FeedbackReport::query(), $u, 'reporter_id')->where('submission_key', $d['submission_key'])->first();
            if ($prior) {
                return $prior;
            }
            $f = FeedbackReport::create([...collect($d)->except(['photos', 'revision'])->all(), ...GuestApplicant::ownerColumns($u, 'reporter_id'), 'status' => 'backlog', 'source' => $source]);
            $this->files->save($u, 'feedback', $f->id, $photos, 'feedback');
            $this->event($u, $f, 'created', null, ['source' => $source]);
            $ids = User::where('active', true)->whereIn('role_code', ['SUPERADMIN', 'DEVELOPER'])->pluck('id');
            $this->notifications->notify($ids, 'feedback.created:'.$f->id, 'Feedback baru', $f->title, '/feedback/'.$f->id);

            return $f;
        });
    }

    public function update(User $u, FeedbackReport $f, array $d, array $photos, array $remove): void
    {
        $old = [];
        $this->files->transaction(function () use ($u, $f, $d, $photos, $remove, &$old) {
            $f = FeedbackReport::lockForUpdate()->findOrFail($f->id);
            abort_unless(! $f->archived_at && $f->reporter_id === $u->id && $f->status === 'backlog', 403);
            $this->revision($f, $d['revision']);
            $attachments = $f->attachments()->get();
            if (array_diff($remove, $attachments->pluck('id')->all()) || $attachments->count() - count(array_unique($remove)) + count($photos) > 5) {
                throw ValidationException::withMessages(['photos' => UiText::translate('Maksimal 5 screenshot; lampiran harus milik laporan ini.')]);
            }
            $before = $f->only(['type', 'title', 'description', 'page', 'steps', 'actual_result', 'expected_result', 'scenario_code']);
            foreach ($attachments->whereIn('id', $remove) as $a) {
                $old[] = $a->path;
                $a->delete();
            }
            $f->update([...collect($d)->except(['photos', 'remove_photos', 'revision', 'submission_key'])->all(), 'revision' => $f->revision + 1]);
            $this->files->save($u, 'feedback', $f->id, $photos, 'feedback');
            $this->event($u, $f, 'edited', null, ['before' => $before, 'after' => $f->only(array_keys($before)), 'removed_attachment_ids' => $remove]);
        });
        if ($old) {
            try {
                Storage::disk('local')->delete($old);
            } catch (\Throwable $e) {
                report($e);
            }
        }
    }

    public function comment(User|GuestApplicant $u, FeedbackReport $f, array $d, array $photos): FeedbackComment
    {
        return $this->files->transaction(function () use ($u, $f, $d, $photos) {
            $f = FeedbackReport::lockForUpdate()->findOrFail($f->id);
            abort_unless(! $f->archived_at, 403);
            abort_if($u instanceof GuestApplicant && ! GuestApplicant::owns($u, $f, 'reporter_id'), 403);
            $prior = GuestApplicant::byOwner($f->comments()->getQuery(), $u, 'author_id')->where('submission_key', $d['submission_key'])->first();
            if ($prior) {
                return $prior;
            }
            $c = $f->comments()->create([...GuestApplicant::ownerColumns($u, 'author_id'), 'body' => $d['body'], 'submission_key' => $d['submission_key']]);
            $this->files->save($u, 'feedback_comment', $c->id, $photos, 'feedback');
            $this->event($u, $f, 'commented', null, ['comment_id' => $c->id]);
            $this->notifications->notify($u instanceof GuestApplicant ? User::where('active', true)->whereIn('role_code', ['SUPERADMIN', 'DEVELOPER'])->pluck('id')->all() : array_diff($this->participants($f), [$u->id]), 'feedback.comment:'.$c->id, 'Komentar feedback baru', $f->title, '/feedback/'.$f->id);

            if ($u instanceof User) {
                GuestNotices::add($f->guest_applicant_id, 'feedback.comment:'.$c->id, 'Ada balasan untuk feedback Anda', '/public/requests/feedback/'.$f->id);
            }

            return $c;
        });
    }

    public function change(User $u, FeedbackReport $f, int $revision, string $action, string $value, ?string $note): void
    {
        abort_unless($u->canManageFeedback(), 403);
        DB::transaction(function () use ($u, $f, $revision, $action, $value, $note) {
            $f = FeedbackReport::lockForUpdate()->findOrFail($f->id);
            $this->revision($f, $revision);
            if ($action === 'status') {
                abort_unless(! $f->archived_at, 403);
                if ($f->status === $value) {
                    return;
                }
                // Every actual transition includes a decision/summary/test instruction.
                if (mb_strlen(trim($note ?? '')) < 3) {
                    throw ValidationException::withMessages(['note' => UiText::translate('Tulis alasan, ringkasan perbaikan, atau cara menguji.')]);
                }
                $before = $f->status;
                $f->update(['status' => $value, 'revision' => $f->revision + 1]);
                $this->event($u, $f, 'status_changed', $note, ['from' => $before, 'to' => $value]);
                $this->notifications->notify(array_diff($this->participants($f), [$u->id]), 'feedback.status:'.$f->id.':'.$f->revision, 'Status feedback berubah', $f->title, '/feedback/'.$f->id);
                GuestNotices::add($f->guest_applicant_id, 'feedback.status:'.$f->id.':'.$f->revision, 'Status feedback berubah', '/public/requests/feedback/'.$f->id);
            } else {
                if ((bool) $f->archived_at === ($value === '1')) {
                    return;
                }
                $f->update(['archived_at' => $value === '1' ? now() : null, 'revision' => $f->revision + 1]);
                $this->event($u, $f, $value === '1' ? 'archived' : 'restored', $note);
            }
        });
    }
}
