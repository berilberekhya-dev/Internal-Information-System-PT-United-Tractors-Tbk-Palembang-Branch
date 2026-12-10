# Operasional dan recovery

## Tiket IT jenis perangkat — 2026-10-08

Migrasi additive `2026_10_08_000007_add_case_device_type` menambah dua kolom nullable pada `case_records`; tidak mengubah baris lama. Sebelum migrasi preview Windows8000, backup terenkripsi lokal `.runtime/ui-ux-backup-1791442579759` diverifikasi roundtrip. Migrasi diterapkan ke database tes, QA browser terisolasi dan database demo aktif tanpa `migrate:fresh`/seed. Build baru dilayani preview8000 dan listener Wi-Fi8002 yang sedang aktif; database tetap loopback. Ini bukan aktivasi produksi atau pemenuhan gate backup off-server/TLS/UAT.

## Lingkungan dan rahasia

Lokal Windows menggunakan scripts/dev.ps1 dan runtime portable .runtime, diabaikan Git. PostgreSQL port 55432; .env.testing menunjuk ut_portal_test, terpisah dari aplikasi. Gunakan scripts/artisan.php dan scripts/pint.php pada host ini.

Produksi: APP_ENV=production, APP_DEBUG=false, PORTAL_DEMO_MODE=false, APP_URL HTTPS, SESSION_SECURE_COOKIE=true, SESSION_ENCRYPT=true, APP_KEY unik, PostgreSQL privat dan database queue/cache. AppServiceProvider menolak demo pada staging/production. Akun dibuat admin; password awal wajib diganti.

Secrets/password/key tidak masuk Git, audit atau Markdown. Sumber asli tidak disajikan lewat web root. APP_KEY tetap antar release, dengan salinan pemulihan di secret store yang disetujui.

## Container

Dockerfile target app: PHP 8.4-FPM+Composer+build Node 24; target web: Nginx/public. Worker dan scheduler memakai image app yang sama. Image sudah dibangun dan dijalankan di Docker Desktop Linux/WSL2; lihat [bukti](verification-2026-10-02.md).

Compose dasar hanya membuka proxy 127.0.0.1:8080. Nginx menggunakan edge+internal; app/worker/scheduler/DB hanya internal dan tidak punya port host. Volume database/storage persisten, lampiran storage/app/private.

~~~sh
docker compose build
docker compose up -d db
docker compose run --rm app php artisan migrate --force
docker compose up -d --wait --wait-timeout 90
~~~

Isi APP_KEY, database dan konfigurasi lingkungan sebelum start. Buat admin dengan portal:admin; demo seed bukan untuk produksi. Perintah di atas untuk project default. Fixture sesi ini memakai --env-file .runtime/container-verification.env -p ut-palembang-verification; jangan tertukar volume/environment.

App healthcheck menunggu port PHP-FPM; web depends_on service_healthy. Kedua konfigurasi Nginx memakai resolver 127.0.0.11 dan upstream variabel dengan cache 5 detik agar IP app setelah restart diperbarui. Stop grace period 90 detik memberi kesempatan pekerjaan selesai.

## Server, CI dan release

Hosting/domain/operator belum disepakati. Salin .env.example ke .env.production; isi PORTAL_ENV_FILE=.env.production, image app/web versi tetap, TLS_CERT_FILE dan TLS_KEY_FILE path sertifikat server.

~~~sh
docker compose --env-file .env.production -f compose.yaml -f compose.production.yaml config -q
bash scripts/deploy.sh
~~~

Compose>=2.24.4 diperlukan untuk !override. Pastikan TLS/firewall/domain/operator sebelum deployment. Kedua sintaks Nginx telah diuji; sertifikat sementara syntax test bukan sertifikat produksi. Database tetap privat; .runtime/.env/vendor/node_modules lokal/sumber DOCX tidak masuk image.

.github/workflows/check.yml memakai PHP 8.4/PostgreSQL 17/Node 24, lockfiles, style/backend/concurrency/typecheck/frontend/build/image. Hosted runner belum dijalankan karena repository organisasi belum tersedia. Command lokal: scripts/check.ps1 atau bash scripts/check.sh.

Release: backup sebelum migrasi, maintenance dan stop worker, migrate --force, restart services/queue, health lalu smoke. scripts/deploy.sh tersedia; deployment lengkap pada Linux VM tujuan belum diuji. Jika migrasi gagal, pertahankan maintenance dan nilai kompatibilitas schema. Rollback image lama hanya jika schema kompatibel; restore dapat kehilangan transaksi baru sehingga bukan rollback otomatis.

