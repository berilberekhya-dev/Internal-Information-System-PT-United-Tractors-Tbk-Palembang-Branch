# Delivery dan acceptance
| Tahap | Kebutuhan | Hasil/status lokal |
|---|---|---|
|0|DOC|MD/sumber/hash/gambar/konteks tersedia; dokumentasi sesuai hasil akhir|
|1|AUTH/PROF/UX/NOTIF|Login/role/profil/akun/tim/beranda/notifikasi tersedia dan tes utama lulus|
|2|VEH/FIND/DASH/INFO|Alur utama dan regresi invalidasi Security lulus backend/browser|
|3|ASSET/STOCK/IT|Master/alokasi/periode/tiket dan verifikasi tersedia; tes PostgreSQL lulus|
|4|OPS/TEST|Image/Compose Linux, beban 20 sesi dan backup/restore age lokal lulus; hosted CI/staging/UAT belum|
|Lanjutan|LETTER|Prototipe contoh, belum aturan resmi; Sparepart/Service/SSO/perbaikan khusus menunggu|

## Backlog dan traceability

ID pada tabel ini adalah ID backlog yang sudah dipakai sejak awal. Saat mengutip, gunakan ruang nama backlog (contoh backlog:VEH-001), karena ID kebutuhan dalam workflow mempunyai ruang nama sendiri (kebutuhan:VEH-001). Jangan mengganti nomor atau menyamakan arti kedua ruang nama. Hubungan eksplisit ada pada tabel di bawah.

| ID tetap | Kriteria | Bukti utama | Sisa |
|---|---|---|---|
|DOC-001|Sumber bit-identik, urutan teks/gambar|DOCX SHA256 + sources|Validasi stakeholder matriks Q-014|
|DOC-002|Keputusan pengguna/asumsi/usulan dipisah|decisions/clarifications/open-questions|Pembaruan konteks wajib tiap sesi|
|DOC-003|Agent dapat melanjutkan dari MD|AGENTS/README/status/worklog|Paket final dan arsip pemulihan tersedia; uji baca agent berikutnya|
|AUTH-001|23 role login, API/URL dibatasi|PortalTest all_23_roles/staff_cannot_enter + browser enam role|UAT pegawai|
|AUTH-002|Nonaktif/ganti password/admin sendiri|PortalTest inactive_account/admin_cannot_remove|Akun/data nyata|
|PROF-001|Identitas dan perubahan hanya yang diizinkan|Profil + server validate|UAT|
|UX-001|HP/desktop/keyboard/empty/error/modal|Browser/visual QA|Audit seluruh halaman/pembaca layar dan UAT; sampel kontras/keyboard lulus|
|NOTIF-001|Unread/cancel/retry/dedupe|outbox_retry/queued_failure + browser modal|Worker/scheduler container tersedia; alert/operator belum|
|VEH-001|Historis: holder cek/foto/consent dan auto|Digantikan kebutuhan:VEH-003 revisi DEC-053; histori tetap|Pengajuan holder baru ditolak, bukan diaktifkan kembali|
|VEH-002|P2H sah pertama, Quick 3 berikut|pending_rejected/approval_unlocks_three_item|Matriks sumber Q-014|
|VEH-003|Midnight/immutable/borrower tidak reset|midnight_requires_fresh/approved_record|UAT|
|VEH-004|Approval bersamaan/idempotent|ApprovalConcurrencyTest dua proses|Concurrency lulus; volume/server tujuan perlu pengukuran|
|VEH-005|Security terkini/koneksi gagal/master invalid|frontend security + browser Security|Regresi backend/frontend/browser lulus; UAT Security|
|FIND-001|Resolve tetap open, hanya pelapor close|case_resolution_stays_open + browser|UAT|
|FIND-002|Reject/reassign berjejak/tim aktif|rejected_resolution_keeps_history|UAT|
|ASSET-001|SN/nomor cocok, konflik IT|asset_conflict/unknown_asset|Master nyata|
|ASSET-002|Mitra tanpa akun, PIC UT|partner_asset|Identitas mitra nyata|
|STOCK-001|Periode/target/snapshot unik|stocktake_uses_targets|Jadwal pendataan asli|
|IT-001|Tim IT/PIC/verifikasi pelapor|it_ticket_uses_it_team|UAT|
|INFO-001|Input manual/privasi draft|unpublished_information|Data pelatihan Palembang|
|DASH-001|Angka berasal dari transaksi|dashboard_totals_match|Profiling filter/volume|
|OPS-001|Container/CI/portabilitas|Compose parse/Bash syntax/lock/build|Image/Compose Linux dan sintaks TLS lulus; VM/domain/TLS asli belum|
|OPS-002|Backup DB/foto enkripsi+restore|Restore Windows 15 hash dan age container 9 hash|age lokal lulus; off-server/RPO-RTO produksi belum|
|OPS-003|Health/log/audit/queue|Health/log JSON/audit/outbox; restore/restart health lulus|Alert/operator|
|TEST-001|Domain/security/klik/race|29 backend/294 assertions+2 concurrency/12 assertions+4 frontend+7 browser per host|Pemeriksaan akhir lulus; UAT pegawai belum|
|TEST-002|20 pengguna aktif|Linux lokal 20 sesi/240 request/0 error/p95 = 342 ms; Windows p95 = 6131 ms|Server tujuan/staging dan SLA belum ditetapkan|
|LETTER-001|Historis: prototipe contoh terpisah|Digantikan kebutuhan:LETTER-002/DEC-053 PostgreSQL|Sinkronisasi/nomor otomatis belum|

