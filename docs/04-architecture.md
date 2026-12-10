# Arsitektur
Laravel 13/PHP 8.4, React 19/TypeScript+Inertia, Tailwind, PostgreSQL 17. Modular monolith satu repository/deploy; modul dipisah services/controllers/policies/models/pages.

Browser → HTTPS reverse proxy → Laravel/Inertia → PostgreSQL.
Vite menghasilkan aset versi build. Storage lampiran privat lewat endpoint berizin.
Image aplikasi dipakai web/worker/scheduler. Queue database+transactional outbox dengan dedupe key.
Modul IdentityAccess, Vehicles, Cases, AssetsStocktakes, Information, Notifications, Dashboard, Audit.

## Lingkungan
Lokal Windows memakai PHP/Composer portable .runtime bila perlu; PostgreSQL portable atau Compose.
Linux VM internal/cloud disetujui kemudian. Compose proxy/app/worker/scheduler/DB; DB private, proxy saja expose.
Environment terpisah dan path relatif; produksi tidak bergantung drive D. Pilot LAN/VPN yang disetujui.
Tanpa CDN eksternal, Redis/WebSocket/microservices; perluas berdasarkan profiling/load test.

## Konsistensi
Timestamp UTC/tanggal Asia/Jakarta. Row lock/transaksi untuk izin/claim. Snapshot state version/hari; bukti lama immutable.
Otorisasi server berlaku pada setiap endpoint/lampiran. Notifikasi bukan sumber keputusan; retry setelah gagal tidak duplikat.

## Rujukan
https://laravel.com/framework/docs/releases
https://laravel.com/framework/docs/13.x/starter-kits
https://laravel.com/framework/docs/13.x/queues
https://www.postgresql.org/support/versioning/
https://docs.docker.com/compose/how-tos/production/
Patch aktual dan dependensi dikunci di lockfile; hasil aktual dicatat status.

## Implementasi container yang diverifikasi 2026-10-02

Nginx berada pada jaringan edge+internal; hanya reverse proxy mempunyai port host. App/worker/scheduler/PostgreSQL tetap internal. Web menunggu app healthcheck port PHP-FPM. Kedua konfigurasi Nginx memakai Docker DNS 127.0.0.11 dan fastcgi upstream variabel untuk pembaruan IP setelah restart. Backup menghentikan seluruh penulis transaksi, lalu mengembalikan service/state maintenance awal. Detail dan batas bukti ada pada [operasional](07-operations.md) dan [verifikasi](verification-2026-10-02.md).

## UX quality11 — tambahan lokal
Satu aplikasi tetap. Draft memakai portal_drafts (payload JSON terbatas64KiB, context WIB/version, revision, expires_at, state/result_url). Foto owner_type=draft di storage privat, hanya pemilik dengan izin parent aktif dapat membaca. Final submission me-reparent metadata attachment di transaksi yang sama, byte/path asli tidak berubah. Copy memisahkan path, hash file sama. Payload consent tidak disimpan. Submitted stub mempertahankan hasil untuk retry; expiry hanya membersihkan draft aktif, tidak menyentuh evidence bisnis. Scheduler portal:expire-drafts tiap jam. UI client tidak menyimpan draft/foto sensitif di localStorage/IndexedDB dan tidak menjanjikan pemulihan offline browser closure.

### Build source-only pada host Windows

scripts/prepare-container-context.mjs membuat snapshot source eksplisit dalam .runtime dan override build context. Tidak menyalin .env/private runtime/storage pengguna/vendor/node_modules/cache host. Jalur ini dipakai setelah build context root macet; image final tetap Dockerfile multi-stage, app/worker/scheduler berbagi image. [Runbook](07-operations.md). History guard menambahkan posisi numerik pada entry Inertia supaya Back/Forward dapat dibatalkan tanpa kehilangan form; tidak menyimpan data bisnis di metadata posisi.
## Operasional dan isolasi rencana15

Migrasi000006 menambah heartbeat/indexes; transaksi PostgreSQL memakai UTC eksplisit. Scheduler mencatat heartbeat dan mengantrekan job worker tiap menit. Diagnostik privat memakai batas heartbeat180detik, outbox120detik, disk256MB dan backup berhasil24jam; restore tetap bukti terpisah. Efek pencabutan sesi dijalankan setelah commit mutasi+audit.

Browser/load memakai DB `ut_portal_browser_*`, lampiran dan sesi terpisah dari demo pengguna, port8090 Windows/8091 container. Tes backend tetap `ut_portal_test`. Fixture pagination/session/navigation dibatasi guard database terisolasi; kasus navigasi diselesaikan melalui layanan bisnis agar tes mandiri tidak bergantung urutan suite. Enam master-data CSV tetap template pengumpulan, bukan impor otomatis.
