<?php

namespace App\Http\Controllers;

use App\Models\NotificationDelivery;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class NotificationDeliveryController extends Controller
{
    public function index(Request $r)
    {
        abort_unless($r->user()->role_code === 'SUPERADMIN', 403);

        return Inertia::render('EmailDeliveries', ['records' => NotificationDelivery::with('outbox:id,payload')->latest('id')->paginate(25), 'enabled' => config('notification_channels.email_enabled')]);
    }

    public function retry(Request $r, NotificationDelivery $delivery)
    {
        abort_unless($r->user()->role_code === 'SUPERADMIN', 403);
        $d = $r->validate(['reason' => 'required|string|min:3|max:2000', 'confirmed_not_sent' => 'required|accepted']);
        DB::transaction(function () use ($r, $delivery, $d) {
            $delivery = NotificationDelivery::lockForUpdate()->findOrFail($delivery->id);
            abort_unless(in_array($delivery->status, ['failed', 'unknown'], true), 409);
            AuditService::record($r->user(), 'notification.email_retry', $delivery, $d);
            $delivery->update(['status' => 'queued', 'error' => null]);
        });

        return back()->with('success', 'Email dimasukkan kembali ke antrean setelah pemeriksaan pengirim.');
    }
}