Smoke: health/login/password awal/403, P2H-foto-approval-Security, finding/ticket-verifikasi, foto privat, dashboard dan notifikasi.

## Monitoring

Log harian JSON sudah diverifikasi dengan request_id; audit bisnis terpisah. Pantau /health (app+DB), /up, error log, failed jobs, outbox tertunda, disk/storage/DB, latensi, waktu dan hasil backup terakhir.

~~~sh
php artisan queue:failed
php artisan portal:publish-notifications
~~~

Retry sesudah penyebab diperbaiki; dedupe key outbox/notification mencegah pemberitahuan ganda. Alert eksternal, target latency dan penanggung jawab monitoring masih gate operator. Beban 20 sesi pada Linux container lokal telah diuji; lakukan profiling/query dan pengukuran pada server tujuan sebelum menjanjikan SLA.

## Backup konsisten

Target awal: harian, retensi 30 hari, RPO 24 jam/RTO 8 jam. Lokasi off-server, identitas enkripsi/operator dan penjadwalan belum diaktifkan.

Host membutuhkan Docker Compose, Bash, age, tar dan sha256sum. Set BACKUP_DIR ke lokasi terpisah dan AGE_RECIPIENT public key. Simpan private identity terpisah dari server/arsip, dengan akses operator terbatas. Script memakai .env.production+compose.production.yaml secara default. PORTAL_COMPOSE_ENV/PORTAL_COMPOSE_OVERRIDE dapat memilih lingkungan; override kosong hanya untuk fixture lokal yang sesuai.

~~~sh
bash scripts/backup.sh
~~~

Urutan: simpan state maintenance/services awal, maintenance, hentikan app/worker/scheduler secara graceful, dump PostgreSQL dan private files, checksum satu set, enkripsi age, retensi arsip. Tar memakai entrypoint langsung sehingga output startup tidak masuk arsip. Cleanup terbatas pada temp yang tervalidasi.

Sesudahnya hanya service yang awalnya berjalan yang dinyalakan, menunggu readiness maksimal 60 detik. Maintenance yang sudah aktif dipertahankan; jika script mengaktifkannya, dipulihkan. Jangan mengabaikan exit status/log. Salin arsip ke lokasi off-server yang disetujui dan monitor timestamp/checksum/kegagalan.

## Restore terpisah

Set BACKUP_FILE, AGE_IDENTITY, RESTORE_DATABASE berawalan ut_portal_restore, RESTORE_FILES_DIR kosong dan RESTORE_CONFIRM=restore-terpisah.

~~~sh
bash scripts/restore.sh
~~~

Dekripsi/checksum lalu restore ke database baru dan folder kosong. Target database aplikasi ditolak; cleanup temp terbatas. Jangan menimpa volume/database aktif. Verifikasi row count, metadata/hash foto, APP_KEY/login, histori/otorisasi dan retry notif sebelum cutover. Operator menetapkan cutover dan konsekuensi transaksi setelah backup.

## Bukti dan batas recovery

scripts/verify-container-backup.ps1 berhasil menguji backup age 1.3.2, checksum, restore DB/folder terpisah, jumlah data dan 9 hash foto, service restart serta health. Pengujian guard membuktikan maintenance awal tetap aktif dan target database aplikasi ditolak. Semua memakai data demo; key fixture bukan key produksi.

scripts/verify-local-restore.mjs juga lulus AES-256-GCM fixture Windows dengan 15 hash foto. Detail jumlah/durasi/lokasi bukti ada pada [laporan](verification-2026-10-02.md). Perbedaan snapshot bukan kehilangan data karena database/lingkungan berbeda.

Off-server, retensi waktu nyata, jadwal harian, Linux VM tujuan, restore bencana dan target RPO/RTO masih perlu dibuktikan. Tidak ada backup produksi atau deployment eksternal yang diaktifkan.

## Gate pilot

Data asli pegawai/kendaraan/holder/approver/tim/aset/training; validasi P2H/SOP Q-014; hosting/jaringan/domain/HTTPS; operator; backup off-server dan restore staging; UAT pegawai per peran; pengukuran kapasitas server tujuan.

