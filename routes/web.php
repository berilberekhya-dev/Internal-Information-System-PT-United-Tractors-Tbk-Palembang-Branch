<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AssetController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CaseController;
use App\Http\Controllers\DataReadinessController;
use App\Http\Controllers\DraftController;
use App\Http\Controllers\FeedbackController;
use App\Http\Controllers\GateController;
use App\Http\Controllers\GuestIdentityController;
use App\Http\Controllers\LetterController;
use App\Http\Controllers\NotificationDeliveryController;
use App\Http\Controllers\PortalController;
use App\Http\Controllers\PreferenceController;
use App\Http\Controllers\PublicServicesController;
use App\Http\Controllers\ShowcaseController;
use App\Http\Controllers\TransferProofController;
use App\Http\Controllers\VehicleController;
use App\Http\Controllers\WorkController;
use App\Http\Middleware\GuestSession;
use Illuminate\Session\Middleware\AuthenticateSession;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

require __DIR__.'/st.php';
require __DIR__.'/legacy.php';

Route::patch('/preferences', [PreferenceController::class, 'update'])->middleware('throttle:60,1');
if (app()->environment(['local', 'testing'])) {
    // Component gallery for design QA (plan 14.5); it does not exist in production.
    Route::get('/dev/komponen', fn () => Inertia::render('Dev/Components'));
    // The alternative designs side by side with the current screens (DEC-083), local only.
    Route::get('/alternatif', fn () => Inertia::render('Dev/Alternatif'));
}
Route::get('/', [PublicServicesController::class, 'landing']);
// The public addresses of plan 6.5; each hands over to the existing page, which asks for the email code when needed.
foreach (['tiket-it' => 'it', 'temuan' => 'finding', 'pinjam-kendaraan' => 'vehicle', 'surat-tugas' => 'surat-tugas', 'feedback' => 'feedback'] as $jenis => $kind) {
    Route::redirect('/ajukan/'.$jenis, '/public/services/'.$kind);
}
Route::redirect('/lacak', '/public/requests');
Route::prefix('public')->group(function () {
    Route::controller(GuestIdentityController::class)->group(function () {
        Route::get('/identity', 'page');
        Route::post('/identity/code', 'send')->middleware('throttle:public-code')->block();
        Route::post('/identity/verify', 'verify')->middleware('throttle:public-verify')->block();
        Route::post('/identity/end', 'end')->block();
    });

    Route::middleware([GuestSession::class, 'throttle:150,1,public-session'])->group(function () {
        Route::controller(PublicServicesController::class)->group(function () {
            Route::get('/services/{kind}', 'create');
            Route::post('/services/{kind}', 'store')->middleware('throttle:12,1,public-actions');
            Route::get('/requests', 'index');
            Route::get('/requests/{kind}/{id}', 'show')->whereNumber('id');
            Route::get('/vehicles/{vehicle}/request', 'vehicleForm');
            Route::post('/vehicles/requests', 'storeVehicle')->middleware('throttle:12,1,public-actions');
            Route::get('/vehicles/requests/{vehicleRequest}/refresh', 'refreshForm');
            Route::post('/vehicles/requests/{vehicleRequest}/refresh', 'refreshVehicle');
            Route::post('/vehicles/requests/{vehicleRequest}/cancel', 'cancel');
            Route::post('/vehicles/requests/{vehicleRequest}/proof', 'proof')->middleware('throttle:12,1,public-actions');
            Route::post('/cases/{caseRecord}/verify', 'verifyCase');
            Route::post('/feedback/{feedback}/comments', 'comment')->middleware('throttle:12,1,public-actions');
            Route::get('/attachments/{attachment}', 'attachment');
        });
        Route::controller(DraftController::class)->group(function () {
            Route::post('/drafts', 'store');
            Route::get('/drafts/{draft}', 'show');
            Route::patch('/drafts/{draft}', 'update');
            Route::delete('/drafts/{draft}', 'destroy');
            Route::post('/drafts/{draft}/photos', 'photo');
            Route::delete('/drafts/{draft}/photos/{attachment}', 'deletePhoto');
        });
    });
});
Route::prefix('gate')->middleware('throttle:60,1')->withoutMiddleware(AuthenticateSession::class)->group(function () {
    Route::get('/', [GateController::class, 'page']);
    Route::get('/state', [GateController::class, 'state']);
    Route::post('/pair', [GateController::class, 'pair'])->middleware('throttle:5,1');
    Route::post('/shift', [GateController::class, 'shift']);
    Route::post('/lock', [GateController::class, 'lock']);
    Route::post('/inspect', [GateController::class, 'inspect']);
    Route::post('/crossing', [GateController::class, 'crossing']);
});
Route::get('/health', function () {
    try {
        DB::select('select 1');

        return response()->json(['status' => 'ok']);
    } catch (Throwable $e) {
        return response()->json(['status' => 'unavailable'], 503);
    }
})->withoutMiddleware('web'); // DEC-069 P3.3: a readiness probe needs the database, not a session, cookies or Inertia props.
Route::middleware('guest')->group(function () {
    Route::get('/masuk', [AuthController::class, 'loginPage'])->name('login');
    Route::post('/login', [AuthController::class, 'login']);
});
Route::middleware(['auth', 'portal'])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/pengaturan', fn () => Inertia::render('Settings'));
    Route::get('/bantuan', fn () => Inertia::render('Help'));
    Route::get('/profile', [AuthController::class, 'profile']);
    Route::patch('/profile', [AuthController::class, 'updateProfile']);
    Route::put('/profile/password', [AuthController::class, 'password']);
    Route::get('/layanan', fn () => Inertia::render('Services'));
    Route::get('/feedback', [FeedbackController::class, 'index']);
    Route::get('/feedback/create', [FeedbackController::class, 'create']);
    Route::get('/feedback/export', [FeedbackController::class, 'export']);
    Route::get('/feedback/{feedback}/edit', [FeedbackController::class, 'edit']);
    Route::get('/feedback/{feedback}', [FeedbackController::class, 'show']);
    Route::post('/feedback', [FeedbackController::class, 'store']);
    Route::patch('/feedback/{feedback}', [FeedbackController::class, 'update']);
    Route::post('/feedback/{feedback}/comments', [FeedbackController::class, 'comment']);
    Route::post('/feedback/{feedback}/status', [FeedbackController::class, 'status']);
    Route::post('/feedback/{feedback}/archive', [FeedbackController::class, 'archive']);
    Route::get('/drafts', [DraftController::class, 'index']);
    Route::post('/drafts', [DraftController::class, 'store']);
    Route::get('/drafts/{draft}', [DraftController::class, 'show']);
    Route::patch('/drafts/{draft}', [DraftController::class, 'update']);
    Route::delete('/drafts/{draft}', [DraftController::class, 'destroy']);
    Route::post('/drafts/{draft}/photos', [DraftController::class, 'photo']);
    Route::delete('/drafts/{draft}/photos/{attachment}', [DraftController::class, 'deletePhoto']);
    Route::get('/beranda', [WorkController::class, 'home']);
    Route::get('/beranda/data', [WorkController::class, 'homeData']);
    Route::get('/pekerjaan', [PortalController::class, 'work']);
    Route::get('/pekerjaan/{nomor}', [WorkController::class, 'resolve'])->where('nomor', '[A-Za-z]{2}-[0-9]{4}-[0-9]{4,}');
    Route::get('/departments/{department}', [PortalController::class, 'department']);
    Route::get('/dasbor', [PortalController::class, 'dashboard']);
    Route::get('/vehicles', [VehicleController::class, 'index']);
    Route::get('/vehicles/{vehicle}/inspection', [VehicleController::class, 'inspection']);
    Route::get('/vehicles/{vehicle}/request', [VehicleController::class, 'create']);
    Route::post('/vehicle-requests', [VehicleController::class, 'store']);
    Route::get('/vehicle-requests/{vehicleRequest}', [VehicleController::class, 'show']);
    Route::get('/vehicle-requests/{vehicleRequest}/refresh', [VehicleController::class, 'refreshForm']);
    Route::post('/vehicle-requests/{vehicleRequest}/refresh', [VehicleController::class, 'refresh']);
    Route::post('/vehicle-requests/{vehicleRequest}/approve', [VehicleController::class, 'approve']);
    Route::post('/vehicle-requests/{vehicleRequest}/reject', [VehicleController::class, 'reject']);
    Route::post('/vehicle-requests/{vehicleRequest}/cancel', [VehicleController::class, 'cancel']);
    Route::post('/vehicle-requests/{vehicleRequest}/exit-proof', [GateController::class, 'issue']);
    Route::post('/vehicle-requests/{vehicleRequest}/revoke-permit', [GateController::class, 'revoke']);
    Route::get('/security/vehicles', [VehicleController::class, 'security']);
    Route::get('/cases', [CaseController::class, 'index']);
    Route::get('/cases/create', [CaseController::class, 'create']);
    Route::post('/cases', [CaseController::class, 'store']);
    Route::get('/cases/{caseRecord}', [CaseController::class, 'show']);
    Route::post('/cases/{caseRecord}/assign', [CaseController::class, 'assign']);
    Route::post('/cases/{caseRecord}/reassign', [CaseController::class, 'reassign']);
    Route::post('/cases/{caseRecord}/resolve', [CaseController::class, 'resolve']);
    Route::post('/cases/{caseRecord}/verify', [CaseController::class, 'verify']);
    Route::get('/aset', [AssetController::class, 'index']);
    Route::post('/asset-claims', [AssetController::class, 'claim']);
    Route::post('/asset-claims/{assetClaim}/decide', [AssetController::class, 'decide']);
    Route::get('/aset/stock-opname', [AssetController::class, 'stocktakes']);
    Route::get('/aset/stock-opname/{stocktake}', [AssetController::class, 'stocktakeDetail']);
    Route::post('/stocktakes', [AssetController::class, 'createStocktake']);
    Route::post('/stocktakes/{stocktake}/confirm', [AssetController::class, 'confirm']);
    Route::get('/information', [PortalController::class, 'information']);
    Route::get('/showcase', [ShowcaseController::class, 'index']);
    Route::get('/showcase/create', [ShowcaseController::class, 'create']);
    Route::get('/showcase/{achievement}/edit', [ShowcaseController::class, 'edit']);
    Route::get('/showcase/{achievement}', [ShowcaseController::class, 'show']);
    Route::post('/showcase', [ShowcaseController::class, 'store']);
    Route::patch('/showcase/{achievement}', [ShowcaseController::class, 'update']);
    Route::post('/information', [PortalController::class, 'storeInformation']);
    Route::patch('/information/{information}', [PortalController::class, 'updateInformation']);
    Route::get('/notifications', [PortalController::class, 'notifications']);
    Route::get('/kotak-masuk', [WorkController::class, 'inbox']);
    Route::post('/notifications/read-all', [PortalController::class, 'readAllNotifications']);
    Route::post('/notifications/{notification}/read', [PortalController::class, 'readNotification']);
    Route::post('/broadcasts', [PortalController::class, 'broadcast']);
    Route::get('/attachments/{attachment}', [PortalController::class, 'attachment']);
    Route::get('/surat', [LetterController::class, 'index']);
    Route::get('/surat/baru', [LetterController::class, 'create']);
    Route::post('/letters', [LetterController::class, 'save']);
    Route::get('/surat/{letter}', [LetterController::class, 'show']);
    Route::patch('/letters/{letter}', [LetterController::class, 'save']);
    Route::post('/letters/{letter}/void', [LetterController::class, 'void']);
    Route::get('/bukti-transfer', [TransferProofController::class, 'index']);
    Route::get('/bukti-transfer/baru', [TransferProofController::class, 'create']);
    Route::post('/bukti-transfer', [TransferProofController::class, 'store']);
    Route::get('/bukti-transfer/{proof}', [TransferProofController::class, 'show'])->whereNumber('proof');
    Route::get('/bukti-transfer/{proof}/ubah', [TransferProofController::class, 'edit'])->whereNumber('proof');
    Route::patch('/bukti-transfer/{proof}', [TransferProofController::class, 'update'])->whereNumber('proof');
    Route::get('/kelola/pos', [GateController::class, 'management']);
    Route::post('/admin/gate/devices', [GateController::class, 'createDevice']);
    Route::post('/admin/gate/devices/{device}/revoke', [GateController::class, 'revokeDevice']);
    Route::post('/admin/gate/guards', [GateController::class, 'saveGuard']);
    Route::patch('/admin/gate/guards/{guard}', [GateController::class, 'saveGuard']);
    Route::post('/admin/gate/vehicles/{vehicle}/position', [GateController::class, 'correct']);
    Route::get('/kelola/email', [NotificationDeliveryController::class, 'index']);
    Route::post('/admin/email-deliveries/{delivery}/retry', [NotificationDeliveryController::class, 'retry']);
    Route::get('/kelola/akun', [AdminController::class, 'users']);
    Route::get('/kelola/kesiapan-data', DataReadinessController::class);
    Route::post('/admin/users', [AdminController::class, 'storeUser']);
    Route::get('/admin/users/{user}/dependencies', [AdminController::class, 'dependencies']);
    Route::patch('/admin/users/{user}', [AdminController::class, 'updateUser']);
    Route::post('/admin/teams', [AdminController::class, 'team']);
    Route::get('/kelola/kendaraan', [AdminController::class, 'vehicles']);
    Route::post('/admin/vehicles', [AdminController::class, 'saveVehicle']);
    Route::patch('/admin/vehicles/{vehicle}', [AdminController::class, 'saveVehicle']);
    Route::post('/admin/assets', [AdminController::class, 'saveAsset']);
    Route::patch('/admin/assets/{asset}', [AdminController::class, 'saveAsset']);
});
