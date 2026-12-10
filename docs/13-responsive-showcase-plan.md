# UT Portal — Layout Adaptif dan Showcase Pegawai

Disetujui untuk implementasi oleh pengguna, 2026-10-03. Seluruh pekerjaan lokal di repository ini, tanpa existing skill/delegasi/langganan/deployment eksternal. Keputusan ini menambah rencana 11, bukan mengulang implementasinya.

## Kebutuhan dan backlog tetap

| ID | Perilaku / kriteria selesai |
|---|---|
| RESP-001 | Sidebar default terbuka pada viewport >=1024px, dapat disembunyikan penuh melalui header; preferensi browser per akun. Di bawah1024px drawer dengan close/outside/Escape/navigasi, focus return dan bottom nav. |
| RESP-002 | Identitas di kanan atas: nama, departemen, jabatan manusia dengan role bold; klik profil, tanpa hover popup. Header dua baris saat sempit. |
| RESP-003 | Kartu eksplisit jika area daftar <760px; tabel pada ruang cukup. Tiket: judul, pelapor, tim, PIC, status, tahap, waktu, tindakan. Label stage terpisah dari event. |
| RESP-004 | Pola kartu/tabel berlaku pada kasus, pengajuan, aset/alokasi, stocktake, admin; filter/pagination/return scroll dipertahankan. Forms/grid/controls adaptif, tanpa overflow halaman. |
| SHOW-001 | Semua akun melihat tiga pencapaian lintas departemen terbaru di Home sesudah layanan bersama sebelum informasi umum, plus lihat semua/empty. |
| SHOW-002 | Entitas terpisah: pegawai, training/qualification/achievement, judul, penerbit opsional, tanggal, deskripsi, masa berlaku opsional, draft/published, audit. |
| SHOW-003 | Hanya petugas dengan manage_information membuat/edit/publish/withdraw. Staff hanya membaca published. Head tidak otomatis editor. |
| SHOW-004 | /showcase list/detail/create/update, pencarian nama/judul, filter departemen/kategori dan pagination. Satu file opsional PDF/JPG/PNG/WebP <=10MB, privat, izin diperiksa saat akses. |
| FIX-013 | it_officer.demo=Irawan; adh.demo=Ega; ar_officer.demo=Kukuh. Update terarah setelah backup, tanpa reset/password/ID/role/histori/relasi berubah. |
| VERIFY-013 | Matrix320/390/768/820/landscape/1024/1366/1920, ID/EN x light/dark; keyboard/focus/reduced motion/reflow, akses showcase/file, business regression, Windows/container build/browser dan restore showcase/file. |

## Keputusan pengguna

Sidebar disembunyikan penuh, bukan rail ikon. Showcase untuk saat ini dikelola petugas yang ditunjuk. Semua informasi tetap login. Data contoh pengembangan fiktif; jangan membuat bukti sertifikasi asli. Training attendance tidak otomatis qualification. Showcase staff-self-submit di luar tahap ini.

## Implementasi

Urutan: dokumen -> shell/header -> responsive semantic records -> showcase/backend/file -> fixture names -> pemeriksaan/kontinuitas. Tetap React/Inertia/Laravel/PostgreSQL dan logo resmi UT. Container query pada area daftar, bukan user-agent detection. Pertahankan autosave/draft/transaksi/aturan approval dan verifikasi pelapor.

Routes authenticated: GET /showcase, GET /showcase/create, GET /showcase/{achievement}, GET /showcase/{achievement}/edit, POST /showcase, PATCH /showcase/{achievement}. Attachment endpoint lama diperluas dengan owner showcase, published atau manage_information. Home memuat <=3 published terbaru. Tidak mengekspos data akun lengkap kepada pembaca showcase.

Editorial draft adalah record saved unpublished, terpisah dari resumable operational drafts. Edit file menggunakan transaksi storage/database; ganti/hapus file hanya menghapus file lama setelah commit. Withdraw mempertahankan histori dan file namun menutup akses pembaca. Publish/withdraw melalui konfirmasi, audit aktor/waktu. Save failure mempertahankan input; upload progress/busy nyata.

## Verifikasi / kontinuitas

Tes meaningful untuk authorization direct URL/file, publish/withdraw, upload/type/expiry validation, history semantics dan responsive browser. Backend/business/concurrency/frontend/style/typecheck/build harus tetap lulus. Backup sebelum migration/name update; restore snapshot showcase termasuk certificate/file hash. Hasil runtime dicatat pada laporan verifikasi baru, status/worklog/keputusan/prompt diperbarui. Sesi manusia/UAT tetap pending sampai dijalankan dengan pegawai nyata.

## Progres

RESP-001..004, SHOW-001..004 dan FIX-013 selesai implementasi/verifikasi teknis Windows dan container. VERIFY-013 otomatis/build/restore selesai: backend58/647, concurrency5/25, frontend9,40browser unik per runtime melalui suite/rerun, matrix224kunjungan per runtime, restore47/29files beserta showcase/hash cocok. [Hasil dan batas lengkap](verification-responsive-showcase-2026-10-03.md). Pengujian perangkat fisik/manual accessibility/pegawai tetap pending;12usability dan24UAT not_run. Lihat [status](status.md) dan [worklog](worklog.md).
