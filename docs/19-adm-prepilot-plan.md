# Prepilot ADM dan Feedback & Bug — DEC-049

Rencana pengguna disetujui 2026-10-12, Asia/Jakarta. Implementasi fungsional dan verifikasi otomatis tersedia; batas performa/perangkat/UAT tercatat pada [hasil aktual](verification-adm-prepilot-2026-10-14.md). Pengguna menghentikan fokus performa (DEC-050). Bukan pengesahan pilot nyata.

## Keputusan pengguna
- Audit menyeluruh dan panduan delapan jabatan ADM: ADH, Secretary, Cashier, GA Officer, GA Maintenance, IT Officer, AR Officer, Security. BM/K3/departemen lain menjadi pendukung.
- Data fiktif persisten terpisah. Setelah verifikasi, alamat 8000/8002 dialihkan ke prepilot; demo lama dipertahankan.
- Feedback pada Layanan Bersama: semua login membaca/mengirim/berkomentar termasuk screenshot. Jenis Bug/Ide/Lainnya; status Backlog/In progress/Dev Done/Ready for Test/Closed/Blocked/Re-Open.
- Hanya Superadmin/Developer mengelola status/arsip/ekspor. Superadmin memperoleh pengelolaan akun/tim/kendaraan/aset/informasi/Security; Developer tidak memperoleh hak master. Keduanya bukan head/approver/PIC/pelapor otomatis.
- Hanya Superadmin mengelola akun role sistem; lindungi Superadmin aktif terakhir. Role sistem terpisah dari katalog23jabatan. Akun baru superadmin.prepilot/developer.prepilot wajib ganti password awal.
- Kiriman/komentar idempotent, edit/status memakai revision, audit/attachment/outbox atomik. Pelapor edit hanya Backlog; lainnya komentar. Arsip/pulihkan beralasan; tanpa hard-delete histori.
- Maksimal5JPEG/PNG/WebP per laporan/komentar, masing-masing10MB. Bug wajib langkah/aktual/harapan. Status nyata disertai alasan/ringkasan/cara uji; status sama no-op.
- Ekspor Markdown/CSV menjadi rujukan tindak lanjut. Taiga tidak termasuk.
- Bug audit dicatat, diperbaiki, diuji ulang. Ide/perubahan bisnis menunggu keputusan. Hasil manusia/physical tetap terpisah.

## Cakupan dan penerimaan
Inventaris route/validator/transisi/role ke matriks skenario dengan ID stabil, prasyarat/langkah/ekspektasi/aktual/bukti. AUTH/PROF/UX/VEH/FIND/IT/ASSET/STOCK/INFO/SHOW/NOTIF/DASH/LETTER/OPS serta FEEDBACK baru. Tiap role menjalankan layanan dasar dan pembatasan. CRUD mengikuti tindakan yang tersedia: nonaktif/batal/tarik publikasi/arsip bukan penghapusan permanen.

Kriteria: semua skenario terdaftar memiliki hasil, seluruh kritis lulus, tidak ada bug blocker akses/integritas/transaksi, restart/restore mempertahankan feedback. not_run/blocked tidak pass; matriks tidak mengklaim seluruh kombinasi input tak terbatas. Typecheck/frontend/backend PostgreSQL/concurrency/style/build/browser Chromium+WebKit; Firefox sesuai runtime. Layout320–1920/12lebar + batas760/1024, pendek/resize, tema/bahasa. Load8ADM lalu20sesi; laporkan target aktual. Perangkat/iPhone fisik/UAT nyata tidak diisi dari otomatis.

## Lingkungan
Database baru ut_portal_prepilot_adm di PostgreSQL laptop loopback. Folder .runtime/prepilot-adm untuk private/backups/exports/evidence/logs/config/katalog ignored; DB files tetap cluster PostgreSQL. Database tes ut_portal_test dan browser_*8090 tetap terpisah, tanpa QA Wi-Fi.

## Backlog
PP-001 inventaris/panduan; FB-001 data/policy/idempotensi; FB-002 daftar/form/detail/komentar/bukti; FB-003 status/arsip/notifikasi/ekspor; SYS-001 role/pelindungan/sesi; PP-002 runtime/fixture/backup/restore; PP-003 audit/browser/matrix; PP-004 load/handoff/aktivasi. Semua linked ke ID lama yang relevan, tidak mengganti UAT001–024/UXQ-006.

Lihat [runbook](prepilot-adm-runbook.md), [status](status.md), [delivery](06-delivery-and-tests.md). Hasil final mengikuti laporan verifikasi baru, bukan rencana ini.

## Perubahan formulir peserta — DEC-052, 2026-10-14

Keputusan terbaru pengguna menggantikan isian langkah reproduksi/hasil aktual/kode skenario: peserta memakai Jenis, Judul, dropdown Halaman/modul, Uraian, Harapan dan screenshot opsional. Harapan wajib Bug, opsional jenis lain. Kontrol pencarian dihapus; filter/pagination tetap. Status memakai tujuh warna yang berbeda pada dua tema. Data legacy/ekspor/audit tetap tersimpan. Lihat [DEC-052](decisions.md).
