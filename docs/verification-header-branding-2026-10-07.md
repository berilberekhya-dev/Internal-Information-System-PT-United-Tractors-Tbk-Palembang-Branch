# Verifikasi header, logo UT, dan Personalisasi

Implementasi [rencana16](16-header-branding-personalization-plan.md)/DEC-044 selesai secara teknis pada Windows lokal, 2026-10-07 Asia/Jakarta.

## Perubahan

Logo lengkap ada di sidebar/drawer ketika terbuka, dengan tombol sembunyikan/tutup di kanan atas. Ketika tertutup, tombol buka dan logo tampil di header; HP<760px menggunakan ikon UT bulat. Identitas avatar/nama/departemen/jabatan lengkap pada seluruh ukuran, dapat membungkus. Notifikasi dan akun pada tablet/desktop satu kelompok gap12px. Cabang Palembang sidebar/login memakai caption13px/500/gap8px. Kontrol tema/bahasa hanya di Personalisasi; dialog Akun memuat link Personalisasi/Profil. Guest tetap memakai cookie/defaultsystem+id.

Tidak ada migrasi atau perubahan akun/fixture/histori pada database aplikasi. PATCH /preferences dan kontrak penyimpanan tetap. BrandLogo menambah varian full/mark. Windows8000 melayani build baru; container8080 belum dibangun ulang untuk perubahan16.

Health8000 dan CSSbuild16 diperiksa langsung:HTTP200, asset app-CKCbU2DJ.css memuat aturan sidebar-brand-toggle terbaru.

## Pemeriksaan aktual

| Pemeriksaan | Hasil |
|---|---|
| TypeScript | Lulus |
| Frontend | 10 tes lulus |
| Build Vite | Lulus; CSS app-CKCbU2DJ.css |
| Backend UiPreferencesTest | PostgreSQL ut_portal_test:8 tes/100 assertions lulus |
| Browser header/preferensi/mobile/wheel | Run13:12 lulus/1 predicate metadata P2H salah pada tes |
| Rerun P2H + regresi drawer/record cards/offline leave guard/Back/rapidtheme | 6/6 lulus setelah predicate memakai inspection_metadata.odometer |
| Final shell screenshot | 1/1 lulus setelah capture menunggu animasi drawer selesai |

18 skenario browser unik terverifikasi melalui suite/rerun, bukan satu clean18/18. Matrix320/390/600/768/820/1024/1366/1920 ×ID/EN ×light/dark (32 kombinasi) lulus; setiap kombinasi memeriksa keadaan sidebar tertutup/terbuka, varian logo, identitas, overflow, fokus dan scroll lock. Identitas panjang diuji lewat respons browser sintetis tanpa mengubah akun. Pengujian berjalan pada8090/database `ut_portal_browser_1791338611461` dan storage privat terpisah.

Run eksplorasi sebelumnya dihentikan karena helper lama mengandalkan kontrol cepat dan format data-page Inertia sebelumv3. Setup matrix kini membaca script JSON Inertia3 untuk preferensi tersimpan; pengujian perilaku preferensi memakai kontrol nyata /settings. Pemulihan formulir diuji melalui Beranda → draft tersimpan, sesuai alur yang tersedia; bukan klaim bahwa Back ke URL form tanpa draft otomatis mengembalikan isian. Tes membersihkan hanya draft baru yang dibuatnya sendiri.

## Bukti visual

[HP390](evidence/header16-390-light-closed.png), [desktop1366 tertutup](evidence/header16-1366-light-closed.png), [sidebar desktop](evidence/header16-sidebar-desktop.png), [drawer tablet](evidence/header16-sidebar-tablet.png), [login](evidence/header16-login-light.png). Screenshot terang/gelap lainnya diperiksa di .runtime/work; traces/log tetap privat. Screenshot drawer awal diambil saat transisi masih berlangsung; bukti final di atas sudah menunggu animasi selesai.

## Batas

Chrome desktop/headless pada Windows lokal; perangkat HP fisik, Safari/Firefox dan manual accessibility belum diperiksa. Tidak ada deployment/container rebuild/commit/push pada sesi ini. Gate pilot dan hasil usability/UAT manusia tetap mengikuti [status](status.md).
