# Laporan verifikasi aktual

Tanggal sesi 2026-10-02, Asia/Jakarta. Semua tes memakai data contoh lokal, bukan informasi operasional nyata. Hasil dapat berubah saat data/server berubah; angka di bawah snapshot pengujian.

## Pemeriksaan aplikasi

| Pemeriksaan | Hasil | Lingkungan/bukti |
|---|---|---|
|PHP style|Lulus|scripts/check.ps1, Pint|
|Backend|29 tes, 294 assertions lulus|PHP 8.4.26, PostgreSQL 17.11, ut_portal_test|
|Concurrency|2 tes, 12 assertions lulus|Dua proses/koneksi PostgreSQL dengan barrier|
|Frontend|4 tes lulus|Security/status kendaraan/tanggal|
|TypeScript/build|Lulus|tsc --noEmit, Vite|
|Browser Windows|7 tes lulus|Chrome, http://127.0.0.1:8000|
|Browser container setelah perbaikan|7 tes lulus, 18,7 detik|Chrome Windows, Nginx/PHP-FPM Linux, http://127.0.0.1:8080|
|Image app/web|Build berhasil|Docker Desktop Linux engine 29.2.1/WSL2|
|Konfigurasi Nginx|Kedua sintaks lulus|Lokal/produksi, sertifikat sementara syntax test|

Browser menguji modal/cancel/unread, enam peran/URL langsung, upload P2H pada viewport HP→approval→Security, finding→PIC resolve tetap open→reporter close, koneksi Security gagal, master kendaraan menginvalidasi izin tetapi menjaga borrower/history, keyboard modal dan sampel kontras/layout HP. Seluruh 23 jabatan login/akses juga diuji backend.

Aksesibilitas terbatas pada skenario tersebut; belum audit seluruh halaman, pembaca layar atau UAT pegawai. Retry/dedupe, consent, midnight, aset konflik/mitra, stock taking, private attachments, broadcast/draft/dashboard diperiksa tes domain.

## Beban 20 pengguna

| Host | Request/error | Latency | Durasi |
|---|---|---|---|
|Server pengembangan PHP bawaan Windows|240/0|p50 = 5191 ms; p95 = 6131 ms; max = 6342 ms|79 detik|
|Linux container Nginx/PHP-FPM, PostgreSQL 17|240/0|p50 = 194 ms; p95 = 342 ms; max = 402 ms|4 detik|

Masing-masing 20 sesi aktif. Server bawaan Windows satu thread memengaruhi antrean request; kapasitas pilot harus dinilai pada server tujuan. Bukti container: work/load-report.json, timestamp 2026-10-02T00:22:51.944Z. Script: tests/load/active-users.mjs, PORTAL_BASE_URL/PORTAL_LOAD_ENVIRONMENT menentukan host.

## Recovery data/foto

Restore Windows dengan AES-256-GCM fixture: 23 users, 43 vehicles, 5 requests, 6 cases, 12 assets, 15 attachments, 113 audit; 15 hash foto cocok; 1358 ms. Database ut_portal_restore_1790899712507. Script scripts/verify-local-restore.mjs membuat DB/folder terpisah.

Backup age nyata melalui Git Bash Windows/container Linux: status passed pada 2026-10-02T01:05:19.9926423Z, 14 detik. Database restore ut_portal_restore_age_1790903104612; 23 users, 43 vehicles, 3 requests, 4 cases, 12 assets, 9 attachments, 53 audit. Ketiga checksum arsip/seluruh 9 hash foto cocok. Health pulih percobaan pertama setelah restart. Angka berbeda dari snapshot Windows karena database demo terpisah.

Bukti privat:

- .runtime/backup-verification-1790903104612/report.json.
- .runtime/backup-verification-1790903104612/guards-report.json.
- Arsip age, key fixture dan folder restore di direktori yang sama, diabaikan Git. Jangan menyalin key ke MD.

Guard terverifikasi: maintenance yang aktif sebelum backup tetap aktif sesudahnya; restore menolak database ut_portal; sesudah tes maintenance dinonaktifkan dan health ok. Script ulang: scripts/verify-container-backup.ps1, butuh Docker demo, age runtime dan Git Bash lokal.

age resmi 1.3.2, digest download f48d8f8f9ebe903ab5027ed067652f2cc1db94bc206976430133b905dcd8e8c7. Key fixture bukan identitas backup produksi.

Percobaan awal gagal health 502 walaupun data cocok. Penyebab dibuktikan: Nginx memakai IP app lama setelah restart. Docker DNS/readiness diterapkan; image dibangun ulang, backup/browser lulus. Riwayat gagal tetap pada [worklog](worklog.md).

Belum dibuktikan: jadwal harian/off-server, retensi berlalu 30 hari, pemulihan server hilang, RPO 24 jam/RTO 8 jam produksi, native Linux host deployment lengkap, sertifikat/domain asli dan alert operator. Waktu 14 detik fixture bukan janji recovery produksi.

## Sumber/dokumentasi

SHA256 DOCX asli/salinan: 4DD59866BC401977E3B7292B3E9342469D04A2DC12FA76A02C09D8E76AA64E51.

Ekstraksi mempertahankan urutan paragraf/gambar; empat PNG/transkripsi ada di [sources](sources/README.md). Matriks P2H Q-014 tetap membutuhkan stakeholder. Kebutuhan sumber, keputusan pengguna, asumsi teknis dan usulan dipisah; ID backlog tetap.

Pemeriksaan akhir: 21 file Markdown, 53 tautan lokal, 0 tautan rusak; DOCX asli/salinan bit-identik dan empat PNG tersedia. Dokumentasi final diperiksa terhadap file aktual/tautan relatif. Tidak ada hosted CI, deployment eksternal atau UAT pegawai diklaim selesai.
