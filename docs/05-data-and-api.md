# Data dan API

## Tambahan props baca DEC-056

`auth.user.can_approve_vehicles` merupakan boolean hasil penugasan approver/pengganti pada kendaraan portal aktif. Dipakai katalog navigasi/pintasan; tidak menggantikan policy keputusan kendaraan dan tidak dihitung dari jabatan. Endpoint transaksi, status, preferensi dan schema database tetap. Konteks kembali disimpan privat pada sessionStorage per tab/akun, hanya tujuan internal portal yang diizinkan.
GET /feedback mempertahankan parameter `page` sebagai filter halaman/modul; pagination memakai `feedback_page` agar keduanya tidak berbenturan. Filter/status/ekspor tetap pada kontrak sebelumnya. Regresi PostgreSQL memverifikasi halaman kedua dengan filter modul tetap aktif.

## Entitas
User: employee_id unik, nama, password hash, role_code/departemen/lokasi, active, must_change_password, capabilities.
Team/team_user: fungsi penanganan dan anggota aktif.
Vehicle: plat/jenis/holder/approver/pengganti, kondisi, current_borrower_id/current_request_id, valid_p2h_on dan version.
VehicleRequest: submission_key UUID unik, actor, tujuan, tanggal pemeriksaan WIB, full/quick, snapshot_version, inspection_metadata (odometer, last_service_odometer, notes), answers, fitness, conclusion, consent beserta identitas/waktu/versi, status/keputusan. Revisi dan foto lama tetap tersimpan.
CaseRecord/case_events: finding/it, pelapor/tim/PIC, open/close, tahap/hasil; pengalihan dan verifikasi berjejak.
Asset/asset_claims: nomor aset/SN, PC/laptop/merek/kondisi/lokasi, pengguna UT atau identitas mitra, PIC UT dan version; perpindahan dicatat dalam audit.
Stocktake/targets: periode, daftar aset sasaran unik, konfirmasi/snapshot; penyebut progres tetap daftar sasaran.
Information: training/achievement/announcement, isi manual, jadwal/lokasi, draft/published.
NotificationOutbox/PortalNotification: event unik per pengguna, published_at, payload tujuan, read_at.
Attachment: owner_type/owner_id/phase, path privat, MIME/ukuran/SHA256/aktor.
AuditEvent: aktor/tindakan/subjek/perubahan/waktu/request ID; password dan token tidak dicatat. Akun dinonaktifkan, bukan menghapus aktor riwayat.

Status izin pending/approved/rejected/held/stale/cancelled; kondisi kendaraan normal/problem/maintenance.
Case status open/close; tahap assigned/in_progress/awaiting_verification/closed.
Riwayat tanggung jawab kendaraan tersedia pada keputusan approved + audit previous/current borrower; tidak ada tombol pengembalian.

## Kontrak HTTP
Semua halaman/tindakan selain /login, /health, /up, PATCH /preferences dan redirect root menggunakan session login. /preferences hanya mengubah theme/locale perangkat atau akun sendiri, tidak membuka informasi bisnis. Mutasi wajib CSRF. Inertia mengirim redirect/validation errors; JSON memakai 422 untuk validasi, 403 untuk izin, 404 untuk objek tidak ada. State usang memberi pesan validasi action, bukan respons 409.