## Pembaruan UI lokal — 2026-10-02
Migrasi 2026_10_02_000003_add_ui_preferences telah diterapkan pada database Windows lokal, tanpa reset. Build terkini memuat tema/bahasa/logo/beranda baru; Docker 8080 belum dibangun ulang untuk perubahan ini. Deploy berikut memerlukan migrasi dan build image versi baru sesuai runbook, bukan menyalin runtime lokal.
Updater fixture hanya APP_ENV=local dan PORTAL_DEMO_MODE=true. Periksa dry run portal:refresh-fixtures dahulu. scripts/backup-ui-fixtures.mjs membuat backup pg_dump AES-256-GCM; opsi --apply --backup=folder memverifikasi manifest/key/checksum/database sebelum mengubah fixture asli yang masih cocok.
Sudah dijalankan lokal: backup .runtime/ui-ux-backup-1790923855727, 84 perubahan, dry run berikut 0. Jangan mengulangi seed/updater saat handoff. Histori approval/consent/revisi/audit/event/claims tidak ditulis ulang.
Backup ini format database.enc = IV 12 byte + authentication tag 16 byte + ciphertext, key 32 byte pada key.bin. Key lokal diabaikan Git; bukan desain key produksi/off-server. Dekripsi hanya pada operasi recovery terotorisasi dan restore ke database terpisah; lampiran tetap memakai backup database+files pada runbook utama.
Preferences cookie/account tidak berisi data bisnis; policy bisnis tetap. Rincian bukti/batas pada [laporan UI](verification-ui-ux-2026-10-02.md).

## Container UI terbaru — sesi lanjutan 2026-10-02
Catatan container baseline sebelumnya digantikan [laporan terbaru](verification-container-ui-2026-10-02.md): image UI dibangun, migrasi prefs dan84 fixture setelahbackup applied, histori cocok, dryrun0, semua service pulih. Browser13/13, beban20sesi dan age restore15foto/prefs/histori lulus. Tidak deploy eksternal/off-server.
[Panduan pilot](10-pilot-readiness.md) menyiapkan pengumpulan master/UAT serta gate operator/IT. CSV adalah lembar pengumpulan, bukan perintah import. Kunci backup pengujian lokal tidak menjadi kunci produksi.

## Draft quality11
Migrasi additive 2026_10_02_000004_create_portal_drafts; backup sebelum migrate, tidak fresh/seed ulang. Jalankan portal:expire-drafts lewat scheduler tiap jam; submitted evidence terpisah dari temporary cleanup. Monitor disk privat dan failed jobs; photo validation10MB/file8/draft serta10aktif/user. Payload consent dibuang, contextinspection direvalidasi saat resume/submit. Backup/restore mencakup portal_drafts dan owner_type=draft files; jangan memisahkan dump dari file metadata. Pending upload tidak dianggap tersimpan hanya karena byte mencapai100%; UI menunggu respons server. Runtime/key tetap privat .runtime, bukan off-server. Human usability/pilot gates tetap membutuhkan operator/pegawai nyata.

## Verifikasi UX11 terbaru — 2026-10-03

Windows dan container telah migrate000004 setelah encrypted backup, tanpa reset/reseed. Restore script kini memeriksa counts portal_drafts/draft photos serta digest draft/history/preferences, di samping SHA256 original evidence. Container restore19foto termasuk1draft aktif,15detik; Windows37foto termasuk3draft,1843ms. Semua cocok di DB/folder terpisah; bukan pembuktian off-server/RPO/RTO produksi. [Bukti](verification-ux-quality-2026-10-03.md).

Jika transfer context Docker root macet pada host ini, jalur source-only terverifikasi:

~~~powershell
node scripts/prepare-container-context.mjs
docker compose --env-file .runtime/container-verification.env -p ut-palembang-verification -f compose.yaml -f .runtime/compose.ux-build.yaml build app web
~~~

Helper membuat snapshot baru, mengecualikan secrets/runtime/upload/cache host. Aktivasi lokal memakai compose.yaml biasa dan image tag yang sama; lakukan backup sebelum migrasi, maintenance saat update, preserve volumes, up semua app/web/worker/scheduler, migrate --force bila ada migrasi baru, artisan up dan health/browser smoke. Perintah ini untuk fixture lokal8080, bukan deployment eksternal. Di server gunakan runbook image versi tetap serta konfigurasi/TLS yang disetujui.

## Operasional showcase13
Migration000005 additive, tidak reset/reseed. Backup database sebelum migration/name update, storage volume dipertahankan. verify-local-restore.mjs dan verify-container-backup.ps1 membandingkan showcase count/digest/showcase_files dan hash seluruh lampiran, selain drafts/histori/preferences. Penarikan publikasi tidak menghapus bukti. Tidak masuk cleanup7hari operational drafts.
portal:rename-ux-accounts memerlukan local+demo serta project-local encrypted backup manifest/hash, mengubah hanya tiga nama fixture. Telah dijalankan; jangan ulangi updater84/seed lama. portal:showcase-examples menambah tiga contoh fiktif tanpa file sertifikat, idempotent, development only. Windows8000/PG55432 dan container8080 tetap terpisah; bukan deployment produksi.