Tes backend memakai PostgreSQL nyata database ut_portal_test, bukan SQLite. Concurrency memakai dua proses/connection, bukan pemanggilan berurutan.
Jalankan browser dan load secara berurutan di lingkungan demo terpisah. Laporkan sesi/request/error/latency/host; jangan menyamakan 20 sesi pada server bawaan Windows dengan kapasitas produksi.
Acceptance: API sama dengan UI, file privat, waktu WIB, transaksi/audit tidak duplikat, borrower/riwayat tidak dihapus, penutupan oleh pelapor, denominator aset jelas.
Definition of done: implementasi+migrasi+policy+UI, tes relevan lulus, build, dokumentasi hasil aktual. Scaffold atau script yang belum dijalankan bukan fitur operasional selesai.

## Bukti terakhir

Lihat [laporan verifikasi 2026-10-02](verification-2026-10-02.md) untuk snapshot, lingkungan dan batas pengujian. Tahap 4 belum selesai produksi: data asli, UAT, off-server, RPO/RTO dan server tujuan tetap gate.

## Hubungan kebutuhan dan backlog

| ID backlog tetap | ID kebutuhan pada workflow/akses | Bukti penerimaan |
|---|---|---|
|AUTH-001|AUTH-001..003|23 jabatan login, policy server dan browser lintas peran|
|AUTH-002|AUTH-001..002|Akun nonaktif, perubahan password dan perlindungan admin sendiri|
|VEH-001|VEH-001,003,004,011|Master43demo,holder,fitness/foto/consent dan hasil bermasalah|
|VEH-002|VEH-002,009|P2H sah harian dan Quick berikutnya|
|VEH-003|VEH-004,006,009,012,013|Midnight,bukti immutable,tanpa return/booking|
|VEH-004|VEH-005,010,012|Row lock,approval/idempotency,penanggung jawab|
|VEH-005|VEH-007,008|Security kondisi/izin/borrower dan network failure|
|FIND-001|FIND-001,003..006|Foto/tim/resolve/verifikasi pelapor|
|FIND-002|FIND-002,005,006|Reassign,reject,otorisasi dan riwayat|
|ASSET-001|ASSET-001..004|Identitas perangkat,matching,conflict/transfer IT|
|ASSET-002|ASSET-001,005|Mitra/PIC UT|
|STOCK-001|STOCK-001..002|Periode/target/progres/konfirmasi unik|
|IT-001|IT-001..002,FIND-002..006|TiketIT,tim/PIC dan verifikasi pelapor|
|INFO-001|INFO-001|Manual/publish/draft|
|DASH-001|DASH-001|Agregat transaksi|
|LETTER-001|LETTER-001|Prototipe contoh|

