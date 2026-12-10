<?php

namespace App\Http\Controllers;

use App\Models\StRequest;
use App\Services\St\Directory;
use App\Services\St\Identity;
use App\Services\St\Workflow;
use App\Support\PublicSession;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class StEmployeeController extends Controller
{
    public function entry()
    {
        return Inertia::render('Public/StEntry');
    }

    private function verify(Request $r)
    {
        if (! $r->isMethod('GET')) {
            throw ValidationException::withMessages(['identity' => 'Sesi verifikasi berakhir. Verifikasi kembali identitas Anda sebelum mengirim.']);
        }
        if (! $r->is('public/*')) {
            return Inertia::render('StEnrollment');
        }
        $scope = $r->is('public/st/new') ? 'submit' : 'track';
        if ($r->session()->get('public_challenge.st_scope') !== $scope) {
            $r->session()->forget('public_challenge');
        }
        $destination = $r->getPathInfo();
        if ($scope === 'submit' && ($previous = $r->integer('previous')) > 0) {
            $destination .= '?previous='.$previous;
        }
        $r->session()->put('public_return', $destination);
        $grant = $r->session()->get('st_grant');
        if ($grant && $grant['expires'] <= now()->timestamp) {
            PublicSession::notice($r, 'Sesi pemohon berakhir', 'Verifikasi email berlaku 2 jam. Masukkan email Anda lagi untuk melihat atau mengajukan Surat Tugas; pengajuan yang sudah dikirim tetap tersimpan.');
        } elseif ($grant && $scope === 'submit') {
            PublicSession::notice($r, 'Lengkapi identitas untuk mengajukan', 'Sesi Anda saat ini hanya untuk melacak pengajuan. Untuk membuat Surat Tugas baru, verifikasi lagi dengan nama, NRP dan email yang terdaftar.');
        }

        return redirect('/public/identity');
    }

    public function form(Request $r)
    {
        $person = Identity::person($r, true);
        if (! $person) {
            return $this->verify($r);
        }
        $error = null;
        try {
            $route = Directory::route($person);
        } catch (ValidationException $e) {
            $route = [];
            $error = $e->errors()['route'][0];
            Directory::reportIssue($person);
        }
        $previous = $r->integer('previous') ?: null;
        if ($previous) {
            StRequest::where('person_id', $person->id)->where('email', $person->email)->where('approval', 'rejected')->findOrFail($previous);
        }

        return Inertia::render($r->is('public/*') ? 'Public/StForm' : 'StForm', [
            'identity' => $person->only(['name', 'nrp', 'department', 'email']), 'route' => $route, 'routeToken' => Workflow::fingerprint($route),
            'issue' => $error, 'previous' => $previous, 'categories' => Directory::CATEGORIES]);
    }

    public function store(Request $r, Workflow $workflow)
    {
        $person = Identity::person($r, true);
        if (! $person) {
            return $this->verify($r);
        }
        $money = ['integer', 'min:0', 'max:999999999999'];
        $data = $r->validate([
            'submission_key' => 'required|uuid', 'route_token' => 'required|string|size:64', 'previous_id' => 'nullable|integer',
            'departure' => 'required|date_format:Y-m-d', 'return_date' => 'required|date_format:Y-m-d|after_or_equal:departure',
            'destination' => 'required|string|max:255', 'purpose' => 'required|string|max:5000', 'customer' => 'nullable|string|max:255',
            'sr_number' => 'nullable|string|max:255', 'allocation' => 'nullable|string|max:255', 'advance' => ['required', ...$money],
            'rough' => 'required|boolean', 'expenses' => 'sometimes|array:'.implode(',', Directory::CATEGORIES), 'expenses.*' => ['nullable', ...$money],
        ], ['return_date.after_or_equal' => 'Tanggal kembali harus sama dengan atau setelah tanggal berangkat.', 'advance.integer' => 'Isi uang muka dengan rupiah bulat.'], [
            'departure' => 'tanggal berangkat', 'return_date' => 'tanggal kembali', 'destination' => 'tujuan', 'purpose' => 'keperluan',
            'advance' => 'uang muka', 'rough' => 'pilihan estimasi kasar', 'expenses' => 'estimasi biaya', 'expenses.*' => 'rincian biaya',
        ]);
        if ($r->boolean('rough') && (int) $data['advance'] === 0) {
            throw ValidationException::withMessages(['advance' => 'Estimasi kasar memerlukan uang muka lebih dari Rp0.']);
        }
        $data['expenses'] = array_map(fn ($v) => $v === null ? null : (int) $v, $data['expenses'] ?? []);
        $st = $workflow->submit($person, $data);
        $destination = ($r->is('public/*') ? '/public/st/history/' : '/st/mine/').$st->id;
        if ($r->expectsJson()) {
            $r->session()->flash('success', 'Pengajuan Surat Tugas telah diterima.');

            return response()->json(['destination' => $destination]);
        }

        return redirect($destination)->with('success', 'Pengajuan Surat Tugas telah diterima.');
    }

    public function history(Request $r, StTaskController $tasks)
    {
        $person = Identity::person($r);
        if (! $person) {
            return $this->verify($r);
        }

        return $tasks->listing($r, StRequest::where('person_id', $person->id)->where('email', $person->email), 'mine');
    }

    public function detail(Request $r, int $id, StTaskController $tasks)
    {
        $person = Identity::person($r);
        if (! $person) {
            return $this->verify($r);
        }
        $st = StRequest::where('person_id', $person->id)->where('email', $person->email)->findOrFail($id);

        return $tasks->display($r, $st, 'mine');
    }
}
