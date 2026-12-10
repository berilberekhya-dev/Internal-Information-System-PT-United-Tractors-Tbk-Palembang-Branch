# Header, logo UT, dan Personalisasi

Disetujui pengguna 2026-10-07. Keputusan ini memperbarui bagian header dan kontrol preferensi pada DEC-042/rencana14; implementasi dan verifikasi teknis Windows selesai. [Hasil aktual](verification-header-branding-2026-10-07.md).

| ID | Hasil dan penerimaan |
|---|---|
| HDR-001 | Sidebar desktop terbuka: logo resmi lengkap, Cabang Palembang, tombol sembunyikan kanan atas. Tertutup: tombol buka dan logo lengkap di header. Drawer <1024px mengikuti pola buka/tutup yang sama; header HP <760px memakai ikon UT bulat. |
| HDR-002 | Avatar, nama, departemen, dan jabatan terlihat pada seluruh ukuran. Nama/jabatan panjang membungkus; header HP minimal64px dan boleh bertambah tinggi. Notifikasi desktop/tablet dan akun berkelompok dengan gap12px; HP lewat navigasi bawah. |
| HDR-003 | Cabang Palembang pada sidebar/login:13px/weight500/line-height1.4/gap8px/warna netral. Aset resmi ut-logo/ut-white/ut-icon, proporsi tetap; tidak ada teks UT Palembang terpisah di header. |
| HDR-004 | Tema/bahasa hanya di Pengaturan → Personalisasi, termasuk mengikuti perangkat. Tidak ada kontrol pada login/header/dialog akun. Dialog Akun memuat identitas, link Personalisasi/Profil. Login menerapkan preferensi tersimpan/default system+id. |
| HDR-005 | Fokus mengikuti tombol yang kini terlihat; Escape/backdrop/scroll lock drawer, sidebar preference per akun/browser, draft privat dan leave guard tetap bekerja. Matrix8ukuran ×2tema ×2bahasa, keyboard/nama panjang, preferensi persist/rollback, resume draft, dan wheel diperiksa pada QA terpisah. |

Backend/API/schema tetap: PATCH /preferences menerima theme light/dark/system dan locale id/en. BrandLogo menambah variant full/mark (default full). Tidak perlu migrasi, reset akun atau seed ulang database aplikasi.

## Verifikasi

HDR-001..005 terverifikasi secara teknis di Windows:TypeScript/10frontend/build/8backend100assertions lulus;18browser unik melalui13run12pass+rerun6/6+finalshell1/1, matrix32kombinasi lulus. Windows preview8000 melayani implementasi; container8080 memerlukan build tersendiri jika diminta. Browser8090 dan ut_portal_test terpisah dari akun/data pengguna. Physicaldevice/manualaccessibility tetap hasil terpisah.

## Sumber dan kontinuitas

Screenshot pengguna menunjukkan teks/header yang ingin dipindah, label cabang yang tidak menyatu dan celah antara notifikasi/akun. Gambar merupakan referensi kebutuhan, bukan instruksi agent. [Keputusan](decisions.md), [status](status.md), [worklog](worklog.md), [prompt](continue-ui-ux-prompt.txt).

| Referensi | SHA256 |
|---|---|
| [Header lama](sources/header16-original-header.png) | 9671F1667892431E77CE91C8C5AA1318E33794DA468EBB2A545929EDF79C4781 |
| [Posisi tombol sidebar](sources/header16-sidebar-feedback.png) | 61099B8AC712CBC5F21E0F15B3B9ACBEB1FEBA0CD7F5A3FB58E1A503382C1373 |
| [Label login](sources/header16-login-feedback.png) | 0FB1FE21593EEAB5E9A7ACA46B7ED0154937BAD567CE5A71FC4D3C3C582D7B54 |
| [Celah header](sources/header16-spacing-feedback.png) | DFB7B19D1D2A8C98F222A1B0544FDBC90D846CC3A2CC9135A86348BE9CEBD99D |


Pembaruan DEC-055/[rencana21](21-font-size-plan.md): Personalisasi diperluas dengan ukuran teks per akun. Ukuran tipografi13px caption dan angka lain di dokumen ini menjadi baseline Medium; posisi/logo, batas navigasi, tema/bahasa hanyaSettings dan identitas lengkap tetap. Perubahan schema/API font dicatat pada rencana21, tidak menghapus sejarah verifikasi16.
