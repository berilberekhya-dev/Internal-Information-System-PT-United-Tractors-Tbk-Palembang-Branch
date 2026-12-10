# Verifikasi pemilih layanan publik — DEC-061

Palet Family Gathering dipakai pada beranda, intro, login, identitas, formulir, bukti, dan pelacakan. Empat PNG transparan memakai warna navy, putih kebiruan, serta kuning hangat. Bentuk masing-masing tetap dapat dikenali. File WebP awal masih tersedia sebagai fallback bila katalog menambah layanan lain. [Panduan layanan](25-public-services.md).

## Tampilan

| Keadaan | Bukti QA |
| --- | --- |
| Tujuh ikon pada 390px dan pilihan awal | [Tangkapan layar Chromium](../.runtime/public-redesign-2026-11-23/evidence/chromium/mobile.png) · [Rekaman](../.runtime/public-redesign-2026-11-23/evidence/chromium/mobile.webm) |
| Carousel 1366px dan perubahan pilihan | [Tangkapan layar awal WebKit](../.runtime/public-redesign-2026-11-23/evidence/webkit/desktop.png) · [Setelah panah kanan](../.runtime/public-redesign-2026-11-23/evidence/webkit/desktop-after-arrow.png) · [Rekaman](../.runtime/public-redesign-2026-11-23/evidence/webkit/desktop.webm) |
| Identitas pemohon | [Tangkapan layar WebKit](../.runtime/public-redesign-2026-11-23/evidence/webkit/identity.png) |
| EN dan ukuran Besar pada beranda | [Tangkapan layar Chromium](../.runtime/public-redesign-2026-11-23/evidence/chromium/mobile-en-large.png) |

## Pengujian

- TypeScript, 11 tes frontend, dan build beserta graph aset lulus. Pemeriksaan backend `PublicServicesTest` pada PostgreSQL `ut_portal_test` lulus 4 tes dengan 151 assertions.
- Chromium 157 lulus 9 tes. WebKit 26.6 lulus 8 tes dan melewati 1 tes sentuh khusus Chromium CDP. Keduanya memeriksa beranda pada 320, 390, 600, 759, 760, 820, 1024, 1366, dan 1920px. Pemeriksaan meliputi tinggi dokumen, empat layanan yang tersedia, klik kartu samping, perpindahan yang dapat dibalik, muka kartu WebKit, reduced motion, dan tautan pelacakan.
- Menu HP diuji dengan gestur sentuh Chromium dan gestur pointer WebKit. Chromium memakai zoom browser 200%. WebKit memakai teks 200% dan fokus keyboard. Kedua pengukuran mempertahankan akses ke tautan dan pergantian halaman tanpa overflow horizontal. [Bukti zoom](../.runtime/public-redesign-2026-11-23/zoom-and-keyboard.json).
- Email menggunakan simulasi `@example.test` di PostgreSQL QA. Pengujian browser mencakup login pegawai, identitas dan NRP, tiket IT dan pembukaan lintas sesi, temuan dengan foto, feedback dan komentarnya, serta akses pemeriksaan kendaraan bersama. [Chromium](../.runtime/public-redesign-2026-11-23/chromium-tests.json) · [WebKit](../.runtime/public-redesign-2026-11-23/webkit-tests.json).
- Chromium menjalankan pengajuan kendaraan P2H dengan foto dan persetujuan, menerima nomor, dan membuka kembali dari pelacakan. Simulasi gangguan jaringan pada kode email mengonfirmasi BERIL-03 masih terbuka. Isian tersimpan dan retry berhasil. [Bukti perjalanan kendaraan](../.runtime/public-redesign-2026-11-23/journey-chromium.json).
- Pemeriksaan perangkat fisik, pembaca layar, penerimaan email nyata, dan UAT peserta masih terbuka.

## Pemulihan dan prepilot

Build QA dipasang melalui manifest setelah aset tervalidasi. Latihan di folder terpisah memeriksa 69 aset build baru dan mengembalikan manifest beserta 65 aset awal dengan SHA-256 yang sama. Mode `preview` menampilkan hash tanpa mengubah build. Mode `restore` mengembalikan build awal dan menolak manifest yang telah berubah. Skrip pemulihan kode dan dokumentasi memakai snapshot terpisah dari audit DEC-060. Tinjau `rollback.mjs preview` sebelum memakai `rollback.mjs restore`. [Bukti pemulihan build](../.runtime/public-redesign-2026-11-23/build-recovery.json) · [Bukti pemulihan kode dan dokumen](../.runtime/public-redesign-2026-11-23/verification.json).

Pemeriksaan prepilot membandingkan entri aset pada beranda di localhost dan jaringan lokal, lalu memeriksa login, health, dan empat PNG. Bukti koneksi jaringan berasal dari laptop host. [Hasil aktivasi](../.runtime/public-redesign-2026-11-23/prepilot-smoke.json).
