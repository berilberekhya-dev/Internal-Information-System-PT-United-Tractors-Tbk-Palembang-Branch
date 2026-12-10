# Rencana20 — Notifikasi, register surat dan pos

Sumber: rencana implementasi pengguna2026-10-15; keputusan DEC-053. Implementasi teknis telah diverifikasi dan diaktifkan pada prepilot8000/8002; email nyata dan pos operasional masih menunggu prasyarat. [Hasil/batas](verification-notifications-letters-gate-2026-10-16.md).

| ID | Perubahan | Kriteria |
|---|---|---|
| NOTIF-004 | Feed bersama, kelompok WIB, kategori, toast | Tema/ID-EN/fokus/wrap; read sesudah tujuan berhasil |
| NOTIF-005 | Email uji kanal terpisah | IT Officer baru saja, tanpa backlog/lampiran/token; uncertain tanpa blind retry |
| NOTIF-006 | Notifikasi laptop | Opt-in user gesture, cursor semua event, dedupe lintas tab/logout, localhost/HTTPS |
| LETTER-002 | Register PostgreSQL | Secretary manage_letters eksplisit; ADH/head baca; unik/koreksi/void/history |
| VEH-003 (revisi) | Holder di luar portal | Pengajuan/draft/refresh/approval/proof ditolak; histori/master lama tetap |
| VEH-014 | Pos perangkat/shift | Pairing sekali, PIN hash/rate limit,12jam/15menit, revoke/reset audit |
| VEH-015 | Ledger keluar-masuk | QR90detik/version/locks/idempotensi; unknown awal; same-day repeat; fail closed |

## Urutan dan batas

Additive schema/backend dan UI, tes terisolasi PostgreSQL, browser Chromium/WebKit, backup sebelum migrasi/data aktif, lalu aktivasi preview8000/Wi-Fi8002. Tidak ada reset/seed/password/benchmark atau deployment eksternal. Pos tidak dinyatakan operasional tanpa TLS/posisi/SOP.

Gmail hanya App Password melalui konfigurasi lokal ignored. Pengiriman nyata dan verifikasi Outlook menunggu otorisasi pengirim; template/antrean dapat diuji tanpa mengirim. Database prepilot persisten terpisah dari demo/test/browser.

Register tidak mengimpor localStorage lama atau menerbitkan nomor resmi otomatis. Pos mencatat kendaraan kembali tanpa menutup tanggung jawab. Koreksi dan revoke menambah catatan; approved tidak ditimpa. Tanpa perangkat fisik palang/sensor, pencatatan tidak membuktikan kendaraan benar-benar melintas.

## Verifikasi wajib

Role/API/file isolation; holder semua jalur; register nomor duplikat dan versi; gate replay/expired/fake/wrong borrower/vehicle, dua petugas, response loss, midnight/condition/account/approver changes, revoke/correction/shift/offline. Email new-only/mapping/rollback/uncertain; native burst/tab/logout/permission. Layout320–1920, landscape/themes/locales/modal/focus/wheel. Perangkat/OS/Outlook/UAT hanya berdasarkan pengujian nyata.
