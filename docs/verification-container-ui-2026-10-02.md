# Penguatan container UI dan persiapan pilot — 2026-10-02

Sumber otorisasi: pengguna meminta kembali melanjutkan rencana setelah side task charter. Lingkungan Docker Desktop Linux/WSL2 lokal, project ut-palembang-verification, URL 127.0.0.1:8080; terpisah dari Windows8000/PostgreSQL55432. Tidak memakai existing skill atau subagent.

## Hasil
- Image app/web dari UI terbaru berhasil dibangun; frontend typecheck dan build pada Dockerfile lulus.
- Migrasi preferensi akun diterapkan di container, tanpa reset database/volume.
- 84 fixture lama yang dikenali diperbarui setelah backup; dry run berikutnya 0. Riwayat terlindungi sebelum/sesudah updater cocok.
- **13/13 tes browser lulus dalam satu eksekusi**, 38,2 detik, pada Nginx/PHP-FPM container: operasional, hak URL, kendaraan/foto/approval/Security, temuan/verifikasi, tema/bahasa/modal/keyboard/form/beranda per peran, English/dark layanan/admin.
- **20 sesi, 240 request, 0 error**; p50 204 ms, p95 330 ms, maksimum 384 ms, sekitar 3 detik. [Data hasil](evidence/load-ui-container-2026-10-02.json). Bukan SLA atau bukti server tujuan.
- Backup age dan restore database/foto terpisah setelah migrasi berhasil, 14 detik, health pulih pada percobaan pertama; 15 hash foto cocok. [Data restore](evidence/restore-ui-container-2026-10-02.json).
- Preferensi pengguna, vehicle_requests dan audit pada database restore juga identik dengan snapshot sumber, bukan hanya jumlah baris.
- Enam template master kosong dan 24 skenario UAT (22 critical, 2 normal) dibuat; seluruh status not_run. Format, jumlah field, ID unik dan status diperiksa.

Backend Windows38/398, concurrency2/12, frontend8/style/typecheck/build pada [laporan UI sebelumnya](verification-ui-ux-2026-10-02.md) tetap bukti kode yang sama. Tidak dijalankan ulang karena tidak ada perubahan aturan bisnis/kode aplikasi pada sesi ini. Tes browser/beban/restore diulang karena image, runtime container, migrasi dan fixture berubah.

## Backup/pembaruan aman
Sebelum pembaruan image, backup+restore age lokal lulus: 23 users, 43 vehicles, 4 requests, 5 cases, 12 assets, 12 attachments, 76 audit; 12 hash foto cocok, 19 detik. Arsip .runtime/backup-verification-1790928603644.
Sesudah image dibangun, maintenance dan worker/scheduler dihentikan; backup dump AES-256-GCM dibuat di .runtime/ui-container-backup-1790928710961. Mount backup read-only hanya pada one-off updater; key tidak masuk image/repository.
Hash protected requests/revisions/audit/case_events/asset_claims sebelum/sesudah updater:
726f7bd781d9afa3a794c66678f2a49579b1d4d097f623ffff6d070fb12fbbf0.

Sesudah migrasi, worker/scheduler/app/web memakai image baru; maintenance dilepas, /health ok, lalu tes browser/beban membuat transaksi baru secara sengaja.
Backup akhir .runtime/backup-verification-1790928889421: 23 users, 43 vehicles, 5 requests, 6 cases, 12 assets, 15 attachments, 130 audit. Restore ke database baru dan folder kosong; hash preferences/requests/audit cocok:
411dbe16ecfaa48c08ab8a6c14ecdae9b6382ad28e7b6ea7812a743ca6d14988.

Backup/key tetap lokal, bukan off-server. age-keygen memperingatkan mode file key Windows dapat terbaca lebih luas; key ini fixture pengujian, bukan identitas produksi. Pengelolaan key/off-server/operator tetap gate IT. Tidak mengubah ACL, membeli layanan, mengaktifkan backup produksi atau deploy eksternal.

## Identitas image lokal
- App: sha256:9d82fd19f64f0fa89fb04f7e0b19c8c8fb747599c6e15ff26fc481b62c4a50d5.
- Web: sha256:d62a763a44877c2285667adae91b3f3243febe6f4c26d61c9e6b0ccd32396e20.

Tag :local untuk verifikasi; deployment tujuan masih memerlukan image versi tetap dan runbook. Database/foto container terpisah dari Windows, tidak disinkronkan otomatis antarlingkungan.

## Paket pilot
[Panduan kesiapan](10-pilot-readiness.md), [checklist UAT](pilot/uat-checklist.csv), [register masalah](pilot/issue-register.csv), dan template master pada panduan. CSV hanya format pengumpulan; fitur impor massal belum dibuat. UAT pegawai belum dijalankan, tidak disamakan dengan tes otomatis.

## Berikutnya
Data nyata Q-001..005, SOP/P2H Q-014, server/jaringan/TLS/operator/off-server Q-006..009 dan UAT/kapasitas/restore tujuan. Instagram Q-016 tetap belum diimplementasikan. UI tidak perlu dibangun ulang. Baca [status](status.md), [rencana](09-ui-ux-implementation-plan.md), [prompt akun baru](continue-ui-ux-prompt.txt).