DOC/PROF/UX/NOTIF/OPS/TEST tetap pada tabel backlog utama dengan spesifikasi di dokumen konteks,produk/UX,data/API dan operasional. Tes rinci berada di tests/ dan hasil aktual pada laporan verifikasi.

## Penerimaan UI tambahan — 2026-10-02
Baseline TEST-001 di tabel lama adalah snapshot historis. Hasil terbaru: 38 backend/398 assertions, 2 concurrency/12 assertions, 8 frontend, 13 skenario browser unik melalui suite/rerun; style/typecheck/build lulus.
| Backlog baru | Kebutuhan | Bukti | Sisa |
|---|---|---|---|
|UI-001|UX-007..008|UiPreferencesTest, i18n frontend, preferensi browser|UAT pegawai|
|UI-002|UX-009, NOTIF-001..002|Dialog desktop/HP/panjang/keyboard dan alur konfirmasi|Audit pembaca layar menyeluruh|
|UI-003|UX-011|Logo resmi lokal, hash/sources.json, pergantian tema|Tidak ada redraw/generation|
|UI-004|UX-010|Beranda staff/IT/head/BM, URL/scope server, regresi approver/Security|UAT per jabatan|
|UI-005|UX-012|Backup, 84 updater, dry run 0, histori hash sama, data kustom/idempotency tes|Master asli sebelum pilot|
|UI-006|DOC-003|Rencana/prompt/status/laporan diperbarui; charter sumber terpisah|Diperbarui sesi berikutnya|
Detail kegagalan awal dan batas bukti pada [laporan UI](verification-ui-ux-2026-10-02.md).

## Penguatan setelah UI — 2026-10-02
Backlog OPS-001/002 dan TEST-001/002: image container UI terbaru, browser13/13 satu run, beban20sesi/240request tanpaerror/p95 330ms, restore15foto dan prefs/histori cocok. [Bukti](verification-container-ui-2026-10-02.md); server tujuan/off-server/RPO-RTO tetap belum terbukti.
PILOT-001 (baru): [panduan kesiapan](10-pilot-readiness.md), enam template master kosong dan24 skenario UAT tersedia; status semua not_run. Selesai untuk persiapan dokumen, bukan pelaksanaan UAT atau approval pilot. Terhubung DOC-003, AUTH/VEH/FIND/ASSET/STOCK/IT/UX/OPS/TEST; checklist mencantumkan ID backlog tiap kasus.

## Backlog kualitas UX11 (keputusan pengguna DEC-038)

| ID | Pekerjaan | Verifikasi yang diwajibkan |
|---|---|---|
| UXQ-001 | Binary theme, serial preference, bilingual/shared interactions | Rapid clicks/reload, input preservation, light/dark × ID/EN |
| UXQ-002 | Task-priority Home/Services/mobile navigation/department visibility | Role fixtures, max3 expansion, URLs/scopes |
| UXQ-003 | Direct notifications, centred decisions/photo viewer | Successful target then read, read failure, keyboard/focus |
| UXQ-004 | Full-page forms/list/mobile records/errors/photo progress | Inline linked errors, recovery, original hash |
| UXD-001..006 | Server draft persistence/privacy/revision/context/consumption | Ownership, expiry/limit, tab conflict/copy, offline/closure, WIB/version, duplicate final retry |
| UXQ-005 | Windows/container regression and handoff | Backend/concurrency/frontend/browser/build, docs links, restore |
| UXQ-006 | Representative human usability | Staff/IT/approver/Security/head/BM task time/hesitation/errors/recovery; pending nyata |

Dependensi: UXQ001→002/003→004+UXD→005. UXQ006 membutuhkan pegawai nyata. Tes fixture bukan klaim pengalaman terbaik/validasi pegawai. Hasil aktual ada pada status dan laporan verifikasi11.

### Hasil UX11 — 2026-10-03