| Tindakan | Endpoint | Input/kewenangan |
|---|---|---|
| Login/logout | POST /login, /logout | employee_id/password; rate limit, active, regenerasi session |
| Profil | GET/PATCH /profile | PATCH hanya location; role/departemen tidak diubah sendiri |
| Password | PUT /profile/password | current_password/password/password_confirmation; min.12, berbeda dari password lama |
| Halaman bersama/head | GET /home, /departments/{department}, /adm/dashboard | departemen sendiri atau head; dashboard head |
| Pemeriksaan | GET /vehicles/{vehicle}/inspection (JSON), /request (halaman) | kendaraan aktif; server menentukan fields/mode/tanggal |
| Submit kendaraan | POST /vehicle-requests | vehicle_id, submission_key, purpose, snapshot_version, inspection_kind, inspection_metadata, answers, fitness, conclusion, consent, photos |
| Detail | GET /vehicle-requests/{vehicleRequest} | peminjam, approver unit, head, pengelola kendaraan/Security; GA untuk held |
| Perbarui | GET/POST /vehicle-requests/{vehicleRequest}/refresh | peminjam, status pending/stale/held; pemeriksaan/foto baru dan snapshot terbaru |
| Izin | POST .../approve, .../reject | approver utama/pengganti kendaraan; reject wajib reason |
| Batal pengajuan | POST .../cancel | peminjam; hanya pending/stale/held; bukan mengakhiri penggunaan approved |
| Security | GET /security/vehicles | view_security atau head; Inertia/JSON sesuai Accept; data terbaru + checkedAt + day |
| Temuan/tiket | GET/POST /cases, GET /cases/{caseRecord} | reporter/head/tim melihat; create kind/title/description/location/photos; temuan memakai team_id; tiket IT memakai device_type wajib (PC/Notebook/Printer/PDT/UPS/Monitor/Smartphone/other), device_type_other wajib bila other, asset_id ditolak untuk tiket IT baru; detail tiket lama tetap membaca asset_id |
| PIC/tim | POST .../assign, .../reassign | anggota tim saat ini; pic_id anggota aktif; PIC sama no-op tanpa riwayat/notifikasi; penggantian event pic_reassigned + snapshot from/to ID/nama; team_id baru + reason |
| Penyelesaian | POST .../resolve | PIC tim; resolution wajib5–5.000karakter; photos opsional untuk IT, wajib untuk finding (termasuk bukti pada draft); tetap open/awaiting_verification |
| Verifikasi | POST .../verify | pelapor; accepted; reason wajib saat menolak |
| Aset | GET /assets, POST /asset-claims | nomor aset + serial_number; self; konflik/tidak dikenal pending IT |
| Keputusan aset | POST /asset-claims/{assetClaim}/decide | manage_assets; accepted/reason; row lock + cek versi |
| Stock taking | GET/POST /stocktakes | baca lingkup aset; create manage_assets: title/starts_on/ends_on/asset_ids |
| Konfirmasi aset | POST /stocktakes/{stocktake}/confirm | pengguna/PIC UT/manage_assets; asset_id/condition/location; satu kali per target |
| Informasi | GET/POST /information, PATCH /information/{information} | published bagi pegawai; manage_information untuk isi/publikasi |
| Notifikasi | GET /notifications (JSON), /notification-center | pengguna sendiri; items/count; read_at terpisah |
| Dibaca | POST /notifications/{notification}/read | pemilik; menutup modal tidak memanggil tindakan ini |
| Broadcast | POST /broadcasts | head departemen ke departemennya; BM seluruh cabang |
| Foto privat | GET /attachments/{attachment} | policy parent; no-store/private; path tidak menjadi URL publik |
| Admin | /admin/users, /admin/teams, /admin/vehicles, /admin/assets | capability sesuai modul; akun/tim/master; tanpa self-disable admin |
| Prototipe surat | GET /letters | Secretary/head; data contoh localStorage, bukan nomor resmi |

Lihat routes/web.php dan controller sebagai kontrak executable. Halaman daftar memakai pagination/filters untuk request/cases/assets/informasi.