### Restore showcase13 terverifikasi
Windows restore_verification1791013884371:6showcase/3files/47total files2511ms. Container age backup_verification1791014064030:4showcase/1file/29total16s. Counts/showcase/drafts/business/history/preferences digest dan semuaSHA256 cocok, restore ke DB/folder terpisah, container health pulih. [Bukti13](verification-responsive-showcase-2026-10-03.md). Key/archive tetap ignored runtime untuk fixture lokal; off-server/RPO/RTO produksi belum dibuktikan.

## Final UI14 — 2026-10-04

UI14 tanpa migrasi/storage change. Container app/web/worker/scheduler di-update lokal dengan image build source-only dan up --no-build --wait, database/storage volumes dipertahankan. Restore Windows terbaru51file/6showcase/3lampiran/32draft/4foto draft,1324ms, counts/digests/hash cocok sebelum cleanup4 confirmed test drafts. Cleanup manual telah selesai; jangan diulang. Restore container13 tetap bukti snapshot historis, bukan klaim restore UI14 baru. [Laporan14](verification-mobile-simplicity-2026-10-04.md). Secrets/rawbrowser/backup/key tetap ignored. Server tujuan/off-server/RPO/RTO dan human UAT pending.


## Runbook PQ15 dan hasil lokal — 2026-10-07

Migrasi000006 sudah diterapkan05 pada Windows/container; sesi07 hanya memverifikasi Ran, tanpa migrasi/reset/reseed demo. Folder aktif D:\cryo_unitedtractors\untr-web-project; gunakan PHP absolut melalui scripts/artisan.php. Bila folder dipindah, periksa ignored php.ini extension_dir/curl.cainfo/openssl.cafile dan metadata browser sebelum menjalankan runtime.

portal:heartbeat terjadwal tiap menit mencatat scheduler dan mengantrekan RecordWorkerHeartbeat. Jalankan portal:diagnose --json untuk database/private storage/disk>=256MB/heartbeat<=180s/failedjobs0/outbox<=120s/backup<=24h; exit0 sehat/1 degraded. Backup-status dibentuk setelah arsip terenkripsi selesai; verified_at restore dicatat sesudah pembuktian terpisah. Fresh backup lokal bukan bukti off-server.

Browser: node scripts/browser-runtime.mjs untuk DB/storage terisolasi8090; node scripts/browser-check.mjs untuk suite. Container existing memakai ut-palembang-browser/.runtime/browser-container.env/.runtime/compose.browser.yaml pada8091, preserve volumes. Jangan menggunakan demo8000/8080 untuk browser/load. scripts/browser-fixtures.php menyiapkan account QA notification dan kasus navigasi hanya setelah guard DB browser; bukan updater akun demo aktif. Fixture notifications hanya akun pq_browser yang disetel ulang, bukan notifikasi pengguna.