UXQ-001..005 serta UXD-001..006 selesai implementasi dan verifikasi teknis lokal: backend51/515, concurrency5/25, frontend8, browser28unik per lingkungan melalui suite/rerun, dengan gangguan Chrome host dan rerun tercatat, build/style/typecheck, load20sesi dan restore private drafts/foto. [Bukti](verification-ux-quality-2026-10-03.md). UXQ-006 pending: [12tugas usability](pilot/usability-sessions.csv) semuanya not_run;24UAT pilot tidak diubah. Screen reader manual/zoom nyata/perangkat fisik/server tujuan belum divalidasi.

## Backlog13 — 2026-10-03
RESP-001 shell/sidebar; RESP-002 header; RESP-003 semantic cards; RESP-004 daftar/forms; SHOW-001 Home; SHOW-002 data; SHOW-003 publication/capability; SHOW-004 catalogue/private files; FIX-013 akun; VERIFY-013 matrix/build/browser/restore. [Rencana](13-responsive-showcase-plan.md).
ShowcaseTest menguji direct URL/file draft/head/subject, publish/withdraw/audit, filters/pagination/limit, dates/type/size, replacement/removal, PDF dan rollback evidence. Frontend menguji stage vs event translation. responsive-showcase.spec.ts mencakup viewport320/390/768/820/1024/1180/1366/1920 x ID/EN x light/dark, drawer/focus/persistence/resize, content-width switching, staff POV dan actual publish/file/withdraw. Regression bisnis/draft/notifikasi tetap dijalankan.
[Hasil aktual](verification-responsive-showcase-2026-10-03.md). UXQ-006/12usability dan24UAT tidak menjadi pass dari tes otomatis.

### Hasil teknis backlog13
RESP-001..004, SHOW-001..004,FIX-013 selesai. VERIFY-013 automated/build/restore selesai, manual/physicaldevice/human scope pending. Backend58/647, concurrency5/25, frontend9, Windows/container40unik melalui suite/rerun,224matrix visits/runtime, restore47/29files termasuk showcase/counts/digests/hash match. Detail kegagalan awal dan rerun pada [laporan13](verification-responsive-showcase-2026-10-03.md); tidak klaim satu clean40/40run atau validasi pegawai.
# Backlog UI14 — 2026-10-03

MOB-001 header satu baris; MOB-002 dialog akun/preferensi cepat; MOB-003 notifikasi navigasi bawah; MOB-004 showcase/search/filter; MOB-005 verifikasi/handoff; MOB-006 Settings/Personalisasi. [Rencana](14-mobile-simplicity-plan.md). Tes mobile-simplicity.spec.ts memeriksa ukuran header, aksesibilitas dialog, isian saat tema/bahasa/resize, Settings terautentikasi/mode perangkat, filter/reset/kembali dan unread. Rerun regresi dan hasil final dicatat di status; tidak menjadikan12usability/24UAT manusia sebagai lulus otomatis.

## Final UI14 — 2026-10-04

MOB-001..004 dan MOB-006 implemented/technically verified; MOB-005 automated/build/handoff verified, physical/manual/human pending. Backend58/647, concurrency5/25, frontend9/Pint/TS/build pass. Windows43unik melalui42/43+rerun1/1; container43/43; final4/4 tiap runtime. [Laporan14](verification-mobile-simplicity-2026-10-04.md) memuat kegagalan awal, cleanup terarah setelah restore, screenshots, image IDs dan batas.12usability/24UAT tetap not_run.


## Backlog PQ-001–008 — hasil teknis 2026-10-07