## Validasi dan transaksi
19 item penuh atau quick bodi/panel/surat; nilai ok/issue/na. N/A hanya perlengkapan yang tidak terpasang. Tanggal dihitung server di Asia/Jakarta, waktu transaksi UTC.
Odometer integer 0–9999999; kilometer servis opsional dan tidak melebihi odometer. Keterangan maks.2000.
Fitness: rest gt6/5to6/lt5, empat pernyataan boolean, counselling_confirmed bila 5–6 jam. Kurang tidur/kebugaran gagal atau item issue/konklusi unfit menghasilkan held.
Default konservatif issue→held merupakan asumsi pilot; matriks AA/A dan pengecualian mekanik menunggu Q-014, bukan data rekaan.
Consent tiga persetujuan: transaksi baru memakai p2h-v2 dengan consent_locale id/en, teks saat persetujuan, dan identitas/waktu server. Riwayat p2h-v1/approved dipertahankan, tidak diterjemahkan ulang. Foto minimal satu untuk kendaraan dan finding.
Foto JPG/PNG/WebP, maksimal 8 dan 10 MB per foto; batas post server 84 MB. Lampiran disimpan privat dengan metadata/hash; transaksi gagal membersihkan file baru.
Approval mengunci kendaraan dan request dalam urutan tetap, membandingkan hari/versi, lalu mengubah izin + tanggung jawab + audit/outbox. Pengulangan keputusan yang sama idempotent.
P2H pending/rejected bukan acuan harian; approved immutable; refresh merekam revision dan foto lama.
Outbox disimpan dalam transaksi, job dikirim setelah commit. Key unik mencegah duplikasi saat retry. Scheduler mempublikasikan outbox tertunda.

## Kontrak UI/personal scope — 2026-10-02
User mempunyai theme=light|dark|system (default system) dan locale=id|en (default id).
PATCH /preferences: kedua field wajib; CSRF/rate-limit 60 per menit; JSON sukses {theme,locale}; 422 untuk enum salah. Guest hanya cookie preferensi setahun, HttpOnly/SameSite Lax/secure pada HTTPS. Login menyimpan preferensi akun sendiri, tidak menerima user_id/role/capability. Kegagalan simpan memulihkan tampilan sebelumnya.
GET /assets?scope=mine|manage: mine pengguna/PIC sendiri; manage memerlukan manage_assets atau head (head read-only). Klaim pada mine hanya milik sendiri.
GET /cases?scope=mine|team|all&kind=finding|it: mine pelapor sendiri, team anggota tim terkait, all head. Pemaksaan scope oleh staf ditolak server. Detail tetap policy objek.
Stock taking staf menghitung target/progres pada aset sendiri/PIC, bukan membuka master seluruh cabang.
Submit/refresh kendaraan menerima consent_locale id/en; server membuat teks p2h-v2, tidak mempercayai teks bebas klien.
Payload notifikasi sistem baru mempunyai title_key/parameter, body asli dan tujuan; diterjemahkan saat tampil tanpa membuat event baru. Broadcast manual/legacy tanpa kunci tetap literal. Audit/dedupe/retry tidak berubah.

## UXD-001..006 — kontrak draft11
Authenticated auth+portal; pemilik saja (head/admin bukan akses universal draft). Max10 aktif per akun dikunci pada user-row; 7hari idle. JSON payload max64KiB dan tidak menyimpan consent/photos/referensi draft.
- GET /drafts: items aktif/expiry untuk akun; resume_url, revision, updated_at, photos privat.
- POST /drafts: type vehicle/vehicle_refresh/finding/it/resolution, parent_id (vehicle/request/case atau null), payload; optional copy_from milik akun dengan tipe/parent sama. 201 record dengan revision1/stateactive. Copy photo byte-identical pada path baru.
- GET /drafts/{id}: owner/expiry/permission check. Bila WIB/version berubah, inspeksi/kebugaran/foto direset, purpose/inspection_metadata.notes dipertahankan; revision naik.
- PATCH /drafts/{id}: revision integer, payload; lock + 409 conflict, contextcheck, expiry diperpanjang.
- DELETE /drafts/{id}: revision; owner, active-state. Dapat menghapus draft pribadi setelah hak parent berubah; tidak boleh menghapus submitted stub/evidence.
- POST /drafts/{id}/photos: revision, client_key UUID, photo JPG/PNG/WebP ≤10MB, max8; idempotent client_key per draft, lockrevision. MIME server, hash dan original file disimpan.
- DELETE /drafts/{id}/photos/{attachment}: revision, owner/parent attachment checks.
410 expired/consumed,403 owner/permission/status,409 conflicting revision/context,422 validation/limits.
POST kendaraan/kasus/refresh/resolve menerima optional draft_id+draft_revision selain upload lama. Lock draft → cek type/parent/owner/expiry/permission/context → existing service transaksi/audit → adopt photos → submitted/result_url. Kegagalan mempertahankan draft/bukti; retry consumed mengembalikan URL transaksi yang sama. Vehicle inspection_day tambahan mencegah isian lewat WIB digunakan ulang. File cleanup sesudah commit; byte bukti approved tidak dihapus expiry.
Filter kasus q/stage/assigned dan kendaraan q/scopeapprovals diterapkan server di dalam scope yang sudah berizin. Editor panjang menggunakan halaman query editor; POST/PATCH/policy tetap endpoint sebelumnya.

