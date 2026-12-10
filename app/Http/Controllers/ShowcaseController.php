<?php

namespace App\Http\Controllers;

use App\Models\EmployeeAchievement;
use App\Models\User;
use App\Services\AttachmentService;
use App\Services\AuditService;
use App\Support\Organization;
use App\Support\UiText;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ShowcaseController extends Controller
{
    private function editor(Request $r): void
    {
        abort_unless($r->user()->hasCapability('manage_information'), 403);
    }

    public function index(Request $r)
    {
        $manage = $r->user()->hasCapability('manage_information');
        $filters = $r->validate(['q' => 'nullable|string|max:160', 'department' => ['nullable', Rule::in(Organization::DEPARTMENTS)], 'kind' => 'nullable|in:training,qualification,achievement']);
        $query = EmployeeAchievement::forDisplay()->orderByDesc('published_at')->orderByDesc('id');
        if (! $manage) {
            $query->where('published', true);
        }
        if (! empty($filters['q'])) {
            $search = '%'.addcslashes($filters['q'], '%_\\').'%';
            $query->where(fn ($q) => $q->where('title', 'ilike', $search)->orWhereHas('employee', fn ($e) => $e->where('name', 'ilike', $search)));
        }
        if (! empty($filters['department'])) {
            $query->whereHas('employee', fn ($e) => $e->where('department', $filters['department']));
        }
        if (! empty($filters['kind'])) {
            $query->where('kind', $filters['kind']);
        }

        return Inertia::render('Showcase', ['records' => $query->paginate(12)->withQueryString(), 'filters' => $filters, 'departments' => Organization::DEPARTMENTS, 'canManage' => $manage]);
    }

    public function show(Request $r, EmployeeAchievement $achievement)
    {
        abort_unless($achievement->published || $r->user()->hasCapability('manage_information'), 403);

        return Inertia::render('ShowcaseDetail', ['record' => EmployeeAchievement::forDisplay()->findOrFail($achievement->id), 'canManage' => $r->user()->hasCapability('manage_information')]);
    }

    public function create(Request $r)
    {
        return $this->form($r);
    }

    public function edit(Request $r, EmployeeAchievement $achievement)
    {
        return $this->form($r, $achievement);
    }

    private function form(Request $r, ?EmployeeAchievement $achievement = null)
    {
        $this->editor($r);

        return Inertia::render('ShowcaseForm', ['record' => $achievement ? EmployeeAchievement::forDisplay()->findOrFail($achievement->id) : null, 'users' => User::orderBy('name')->get(['id', 'name', 'department', 'role_code'])->map(fn ($u) => [...$u->toArray(), 'role_name' => $u->role_name])]);
    }

    public function store(Request $r, AttachmentService $files)
    {
        return $this->save($r, $files);
    }

    public function update(Request $r, EmployeeAchievement $achievement, AttachmentService $files)
    {
        return $this->save($r, $files, $achievement);
    }

    private function save(Request $r, AttachmentService $files, ?EmployeeAchievement $achievement = null)
    {
        $this->editor($r);
        $data = $r->validate([
            'user_id' => 'required|exists:users,id', 'kind' => 'required|in:training,qualification,achievement',
            'title' => 'required|string|max:160', 'issuer' => 'nullable|string|max:160',
            'achieved_on' => 'required|date_format:Y-m-d', 'expires_on' => 'nullable|date_format:Y-m-d|after_or_equal:achieved_on',
            'description' => 'nullable|string|max:5000', 'published' => 'required|boolean',
            'certificate' => 'nullable|file|mimes:pdf,jpg,jpeg,png,webp|max:10240', 'remove_certificate' => 'sometimes|boolean',
        ]);
        $oldFiles = [];
        $row = $files->transaction(function () use ($r, $files, $data, $achievement, &$oldFiles) {
            $row = $achievement ? EmployeeAchievement::lockForUpdate()->findOrFail($achievement->id) : new EmployeeAchievement;
            $wasPublished = (bool) $row->published;
            $attributes = collect($data)->except(['certificate', 'remove_certificate'])->all();
            if (! $achievement) {
                $attributes['created_by'] = $r->user()->id;
            }
            if ($data['published'] && ! $wasPublished) {
                $attributes['published_at'] = now();
            }
            $row->fill($attributes)->save();
            if ($r->hasFile('certificate') || ($data['remove_certificate'] ?? false)) {
                foreach ($row->attachments()->get() as $attachment) {
                    $oldFiles[] = $attachment->path;
                    $attachment->delete();
                }
            }
            if ($r->hasFile('certificate')) {
                $files->save($r->user(), 'showcase', $row->id, [$r->file('certificate')], 'certificate');
            }
            AuditService::record($r->user(), $achievement ? 'showcase.updated' : 'showcase.created', $row, ['published' => $row->published]);
            if ($wasPublished !== $row->published) {
                AuditService::record($r->user(), $row->published ? 'showcase.published' : 'showcase.withdrawn', $row);
            }

            return $row;
        });
        // Delete only after commit: failed saves keep the previous evidence intact.
        if ($oldFiles) {
            try {
                Storage::disk('local')->delete($oldFiles);
            } catch (\Throwable $error) {
                report($error);
            }
        }

        return redirect('/showcase/'.$row->id)->with('success', UiText::translate($row->published ? 'Pencapaian dipublikasikan untuk seluruh pegawai.' : 'Draft pencapaian disimpan; belum terlihat oleh pegawai.'));
    }
}