| ID tetap | Hasil teknis | Bukti utama | Sisa |
|---|---|---|---|
| PQ-001 | Tindakan pribadi/processed/umur/antrean/filter parity | PilotQualityTest/Home/Dashboard | Usability pegawai |
| PQ-002 | Search/filter/reset/pagination dan detail stock taking | PilotQualityTest + browser stocktake/admin | Master/UAT nyata |
| PQ-003 | Stable fields, fokus error, feedback, bahasa/reflow/input16 | Browser form/error/theme/224matrix; HTTP consent Inggris | Manual accessibility/perangkat fisik |
| PQ-004 | Preview10, history25, global unread, indikator baru | Notification61 fixture/halaman3/directread | UAT notifikasi |
| PQ-005 | Sesi/reset/deactivate/alasan/dependencies/teamPIC | AccountLifecycleTest/multisession/browser | Prosedur admin organisasi |
| PQ-006 | Readiness capability/audit atomik | PilotQualityTest/AccountLifecycleTest | Data asli & tindak lanjut |
| PQ-007 | Security polling/timeout/offline + diagnostics/bounds | Frontend10/browserSecurity/diagnose | Operator/alert produksi |
| PQ-008 | Automated Windows/container/build/render/load/restore/handoff selesai dengan batas | [Laporan15](verification-pilot-quality-2026-10-07.md) | Windows load target tidak lulus; human12usability/24UAT, physical/manual/hostedCI/production gates pending |

70backend/817assertions, concurrency5/25, frontend10/Pint/TS/build lulus. Windows24unik via23/24+1/1, affected8/8/recovery4/4. Container49unik via47/49+affected5/5. Tidak klaim satu clean49/49. Fixture hanya DB ut_portal_browser_* port8090/8091; QA notifications dikembalikan ke61, navigation fixture memakai layanan bisnis. Tes backend memakai ut_portal_test. Load/restore/rendering/lab failure dan rerun ada pada laporan/evidence. Workflow hosted CI belum dijalankan.

## HDR-001–005 — Header16, 2026-10-07

Windows:8backendpreferensi/100assertions,10frontend/typecheck/build lulus.18browser unik via13run12pass + affected6/6 + finalshell1/1; matrix32kombinasi8ukuran ×2tema ×2bahasa lulus. Predicate P2H tes dikoreksi ke inspection_metadata.odometer; tidak ada perubahan bisnis. Pemeriksaan mencakup logo/fokus/drawer/identitaspanjang/gap/caption/persistensi/rollback/rapidsaves/leaveguard/Back/resumeHomeDraft/wheel. Helper setup membaca format Inertia3; tes kontrol aktual memakai /settings. [Bukti/batas](verification-header-branding-2026-10-07.md). Container16/physicalmanual belum dijalankan.

## ADAPT-001–005 — Layout adaptif17

Selesai teknis Windows: geometry/contentgrid/headerheight/shortviewport/safearea/input/dialog/disclosure terverifikasi. TS/10frontend/build dan UiPreferencesTest8/100 lulus. 22browserunik melalui suite/rerun: initial8=7pass/1wrongrole, regression16/16, targeted3=2pass/1timingpredicate + zoomrerun1/1. Matrix60shell+12landscape, pagefamily234sampel ID/light +EN/dark, login30sampel, legacyfocus/wheel/draft/leaveguard/Back/filter/rollback tetap. [Bukti/batas](verification-adaptive-layout-2026-10-07.md). Physical/nativekeyboard/pinchzoom/safearea/Firefox/WebKit/manual pending, bukan pilot/UAT selesai.

## Verifikasi penggantian kredensial demo — 2026-10-07

Atas permintaan pengguna,23hash existing akun demo preview8000 cocok dengan kredensial baru. Exporter23matches/0mismatches; login browser IT Officer → Beranda berhasil, sesi verifikasi ditutup. Sesi lama dicabut; ID/role/hak/flag/data tidak direset. Ini verifikasi operasi lokal terotorisasi, bukan tes transaksi fitur di database demo. Tidak ada perubahan kode frontend/backend sehingga suite/build tidak diulang. Password tidak dicatat di MD/Git; baca katalog ignored.


## 2026-10-07 — Konsultasi hosting review privat

Pengguna ingin ADH/IT Officer/AR Officer mencoba portal minggu depan dan meminta pendapat tentang Vercel. Membaca arsitektur, operasional, gate dan guard demo serta dokumentasi resmi vendor. Rekomendasi staging privat Railway atau server internal, Vercel membutuhkan adaptasi; pilihan belum disetujui. Lihat [usulan review](private-review-hosting-proposal.md). Validasi sesi ini berupa pembacaan kode/dokumentasi, bukan tes hosting. Tidak ada perubahan aplikasi/akun/runtime, provisioning, pembelian atau deployment. Suite kode/build tidak diulang. Gate pilot riil tetap terbuka.

