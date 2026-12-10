# Portal Operasional Internal UT Palembang

Portal cabang untuk kendaraan/P2H, temuan, aset dan stock taking, tiket IT, Surat Tugas, informasi pelatihan, notifikasi serta dashboard. Halaman depan prepilot membuka lima layanan bagi pemohon dengan email terverifikasi. Pengelolaan dan layanan internal memerlukan login. Target pilot sampai 100 akun. [Panduan layanan tanpa akun](docs/25-public-services.md).

Kode, dokumentasi, konfigurasi, dan aset proyek berada di repository ini. Kebutuhan sumber dan keputusan pengguna menjadi acuan aplikasi. Pengguna mengadopsi panduan Beril untuk pekerjaan antarmuka. [Standar UI/UX Beril](docs/01-product-and-ux.md#standar-uiux-beril).

## Urutan membaca dan indeks

[AGENTS](AGENTS.md) → README → [status](docs/status.md) → [keputusan](docs/decisions.md)/[pertanyaan](docs/open-questions.md) → dokumen modul terkait.

[Produk/UX](docs/01-product-and-ux.md) · [Role/akses](docs/02-roles-and-access.md) · [Workflow](docs/03-business-workflows.md) · [Arsitektur](docs/04-architecture.md) · [Data/API](docs/05-data-and-api.md) · [Delivery/tes](docs/06-delivery-and-tests.md) · [Operasional](docs/07-operations.md) · [Verifikasi aktual](docs/verification-pilot-quality-2026-10-07.md) · [Handoff](docs/implementation-handoff.md) · [Worklog](docs/worklog.md) · [Sumber](docs/sources/README.md).

## Pembaruan DEC-053

Notifikasi visual/laptop, antrean email uji, register surat bersama dan simulasi pos sudah tersedia pada prepilot; kendaraan holder keluar dari pengajuan baru. [Verifikasi/batas](docs/verification-notifications-letters-gate-2026-10-16.md) dan [runbook email/pos](docs/notification-email-gate-runbook.md). Email nyata menunggu App Password; operasional pos menunggu HTTPS/SOP/posisi fisik. Demo lama belum dimigrasi schema ini; jangan memilihnya sebelum penyesuaian yang diotorisasi.

## Ukuran teks

Pengaturan → Personalisasi menyediakan Kecil/Sedang/Besar yang tersimpan per akun. [Hasil pengujian](docs/verification-font-size-2026-10-19.md).

## Penyempurnaan pengalaman portal

Beranda mengutamakan pekerjaan dan pintasan sesuai kewenangan; sidebar memakai kelompok yang dapat dibuka/tutup. Detail menjelaskan langkah berikutnya, navigasi kembali memulihkan konteks daftar, dan dialog bersama melindungi perubahan formulir. [Rencana DEC-056](docs/22-portal-ux-enhancement-plan.md) dan [hasil verifikasi](docs/verification-portal-ux-2026-10-21.md).

## Menjalankan lokal Windows

Pengajuan Surat Tugas terintegrasi di prepilot localhost 8000. Approver dan Cashier masuk memakai akun prepilot `.demo` yang sudah ada. [Panduan uji Surat Tugas](docs/st-local-runbook.md).

Prepilot ADM sekarang memakai database/folder terpisah dari demo lama. Untuk sesi Wi-Fi: `scripts/office-review.ps1 -Start -Environment prepilot`. Alamat peserta dilaporkan skrip (port 8002); localhost tetap port 8000. Akun/password awal hanya pada `.runtime/prepilot-adm/credentials.txt`; seluruh26fixture termasuk akun sistem memakai password bersama lokal sesuai DEC-054 dan tidak dipaksa mengganti saat login. Rerun persiapan tidak mereset transaksi atau feedback. Lihat [runbook prepilot](docs/prepilot-adm-runbook.md), [panduan delapan role](docs/prepilot-adm-simulation-guide.md), dan [matriks skenario](docs/pilot/prepilot-adm-scenarios.csv). Hasil otomatis dan UAT peserta dicatat terpisah.


Runtime portable tersedia dalam .runtime, diabaikan Git. Versi yang diperiksa: PHP 8.4.26, Laravel 13.34.0, React 19/TypeScript/Inertia, PostgreSQL 17.11 pada port 55432.

Dari PowerShell pada root proyek:

~~~powershell
.\scripts\dev.ps1
~~~

Buka [portal lokal](http://127.0.0.1:8000). Skrip menjalankan PostgreSQL, aplikasi, worker dan scheduler dengan jendela tersembunyi. Hentikan runtime proyek dengan:

~~~powershell
.\scripts\dev.ps1 -Stop
~~~

Akun contoh: adh.demo (dashboard/approver), bm.demo (cabang/pengganti approver), ga_officer.demo (kendaraan/GA), secretary.demo (informasi), security.demo (izin kendaraan), it_officer.demo (aset/admin), warehouse.demo (pegawai).

Password terdapat pada .runtime/demo-credentials.txt; tidak dicantumkan di Markdown/Git. Seluruh 23 akun .demo dan data contoh bukan master asli. Akun nyata dibuat admin dan wajib mengganti password awal.

Katalog tersebut memuat seluruh 23 akun/jabatan, nama terkini, status, kewenangan tambahan, tim dan penunjukan approver. Untuk memperbarui dari database lokal aktif tanpa reset akun/password: `.runtime/php/php.exe scripts/export-demo-credentials.php`. Skrip memverifikasi kecocokan password demo secara internal dan menyimpan hasil hanya pada file ignored `.runtime/demo-credentials.txt`.

## Instalasi di mesin lain

Siapkan PHP 8.4 dengan pdo_pgsql, mbstring, fileinfo, openssl, curl, intl, zip dan gd; Composer, Node 24 serta PostgreSQL 17. Buat database aplikasi dan ut_portal_test terpisah.

~~~sh
composer install
npm ci
~~~

Salin .env.example menjadi .env dan isi database/URL, lalu:

~~~sh
php artisan key:generate
php artisan migrate
npm run build
php artisan portal:admin NRP001 "Nama Admin"
~~~

Password admin dimasukkan melalui prompt tersembunyi. Perintah memberikan manage_users; kewenangan bisnis diatur terpisah. Jalankan artisan serve, queue:work dan schedule:work di terminal terpisah. Server PHP bawaan untuk pengembangan.

Buat .env.testing dengan koneksi ut_portal_test dan APP_KEY. Jangan memakai database aplikasi untuk tes. Seed hanya lingkungan lokal kosong dengan APP_ENV=local, PORTAL_DEMO_MODE=true dan DEMO_PASSWORD di environment:

~~~sh
php artisan portal:demo
~~~

## Pemeriksaan

~~~powershell
.\scripts\check.ps1
~~~

Linux menggunakan bash scripts/check.sh. Mencakup PHP style, backend PostgreSQL, concurrency dua proses, TypeScript, tes frontend dan build.

Dengan server demo aktif:

~~~sh
node scripts/browser-runtime.mjs
node scripts/browser-check.mjs
node tests/load/active-users.mjs
node scripts/verify-local-restore.mjs
~~~

Browser dan beban membuat transaksi demo; jalankan berurutan di lingkungan demo terpisah. Restore memakai database/folder fixture terpisah. Browser memakai Chrome sistem Windows; host Linux membutuhkan browser Playwright.

Hasil terbaru UX11: 51 backend/515 assertions, 5 concurrency/25 assertions, 8 frontend, format/typecheck/build lulus. Browser Windows dan container: 28 skenario unik terverifikasi melalui suite/rerun. Chrome pada host sempat gagal mengambil file antarmuka; run terakhir container27 menghasilkan26pass/1gangguan tersebut, role rerun dan tes tambahan lulus. Beban20sesi/240request tanpa error, p95 359ms. Restore container19foto termasuk draft privat dan Windows37foto, counts/digests cocok. Lihat [bukti aktual](docs/verification-ux-quality-2026-10-03.md) untuk rincian serta batas. Usability pegawai dan UAT pilot belum dilakukan.

## Container dan pilot

Image app/web telah dibangun dan dijalankan di Docker Desktop Linux/WSL2. Compose menyediakan Nginx, PHP-FPM, worker, scheduler dan PostgreSQL privat. Stack demo verifikasi terpisah tersedia di [port 8080](http://127.0.0.1:8080); bukan deployment produksi.

[Runbook](docs/07-operations.md) memuat HTTPS, release, monitoring dan recovery. Data asli, validasi P2H Q-014, hosting/domain/TLS/operator, backup off-server dan UAT pegawai tetap gate pilot. Surat berlabel contoh; kebutuhan Sparepart/Service, SSO dan perbaikan khusus menyusul.

## Usulan biaya

[Tabel rekomendasi pengajuan layanan](docs/08-budget-recommendation.md): Codex ditetapkan pengguna; Railway/Supabase/Manychat masih usulan. Harga diperiksa 2 Oktober 2026; belum ada pembelian/deployment.


## UI/UX dan kelanjutan konteks

[Rencana lengkap](docs/09-ui-ux-implementation-plan.md) dan
[prompt lanjut untuk akun Codex baru](docs/continue-ui-ux-prompt.txt).
Rencana mencakup tema/bahasa, modal, logo resmi, beranda per peran, dan
penamaan data contoh. Implementasi lokal selesai dan diverifikasi: 38 backend/398 assertions, 2 concurrency/12 assertions, 8 frontend, serta 13 skenario browser unik melalui suite/rerun. Style, typecheck, build lulus. [Laporan UI terbaru](docs/verification-ui-ux-2026-10-02.md) menjelaskan bukti Windows. [Penguatan container terbaru](docs/verification-container-ui-2026-10-02.md): UI8080 terkini, 13/13 browser satu run lulus, 20 sesi/240 request tanpa error/p95 330ms, restore15 foto lulus.

[Paket persiapan pilot](docs/10-pilot-readiness.md) memuat format master data, 24 skenario UAT dan register masalah; pengujian pegawai belum dijalankan.

[Draf project charter](docs/project-charter-draft.md), [teks siap salin](docs/project-charter-copy.txt), dan [PDF satu halaman](docs/artifacts/project-charter-draft.pdf) disusun dari Usulan Awal. KPI/jadwal/anggaran merupakan usulan, bukan persetujuan.
## Upgrade kualitas UX11 dan handoff

[Rencana lengkap](docs/11-ux-quality-plan.md) · [bukti terbaru](docs/verification-ux-quality-2026-10-03.md) · [validasi pegawai](docs/12-usability-validation.md) · [prompt akun baru](docs/continue-ui-ux-prompt.txt). Implementasi teknis lokal selesai; seluruh12tugas usability serta24UAT pilot masih not_run. Mulai dari status terkini, jangan mengulang rencana09 atau updater fixture.

## Layout adaptif dan showcase
[Rencana13](docs/13-responsive-showcase-plan.md) dan [verifikasi13](docs/verification-responsive-showcase-2026-10-03.md) menambah rencana11. Sidebar laptop dapat disembunyikan, identitas header kanan atas, semantic record cards dan showcase lintas departemen. Akun POV: it_officer.demo=Irawan; adh.demo=Ega; ar_officer.demo=Kukuh (staff). secretary.demo mengelola showcase melalui manage_information. Tiga contoh pelatihan di Home fiktif development; file asli menunggu data. [Prompt akun baru](docs/continue-ui-ux-prompt.txt).

## Pembaruan14 — header HP dan Settings
[Rencana14](docs/14-mobile-simplicity-plan.md) menggantikan header HP dua baris. Hasil terbaru mengikuti [status](docs/status.md) dan [prompt akun baru](docs/continue-ui-ux-prompt.txt). Settings/Personalisasi menggunakan preferensi akun yang sama.

## Header16 — logo dan Personalisasi

[Rencana16](docs/16-header-branding-personalization-plan.md)/DEC-044 memperbarui header14: logo mengikuti sidebar, HP memakai ikon UT bulat dengan identitas lengkap, caption cabang konsisten dan notifikasi/akun berkelompok. Tema/bahasa hanya pada Personalisasi; login tetap mengikuti preferensi tersimpan. [Verifikasi16](docs/verification-header-branding-2026-10-07.md):8backend/100assertions,10frontend/typecheck/build dan18browser unik melalui suite/rerun, matrix32kombinasi lulus. Windows8000 sudah terkini; container8080 masih build15. Batas perangkat fisik/manual/UAT tetap berlaku.


## Kualitas pilot15 — hasil terbaru 2026-10-07

[Rencana15](docs/15-pilot-quality-plan.md) dan [laporan aktual](docs/verification-pilot-quality-2026-10-07.md) memuat PQ-001–007 serta verifikasi otomatis PQ-008 selesai dengan batas. Backend70/817, concurrency5/25, frontend10/Pint/typecheck/build lulus; Windows24skenario unik melalui suite/rerun dan container49melalui47/49+affected5/5. Lab48perruntime dan restore52/34foto termasuk diagnostik lulus. Load container20role329request7uploadp95325ms0unexpectedfailure; Windows05p956299ms tidak memenuhi target1s.

Browser wajib terisolasi: node scripts/browser-runtime.mjs lalu node scripts/browser-check.mjs (8090), atau existing project ut-palembang-browser pada8091. Jangan npx playwright langsung pada demo8000/8080. PostgreSQL backend ut_portal_test terpisah. 12usability/24UAT manusia, physical/manual accessibility, hosted CI dan gate pilot tetap pending. [Prompt terkini](docs/continue-ui-ux-prompt.txt).

## Layout adaptif17

[Rencana17](docs/17-adaptive-layout-plan.md)/DEC-045 memperkuat seluruh layout untuk lebar320–1920, content-width/sidebar, landscape, input/dialog dan safe area. Metadata kartu/deskripsi editorial panjang dapat diperluas pada layar sempit. [Verifikasi17](docs/verification-adaptive-layout-2026-10-07.md):22browserunik melalui suite/rerun; TS/10frontend/build/8backendpreferensi100assertions lulus. Preview8000 melayani build17; batas physical/native/otherbrowser dan pilot tetap.

Kredensial23akun demo Windows8000 diperbarui terarah atas permintaan pengguna pada2026-10-07 (DEC-046); baca katalog lokal ignored untuk nilai terkini. Login terverifikasi dan sesi lama dicabut. Kredensial QA8090/container8080 terpisah dan tidak ikut berubah.

## Register nomor surat keluar
Semua karyawan dapat mengisi form portal dan menerima nomor otomatis; Secretary mengelola seluruh register, ADH membacanya, pengguna lain melihat milik sendiri. Tahun nomor mengikuti tanggal surat. [Rencana DEC-057](docs/23-outgoing-letter-register-plan.md) · [hasil pengujian](docs/verification-outgoing-letter-register-2026-10-22.md).

## Perapian jarak dan dashboard surat

Panel/tombol memakai jarak bersama,tabel surat mengikuti konten dengan batas lebar,dan Dashboard Operasional ADH menampilkan5surat terbaru. [Verifikasi DEC-058](docs/verification-spacing-dashboard-2026-10-22.md).


## Pengajuan Surat Tugas
Layanan publik dan portal mendukung verifikasi pegawai, persetujuan berurutan, formulir A6, serta pencatatan pemrosesan dan kas keluar oleh Cashier. [Panduan ST](docs/26-pengajuan-surat-tugas.md) memuat konfigurasi master, kalender, scheduler dan dependensi rilis.
