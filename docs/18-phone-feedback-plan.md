# Feedback HP: modal, kendaraan dan penanganan tiket

Keputusan pengguna 2026-10-08, DEC-048. Melanjutkan [layout adaptif](17-adaptive-layout-plan.md)/DEC-045 dan branding/Personalisasi DEC-044. Keterkaitan kebutuhan: RESP-001–004, VEH-004/010, FIND-002/004–006, IT-002, UX-001 dan NOTIF-001.

## Perilaku yang disetujui

- Modal bersama Notifikasi/Akun/Alihkan tim mengikuti viewport, maksimal 580px dan gutter 12px + safe area. Portal ke body menghindari ketergantungan kontainer halaman. Isi dapat di-scroll; tutup/fokus/Escape dan pemulihan scroll tetap tersedia. Keyboard memakai visual viewport pada skala1; pinch zoom tidak diambil alih.
- UUID frontend memakai randomUUID bila tersedia, fallback v4 dari getRandomValues untuk HTTP LAN. Kunci pengajuan kendaraan tetap selama render ulang/retry/resume draft. Antrean foto dan contoh surat memakai utilitas yang sama. Kegagalan render mendapat pilihan pemulihan, tanpa reload otomatis.
- Foto hasil pekerjaan opsional khusus tiket IT. Keterangan wajib5–5.000karakter; foto yang diberikan tetap divalidasi. Temuan GA/K3 dan kendaraan tetap memerlukan bukti foto. Hasil tetap open/awaiting_verification sampai pelapor menerima.
- Error server tidak tertimpa pesan lokal kosong. Pengiriman menyimpan draft terkini, menahan klik ganda, memulihkan tombol setelah gagal/cancel/timeout, dan menyediakan retry. Pengecualian guard hanya untuk POST tujuan yang telah dipersiapkan; navigasi keluar dengan perubahan belum tersimpan tetap diperingatkan.
- PIC pertama memakai Tetapkan PIC. Sesudahnya tampil PIC saat ini, pilihan PIC pengganti dan Alihkan PIC. PIC sama tidak mengubah state/riwayat/notifikasi; penggantian nyata menyimpan snapshot PIC sebelumnya/baru. Alihkan tim tetap tindakan terpisah dengan alasan dan pengosongan PIC.

## Antarmuka dan batas

Endpoint/schema database tidak berubah dan tidak memerlukan migrasi. CaseResolution menerima kind; useDraft.prepare menerima URL POST yang diizinkan sekali; utilitas uuid dapat digunakan lintas formulir. Event penggantian PIC memakai pic_reassigned dan data snapshot dalam JSON yang sudah tersedia. Perubahan tidak mereset akun, password, data fixture ataupun transaksi aplikasi. Produksi tetap mengikuti gate hosting/TLS/UAT yang sudah ada.

## Verifikasi

Jalankan typecheck, tes frontend, build, PostgreSQL ut_portal_test, dan browser pada database QA terisolasi. Modal:320/390/430/768/1366, kedua tema/bahasa, landscape pendek, keyboard, rotasi/fokus/scroll. Alur: mobil bersama/P2H/foto/resume/kunci stabil pada HTTP tidak aman, ADH→IT→hasil→verifikasi, foto opsional/wajib, validasi/error/retry/timeout/klik ganda, PIC ganda/pengganti, pemulihan render dan regresi draft/scroll wheel. Perangkat iPhone fisik dan WebKit dicatat terpisah dari Chromium/emulasi.

Hasil aktual dicatat dalam [verifikasi feedback HP](verification-phone-feedback-2026-10-08.md), [status](status.md), [delivery](06-delivery-and-tests.md) dan worklog; keberhasilan tidak disimpulkan dari rencana ini.