2026-10-07: Konsultasi batas anggaran hosting: harga/trial/prasyarat vendor diperiksa, belum tes layanan. Tidak ada perubahan kode/build. Lihat private-review-hosting-proposal.md bagian batas anggaran terbaru.

2026-10-08: Uji jaringan sementara: login dan4aset via IP Wi-Fi port8002 HTTP200, DB loopback; lintas HP belum terverifikasi karena firewall rule admin ditolak. Syntax scripts/office-review.ps1 lulus. Bukan UAT/perangkat fisik lulus.

## IT-001 / DEC-047 — Jenis perangkat tiket IT, 2026-10-08

PostgreSQL ut_portal_test: PortalTest+DraftTest 42tes/435assertions lulus; tes khusus sesudah tambahan cek asset_id 1/20 lulus. Typecheck,10frontend,build final lulus. Chrome pada DB/storage QA8090 terisolasi: skenario PC+Others/draft reload/detail ID+EN/390px/no overflow 1/1 final; regresi draft/foto+leaveguard 3/3 lulus. Browser awal gagal karena QA8090 tidak berjalan; setelah restart, percobaan pertama mengungkap guard draft menghalangi submit cepat, diperbaiki pada prepare() setelah flush tersimpan. Rerun final lulus; tidak mengklaim run awal lulus. Backup terenkripsi demo aktif roundtrip lulus, migrasi000007 additive diterapkan ke QA+demo tanpa reset. Preview8000/8002 health/login HTTP200; DB127.0.0.1. Perangkat HP fisik, Firefox/WebKit, UAT tetap belum diuji.

## Verifikasi feedback HP DEC-048 — 2026-10-08

[rencana18](18-phone-feedback-plan.md) memenuhi pemeriksaan teknis lokal: npmcheck/typecheck/11frontend/build; Portal/Draft/Preferences53tes589assertions; browser QA8/8feedback dan7/7regresi. Rincian percobaan gagal dan hasil akhir, matrix52modal, HTTP tidak aman pada hostname loopback, screenshot yang ditinjau, binding/preview serta batas iPhone/WebKit tersedia di [catatan verifikasi](verification-phone-feedback-2026-10-08.md). Tidak menyamakan simulasi dengan pengujian perangkat fisik atau readiness pilot.


### Koreksi tinggi modal Safari DEC-048 — 2026-10-08

