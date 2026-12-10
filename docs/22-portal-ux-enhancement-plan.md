# Penyempurnaan UX seluruh portal — DEC-056

Sumber: rencana pengguna disetujui 2026-10-21. Implementasi bertahap; hasil pengujian dicatat terpisah dan tidak dianggap UAT manusia.

## Keputusan pengguna

Seluruh portal memakai arah korporat bersih, beranda berdasarkan pekerjaan, navigasi kelompok yang dapat dibuka/tutup, formulir pendek satu halaman dan kendaraan tiga tahap. Logo, header lengkap, breakpoint, preferensi font/tema/bahasa serta aturan bisnis terbaru dipertahankan.

## Kebutuhan turunan

| ID | Perubahan dan kriteria |
|---|---|
| UX-013 | Hierarki judul28 desktop/24HP, bagian18, isi16, tabel/tombol14, keterangan12 pada Medium; skala font/input16/target44 tetap. Geometry terpusat, token rem, warna status dengan teks/ikon. |
| UX-014 | Katalog menu/pintasan bersama, Beranda/Layanan teratas; kelompok Pekerjaan/Layanan saya/Informasi/Pengelolaan/Akun, Feedback tetap langsung. Pilihan grup per akun/browser, grup aktif terbuka. |
| UX-015 | Beranda: tindakan, pintasan tetap walau antrian kosong, tiga draft terbaru dengan disclosure seluruhnya, pengajuan pribadi, layanan bersama, informasi/showcase. Pekerjaan dicapai <=2 perpindahan halaman. |
| UX-016 | Ringkasan status/tahap/PIC/langkah berikutnya; penanganan sebelum riwayat; riwayat berlabel. Kembali menurut konteks internal per tab/akun dan pemulihan filter/scroll. |
| UX-017 | Konfirmasi aplikasi bersama, guard tutup/Batal/navigasi/history; beforeunload tetap native. Isian/error/retry/draft terlindungi, tidak menjanjikan autosave pada modul tanpa dukungan. |
| UX-018 | Filter dapat dihapus satu per satu, Feedback tanpa search; notifikasi ringkas dengan disclosure; register bukan prototipe; pos langkah/koneksi jelas; tampilkan password dan satu kontrol tema. |

## Batas implementasi

Tidak ada migrasi, reset akun/password, perubahan transaksi/policy atau integrasi baru. Field baca can_approve_vehicles ditambahkan pada props pengguna dari penugasan server, bukan jabatan. Katalog navigasi tidak menggantikan otorisasi endpoint. Snapshot historis asli tidak diubah. Masuk pos tetap hanya posisi fisik; holder tetap di luar layanan baru.

## Verifikasi dan penerapan

Typecheck/frontend/backend PostgreSQL QA/build/Pint, browser Chromium/WebKit, regresi draft/scroll/fokus/modal dan alur modul. Matriks lebar320/390/600/759/760/820/1023/1024/1366/1920, tiga ukuran teks, dua tema dan ID/EN termasuk landscape pendek. QA tetap loopback; autentikasi LAN otomatis tidak dilakukan. Setelah verifikasi, preview8000/8002 dan dokumentasi diperbarui; UAT/perangkat fisik tetap membutuhkan sesi nyata.


## Hasil implementasi — 2026-10-21

UX-013–018 selesai secara teknis; Backend152/1771, concurrency10/50, subset view/preferensi12/195, frontend11/TS/Pint/build+graph lulus. Chromium43 unik dan WebKit41 berlaku lulus melalui run/rerun, dua Chromium-only skip WebKit; final13/13 dan6/6. Matriks2910+540 per engine lulus. Preview8000/Wi-Fi192.168.100.50:8002 current; auth localhost/public LAN terpisah lulus. Tanpa migrasi/reset/seed/password/benchmark; physical/UAT/Firefox/Outlook/OS nyata belum. [Verifikasi](verification-portal-ux-2026-10-21.md) Gate UAT/perangkat fisik tetap terbuka, tanpa mengisi checklist manusia dari otomatis.