## Tambahan13 — employee showcase
employee_achievements: user_id, kind(training/qualification/achievement), title, issuer optional, achieved_on, expires_on optional>=achieved_on, description optional, published/published_at, created_by/timestamps. Editorial draft terpisah dari portal_drafts. Audit create/update/publish/withdraw.
GET /showcase?q=&department=&kind=, pagination12; GET /showcase/create dan /showcase/{achievement}/edit hanya manage_information. GET /showcase/{achievement} hanya published/editor. POST /showcase dan PATCH /showcase/{achievement}: metadata lengkap, certificate optional PDF/JPG/PNG/WebP<=10MB, remove_certificate boolean. Multipart edit memakai POST+_method=patch. Semua authenticated+portal middleware. Home <=3 published berdasarkan published_at/id descending. Employee data hanya id/name/department/role_code/role_name, bukan password/IDpegawai/capabilities.
Attachment owner_type=showcase, phase=certificate, GET /attachments/{id} atau ?download=1 memeriksa published/editor tiap akses; private,no-store. File baru/metadata transactional, rollback mempertahankan lama; file lama dihapus setelah commit. Withdrawal mempertahankan histori/file tetapi menolak reader. Sidebar memakai localStorage ut-sidebar:{account_id}, tanpa endpoint preferensi baru.
# Antarmuka Settings — 2026-10-03

GET /settings memerlukan middleware auth/portal yang sama dengan profil. Halaman Inertia Settings menggunakan PATCH /preferences yang sudah ada; nilai theme=system/light/dark dan locale=id/en serta serialisasi penyimpanan tetap. Tidak ada migrasi atau endpoint hak akses baru. /profile tetap untuk identitas/lokasi/password, dan menautkan Personalisasi ke /settings.

## Kontrak PQ-001–007 — rencana15

Home memisahkan tindakan pribadi dari laporan sedang diproses; PIC `awaiting_verification` tidak dihitung sebagai tindakan yang harus dikerjakan. Link/angka memakai filter server yang sama, `sort=oldest` untuk antrean tindakan; umur pekerjaan bukan SLA.

Daftar akun/kendaraan/aset/alokasi/informasi memakai search/filter/page tervalidasi, query string dipertahankan. Operasional25, kampanye stock taking10, target25. `GET /stocktakes/{stocktake}` menyediakan halaman perangkat dengan total sesuai akses; pencarian tidak mengubah denominator kampanye. `GET /notifications?per_page=10&page=…&unread=1` mengembalikan `items/count/pagination`; `count` global unread akun, bukan jumlah halaman. Preview10; pusat notifikasi25 dan indikator pesan baru mempertahankan halaman.

`GET /admin/users/{user}/dependencies` memerlukan `manage_users`; penonaktifan melalui PATCH akun memerlukan `deactivation_reason` dan `acknowledge_impact`. Server mengecek ulang dependensi dalam transaksi, menyimpan reason/dependencies pada audit, mencabut sesi sesudah commit, mempertahankan histori dan tanggung jawab tanpa reassignment otomatis. Reset admin mencabut seluruh sesi; ganti password sendiri mempertahankan sesi saat ini dan mencabut sesi lain. Hash autentikasi diperiksa server. Pelepasan anggota tim dengan kasus open sebagai PIC ditolak.