Docker socket Windows yang tidak dapat diakses dipulihkan dengan menghentikan Docker gagal, quarantine direktori runtime run dan docker-secrets-engine secara reversibel, lalu startup ulang. Direktori stale tetap disimpan; tidak factory reset, menghapus VHD/volume, mengubah ACL, mengunggah diagnostik atau menginstal versi baru. Jika kejadian berulang, inspeksi log dan exact path sebelum tindakan; jangan menjadikan quarantine rekursif otomatis. [Laporan upstream](https://github.com/docker/desktop-feedback/issues/554).

Restore final Windows52foto2184ms/container34foto20s memeriksa counts/digests/hash, migrasi000006/heartbeat names/count dan hash metadata backup. Arsip/key tetap ignored runtime, bukan key/off-server produksi. Image final app sha256:e1cffe6d4f439e82e464b62a702cfaef4fed07b1f4c1944eb98a4ba49a4a3b5e; web sha256:2a2443106ab255d08d052814fae9a93284fa0621ab87109f3c32ad7783f68488. Aktivasi kedua project memakai up --no-build --wait dengan volume tetap. Akun/histori aktif cocok dengan snapshot sesudah aktivasi. [Bukti lengkap](verification-pilot-quality-2026-10-07.md).

Load container329request/7upload20rolep95325ms0unexpectedfailure lulus target lab1s; Windows built-in hasil05p956299ms tidak lulus. Server tujuan harus diukur sendiri; tidak menjanjikan SLA dari hasil lokal. Hosted CI, operator/TLS/off-server/recovery staging/UAT tetap gate.

## Feedback HP DEC-048 — 2026-10-08

Build setelah [verifikasi](verification-phone-feedback-2026-10-08.md) aktif pada Windows8000 dan listener LAN8002 yang sebelumnya diotorisasi. HTML/login/health/appJS/keduaCSS200; PostgreSQL55432 tetap127.0.0.1. Modul browser lama perlu reload sebelum menguji hasil. Tidak ada migrasi, reset/reseed, perubahan kredensial, firewall atau Docker8080. Listener QA tambahan Wi-Fi ditolak peninjauan otomatis dan tidak dijalankan; pengujian HTTP tidak aman memakai hostname Chromium yang dipetakan ke loopback QA8090. Pengguna sebelumnya berhasil login/membuat tiket dari iPhone; uji fisik sesudah build ini masih menunggu feedback. Penutupan LAN tetap mengikuti office-review.ps1 -Stop.


### Localhost untuk Chrome — 2026-10-10

Runtime sebelumnya berhenti; dev.ps1 menyalakan kembali preview8000, PostgreSQL55432loopback dan job lokal. Health/login200. Tidak ada pembukaan LAN/QA listener baru, firewall atau perubahan data; konektor Chrome tidak tersedia sehingga pengguna diminta mencoba ulang URL localhost.


## Runtime DEC-053 — 2026-10-16

Prepilot saja telah dimigrasi additive setelah backup terenkripsi; 9 official di luar portal dan Secretary diberi manage_letters dengan audit/pencabutan sesi. Tidak reset akun/password/data. Demo lama tidak dimigrasi; runtime menolak pemilihan demo yang belum kompatibel sebelum menghentikan prepilot. QA8090 dan PostgreSQL55432 tetap loopback. Listener8002 saat ini pada Ethernet192.168.100.186; bila alamat berubah gunakan office-review.ps1 -Start -Environment prepilot -WifiAddress ALAMAT_LAN_AKTUAL. Tidak mengubah firewall atau ExecutionPolicy.

Backup pascamigrasi dipulihkan ke database/folder terpisah,31jumlah tabel dan15hash file cocok. Data baru pos/register masih kosong pada prepilot sehingga ini bukan bukti restore transaksi pos berisi. [Laporan](verification-notifications-letters-gate-2026-10-16.md) dan [runbook email/pos](notification-email-gate-runbook.md). Email nonaktif; aktivasi menunggu App Password. Pos operasional menunggu TLS/petugas/perangkat/posisi/SOP.


## Font DEC-055 — 2026-10-19

Prepilot dimigrasi additive000011 setelah backuprestore terpisah lulus. Portal8000/Wi-Fi192.168.100.136:8002 memakai build final font; PG/QAloopback. IP dapat berubah dan harus mengikuti hasil office-review. Demo lama tidak dimigrasi; akun/password/DEC-054 tetap. [Laporan](verification-font-size-2026-10-19.md).


## Preview UX DEC-056 — 2026-10-21

Build terverifikasi aktif pada localhost8000/Wi-Fi192.168.100.50:8002 setelah office-review -Start -Environment prepilot. Login/logout ADH diuji hanya localhost; LAN health/login/aset melalui GET publik terpisah tanpa kredensial. PG55432/QA8090 tetap loopback. Tidak ada migrasi/seed/reset/password atau benchmark. [Verifikasi](verification-portal-ux-2026-10-21.md) IP tetap harus mengikuti output office-review jika jaringan berubah. Retry manual mempertahankan query dan memuat graph modul baru dari manifest; tidak ada auto-reload.

## Aktivasi register keluar — DEC-057, 2026-10-22
Backuprestore terenkripsi terpisah lulus sebelum migrasi000012 pada prepilot.10tabel terlindungi cocok fingerprint; tanpa seed/reset/password. Preview8000/Wi-Fi192.168.100.50:8002 sehat, QA8090/PG55432 loopback. Smoke terautentikasi hanyalocalhost; GET LAN tanpa kredensial. [Laporan](verification-outgoing-letter-register-2026-10-22.md). Demo lama tidak dimigrasi; nomor resmi awal harus ditetapkan sebelum penggunaan riil. Jangan mengulang inisialisasi counter atau menurunkan counter untuk mengisi celah nomor.

## Rename Secretary — DEC-058

Nama secretary.demo prepilot telah diperbarui terarah menjadi Amanda Regita Fatris setelah backuprestore terpisah; jangan ulang updater atau seed. Password/ID/hak/akunlain dan13tabeltransaksi tetap,katalog ignored diperbarui. [Bukti](verification-spacing-dashboard-2026-10-22.md). Tidak ada migrasi lingkup ini.