Screenshot iPhone mengungkap gap tinggi isi yang tidak tertangkap uji lebar Chromium. Basis auto dan fokus pemicu pointer ditambahkan. Koreksi lulus npmcheck11frontend/build, WebKit1/1 dan Chromium3/3 pada QA; gambar body utuh ditinjau. Runtime WebKit sekarang tersedia di .runtime/playwright. [Bukti/batas](verification-phone-feedback-2026-10-08.md#koreksi-tinggi-isi-modal-safari--2026-10-08-setelah-feedback-gambar), termasuk baseline WebKit terbaru yang tidak mereproduksi collapse asli. iPhone fisik belum diverifikasi ulang.


### Startup port Wi-Fi — 2026-10-09

office-review.ps1 -Start sukses. Health/login8000 dan8002HTTP200; DB55432loopback. Pemeriksaan hanya startup/listener, bukan pengujian ulang aplikasi atau konektivitas HP fisik. Tidak ada perubahan kode/build/data sehingga typecheck/tes/build tidak diulang.


### Pemulihan localhost — 2026-10-10

Awal8000connection refused; setelah dev.ps1, health/login200 dan web8000/DB55432loopback. Browser Chrome tidak tersedia pada konektor sehingga hasil halaman di Chrome belum diobservasi. Startup saja, tanpa perubahan kode/build/data; tes kode tidak diulang.


### Startup Wi-Fi — 2026-10-12

office-review.ps1 -Start sukses; web8000/8002health+login200, DB55432loopback. Pemeriksaan dari host, bukan uji akses HP. Tidak ada perubahan kode sehingga tes/build tidak diulang.

## Prepilot ADM — 2026-10-14

[Verifikasi aktual](verification-adm-prepilot-2026-10-14.md): backend130/1449, concurrency7/35, frontend11/Pint/TS/build lulus; browser108unique via suite/rerun lulus. Inventaris83route; matriks260otomatis+159manusia not_run. Lima bug diperbaiki/ReadyforTest, satu temuan performa Backlog. Beban8/20tanpaerror/duplikasi, tetapi p952845/7609ms belumtarget1000ms. User menghentikan fokus performa karena limit; tidak dilanjutkan tanpa permintaan baru. Restorefinal6feedback/1comment/22events/hash/ref/digest/capability cocok;8000/8002prepilot aktif, demo tidakreset. PP-001/FB-001–003/SYS-001/PP-002 tersedia/terverifikasi; PP-003 otomatis terverifikasi, human/physical pending; PP-004 aktivasi/pengukuran tercatat dengan batas performa.

## Kredensial peserta prepilot — 2026-10-14

[DEC-051](decisions.md):24hash terverifikasi, sesi lama nol, akun sistem/jumlah transaksi-feedback tetap; login ADH→beranda→logout pada8000/8002 lulus melalui HTTP dari laptop. Backup terenkripsi sebelum perubahan; katalog/config ignored diperbarui. Perubahan data saja, tanpa perubahan kode atau pengulangan suite/build. Koneksi perangkat lain/UAT tidak diklaim.

## Feedback ringkas — DEC-052, 2026-10-14

[Hasil aktual](verification-feedback-refinement-2026-10-14.md): TS/frontend11/Pint/build; backend13/219+concurrency2/10; Chromium4/4+WebKit4/4 dengan180layout/engine; finalsmoke/teks panjang/wheel lulus. Runtime8000/8002 dipulihkan tanpareset dan memakai build terkini. Data legacy tetap; tidak benchmark atau UAT/physical otomatis.

## Aktivasi port — 2026-10-15

Runtime prepilot8000/192.168.100.50:8002 health/login200 dancurrentbuild, PG55432loopback. Pemeriksaan HTTP dari laptop; HP/laptop lain belum diverifikasi. Tanpa perubahan kode/data/password atau pengulangan suite.


## Delivery DEC-053 — 2026-10-16

| Backlog | Kebutuhan | Hasil | Sisa |
|---|---|---|---|
| NOTIF-004 | NOTIF-004 | Feed/toast bersama, regresi baca/fokus/scroll lulus | UAT visual |
| NOTIF-005 | NOTIF-005 | Outbox/email template/accepted/unknown diuji tanpa SMTP nyata | App Password dan Outlook |
| NOTIF-006 | NOTIF-006 | Cursor burst/dedupe/logout/izin dan fallback diuji; API OS dimock | Popup OS nyata |
| LETTER-002 | LETTER-002 | Register/akses/unik/revisi/history/batal, dua-tab mempertahankan isian | Penomoran/sinkronisasi, UAT |
| GATE-001 | VEH-003 revisi,014,015 | Holder ditutup, device/PIN/proof/ledger/idempotensi/concurrency lulus QA | TLS/SOP/posisi/perangkat/tes fisik |

Backend147/1657, concurrency10/50, frontend11, TS/Pint/build lulus. Browser run akhir Chromium7/7 dan WebKit6/6, tambahan koreksi dua-tab1/1 masing-masing. Matriks layout180kombinasi per engine ditambah5gate landscape. Hasil dan batas pada [verifikasi DEC-053](verification-notifications-letters-gate-2026-10-16.md). Tidak ada benchmark baru dan tidak mengisi UAT manusia dari otomatis.


### Kredensial fixture DEC-054 — 2026-10-16

Perubahan data prepilot saja: backup sebelum transaksi,26hash terverifikasi, sesi lama dicabut dan digest identitas/hak/16tabel bisnis tetap. Browser login/logout4role localhost (ADH/IT Officer/Superadmin/Developer) lulus tanpa forced password change. Build/typecheck/suite backend tidak diulang karena tidak ada perubahan kode aplikasi. Nilai password hanyaignored config/catalog.


## Ukuran teks — DEC-055

FONT-001–005 terimplementasi dan aktif prepilot. [Verifikasi](verification-font-size-2026-10-19.md): backend150/1720,frontend11/TS/build/Pint lulus; Chromium8/8+final3/3, WebKit7scenario berlaku+1tambahan Safari lulus melalui run/rerun,1Chrome-onlyskip.2910layout/engine. Tidak ada bug transaksi/font kritis terbuka dari pengujian; physical/UAT/Firefox belum. Backuprestore31counts/15hash sebelum migrasi,17legacydigests dipertahankan.


## Penyempurnaan portal — DEC-056

| Kebutuhan | Hasil teknis | Tindak lanjut |
|---|---|---|
| UX-013 / RESP-001–004 | Tipografi/geometry/status/kontrol dan3450 pemeriksaan layout tiapengine lulus | UAT visual/perangkat fisik |
| UX-014–015 | Katalog/menu kelompok perakun, pintasan10role, prioritas beranda dan draft3 | UAT pekerjaan perrole |
| UX-016 | Ringkasan/langkah berikutnya, history berlabel, konteks/filter/scroll kembali | UAT bahasa alur |
| UX-017 | Dialog/guard, konflik/draft/offline/retry, fokus dan pemulihan bundle lulus | UAT keyboard nyata |
| UX-018 / FB-002 / LETTER-002 / NOTIF-004 | Filter/pagination, register, notifikasi dan login diseragamkan; bug pagination/flash diperbaiki | UAT peserta |

Backend152/1771, concurrency10/50, subset view/preferensi12/195, frontend11/TS/Pint/build+graph lulus. Chromium43 unik dan WebKit41 berlaku lulus melalui run/rerun, dua Chromium-only skip WebKit; final13/13 dan6/6. Matriks2910+540 per engine lulus. Preview8000/Wi-Fi192.168.100.50:8002 current; auth localhost/public LAN terpisah lulus. Tanpa migrasi/reset/seed/password/benchmark; physical/UAT/Firefox/Outlook/OS nyata belum. [Verifikasi](verification-portal-ux-2026-10-21.md) Status teknis verified/Ready for Test; tidak menandai UAT manusia Closed.

## LETTER-003–005 — register surat keluar, 2026-10-22

| ID | Perilaku | Status |
|---|---|---|
| LETTER-003 | Form bersama/nomor global tahunan tanggal surat/idempotensi/concurrency | Verified / Ready for Test |
| LETTER-004 | Kepemilikan akun/Secretary+ADH/URL dan JSON terotorisasi | Verified / Ready for Test |
| LETTER-005 | Koreksi/batal berhistori/legacy/reservasi/konflik editor | Verified / Ready for Test |

Menggantikan input nomor manual dan akses modul surat LETTER-002/DEC-053. Backend157/1965+subset7/258, concurrency11/55, frontend11/TS/Pint/buildgraph, Chromium6+matrixfinal1/WebKit6,336layout tiapengine lulus. [Bukti/batas](verification-outgoing-letter-register-2026-10-22.md). Tidak menandai UAT manusia selesai.

## UX-019 / LETTER-006 — DEC-058

| ID | Perilaku | Status |
|---|---|---|
| UX-019 / RESP-001–004 | Inset panel/jarak tindakan/history dan bounded content table | Verified / Ready for Test |
| LETTER-006 | Dashboard ADH latest5,minprops,role isolation dan read links | Verified / Ready for Test |

[Verifikasi aktual/batas](verification-spacing-dashboard-2026-10-22.md). Pengujian otomatis tidak mengisi checklist UAT manusia.


## ST-001 - Pengajuan Surat Tugas V4

Hasil QA mencakup scheduler deterministik, pengiriman terbatas WIB, rute, otorisasi, duplikasi, perjalanan browser dan PDF dari empat rute. [Matriks dan batas verifikasi](verification-surat-tugas-2026-11-25.md)