`GET /admin/data-readiness` mengikuti capability akun/tim, kendaraan, aset atau informasi; tautan perbaikan mengikuti akses dan tidak melakukan autofix. Mutasi akun/tim/profil/informasi serta audit atomik. `operational_heartbeats` dan indeks rencana15 ditambah melalui migrasi `2026_10_05_000006_add_pilot_diagnostics`, tanpa menulis ulang histori. Detail operasional ada pada [runbook](07-operations.md); hasil verifikasi pada [laporan15](verification-pilot-quality-2026-10-07.md).

## Feedback dan role sistem — DEC-049

Migrasi additive000008 menambahkan feedback_reports, feedback_comments, dan feedback_events. Owner attachment feedback/feedback_comment memakai disk privat yang sama dengan scope lingkungan. Disk tidak menyediakan route signed storage alternatif; akses selalu GET /attachments/{id} dengan login/policy.

GET /feedback (search/status/type/reporter/page/archive), /feedback/create, /feedback/{id}, /feedback/{id}/edit, /feedback/export?format=md|csv. POST /feedback, PATCH /feedback/{id}, POST /feedback/{id}/comments, /status, /archive. Export/status/arsip hanya canManageFeedback; owner edit hanya Backlog aktif. Arsip hanya pengelola dapat membaca.

submission_key UUID unik per pelapor untuk laporan, per laporan/pengguna untuk komentar. Retry mengembalikan kiriman pertama tanpa lampiran/event/notifikasi ganda. revision integer diperiksa pada edit/status/arsip di bawah row lock; konflik menghasilkan pesan action dan isian frontend tetap tersedia. Status sama no-op. Status nyata mencatat note; Blocked/Closed/Re-Open beralasan, Dev Done ringkasan, Ready for Test cara uji. Semua perubahan status langsung mencatat penjelasan, tanpa menjadikan peserta pengelola.

Screenshot maksimal5 per laporan/komentar, JPEG/PNG/WebP maksimal10MB per file. Penulisan file/metadata/audit/outbox dibungkus transaksi; kegagalan membatalkan file baru, penggantian lama dihapus setelah commit. Ekspor mengandung isi/komentar/history/scenario/reference+hash bukti; CSV menetralkan awalan formula. Timestamp tampilan WIB; transaksi UTC.

User props menambahkan can_manage_feedback dan capability efektif. Katalog jabatan perusahaan tetap23; roles() menyertakan2role sistem. Perubahan kewenangan diaudit dan mencabut sesi, bukan memperluas hak approval/PIC/verifikasi pelapor.

## Formulir feedback ringkas — DEC-052

Create/edit mengirim katalog Halaman/modul dari FeedbackReport::PAGES; page harus anggota katalog atau nilai lama laporan saat edit. steps/actual_result/scenario_code menjadi metadata legacy opsional dan tidak dikirim formulir baru; field yang tidak dikirim saat edit tidak menghapus nilai lama. expected_result wajib Bug, opsional Ide/Lainnya, tetap disimpan untuk semua jenis. Props halaman daftar/detail/form memakai mapping page→label. Filter/API q tetap kompatibel tetapi tidak tampil pada UI. Tidak ada migrasi atau perubahan policy/idempotensi/revision/lampiran.


## Kontrak DEC-053

Migrasi additive 2026_10_15_000010 menambah letters/letter_events, notification_deliveries, gate_devices/guards/shifts/tokens/events serta kolom portal_enabled/gate_position/gate_version dan pencabutan izin. Tidak menghapus histori approved. Secret/PIN/token disimpan hash atau konfigurasi ignored sesuai fungsi; PIN/token tidak dikembalikan dalam daftar.

GET/POST /letters; GET/PATCH /letters/{id}; POST /letters/{id}/void. List q/from/until, pagination25. Mutasi memeriksa capability, nomor normalisasi unik pada database dan revision di bawah row lock. Koreksi/void menyimpan actor/reason/snapshot. Konflik tidak menghapus isian editor.

GET /gate dan /gate/state; POST /gate/pair, /shift, /lock, /inspect, /crossing. Namespace ini memakai otorisasi perangkat/shift sendiri, throttle dan CSRF, respons no-store/no-referrer. Pairing/shift tidak tersedia pada HTTP nonlokal di luar mode simulasi lokal. Crossing memakai UUID idempotensi, locks dan pemeriksaan ulang permit/token/vehicle/borrower. Replay hanya mengembalikan hasil awal untuk aktor/perangkat/kendaraan/aksi yang sama.

Superadmin: GET /admin/gate; POST /admin/gate/devices, /devices/{id}/revoke, /guards; PATCH /admin/gate/guards/{id}; POST /admin/gate/vehicles/{id}/position. Bukti/revoke milik peminjam mengikuti route vehicle-request; hanya izin terkini dapat diterbitkan/dicabut.

GET /notifications?after={cursor} mengirim event akun bersangkutan secara ascending100 dengan cursor/has_more/user_id; feed biasa menyertakan latest_id untuk baseline tanpa replay lama. GET /admin/email-deliveries dan POST /{id}/retry memerlukan Superadmin. Delivery unik per outbox/kanal; sending lama menjadi unknown, bukan retry otomatis. Scheduler portal:deliver-email tidak mempengaruhi commit transaksi bisnis. Logo email inline CID resmi, tanpa file privat atau kode pos.


## Preferensi ukuran teks — DEC-055

Migrasi additive000011 menambah users.font_size varchar6/defaultmedium, tanpa reset akun atau perubahan hak. Preferences frontend dan shared props memuat font_size small/medium/large. PATCH /preferences mempertahankan theme/locale wajib dan menerima font_size opsional; field yang tidak dikirim tidak menimpa nilai tersimpan, nilai tidak valid422. Respons memuat tiga nilai lengkap; cookie portal_font_size memakai pola encrypted/HttpOnly/same-site yang sama dengan preferensi lama. Akun autentikasi mengatasi cookie; login/gate memakai cookie/defaultMedium. Respons portal menyelaraskan cookie dengan font akun setelah login tanpa menimpa Set-Cookie baru dari PATCH. Gate tidak membuka identitas portal.

Atribut root data-font-size dikirim server sebelum paint. Provider memakai snapshot optimistis, antrean berurutan, timeout15detik, konfirmasi/rollback dan epoch+abort ketika akun berubah; queued save akun lama tidak diteruskan pada sesi baru. Token CSS rem berskala90/100/120%, bukan CSS zoom; input>=16 dan batasSmall dijaga. Template email/berkas ekspor tidak membaca font portal.

## Kontrak surat keluar — DEC-057
Migrasi000012 menambah applicant_name/department/letter_type/number_year/sequence/automatic_number, submission_key/hash privat dan letter_counters. Unik owner/key dan tahun/sequence; counter lama diinisialisasi maksimum ordinal pola prefix/angka/1300-A/tahun tanpa menulis ulang register lama.
GET /letters/create; POST /letters menerima enam field+UUID submission_key tanpa number/number_year/sequence klien. Server memvalidasi data, mengunci owner lalu counter, menduplikasi berdasarkan key+hash, dan redirect /letters dengan registered{id,number}. GET /letters mendukung q/year/type/department/status dan from/until lama, pagination25, canManage/canReadAll. GET /letters/{id} HTML Inertia atau JSON terotorisasi untuk versi editor. PATCH koreksi tidak menerima nomor/jenis/tahun, hanya field lain/revision/reason. POST void beralasan/revision. Owner selalu auth, bukan applicant_name.
Semua mutasi/riwayat/kontrol akses mengikuti pengecualian Secretary/ADH, bukan manage_letters/head umum. Error JSON/HTML tidak membuka record akun lain. [Verifikasi](verification-outgoing-letter-register-2026-10-22.md).

## Dashboard letters — DEC-058

GET /adm/dashboard mengirim props letters hanya untuk ADH: maksimal5record berdasarkan created_at DESC,id DESC,field id/number/applicant_name/subject/on/voided_at. Termasuk batal. Head lain tidak menerima props tersebut;detail tetap policy DEC-057. ResponsiveRecords.Column.size opsional compact/identity/text;data/transaksi surat tidak berubah.
