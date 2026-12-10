# Verifikasi ukuran teks — 2026-10-19

DEC-055/[rencana21](21-font-size-plan.md) selesai implementasi dan verifikasi teknis pada prepilot. Pengujian perangkat fisik/UAT tetap terpisah. Tidak ada reset akun/password/data, seed, deployment eksternal atau benchmark.

## Hasil antarmuka dan penyimpanan

FONT-001–005: Pengaturan → Personalisasi menyediakan radio Kecil/Sedang/Besar dengan preview judul/kalimat/label, pilihan aktif dan keyboard. Small90%, Medium baseline/default, Large120%; teks dasar<=12 tidak mengecil pada Small, lainnya minimum12. Input minimum16 dan kontrol utama44 dipertahankan. Logo/ikon/gambar/QR memakai geometry asli; email/ekspor tidak membaca pengaturan font.

Seluruh deklarasi font-size tetap CSS dan3inline dipetakan ke token rem, termasuk clamp heading responsif. Geometry tetap terpusat adaptive.css dan tidak memakai CSS zoom/transform untuk mengubah ukuran portal. Header aktual diukur ResizeObserver; state form/draft tidak diberi key baru karena perubahan font. Radio dapat membungkus sebagai pilihan utuh; teks penjelasan membungkus di sebelah radio.

Migrasi additive000011 menambah users.font_size/defaultmedium. PATCH /preferences menerima font_size opsional, menolak nilai invalid dan mempertahankan pilihan saat klien lama tidak mengirimnya. Respons memuat preferensi lengkap; akun autentikasi mengatasi cookie, login/gate memakai cookie atau Medium. Root data-font-size sudah ada dalam HTML sebelum paint. Cookie diselaraskan setelah login dan tidak mengungkap identitas portal pada gate. Save berurutan memakai snapshot optimistis/konfirmasi/rollback, timeout15detik dan epoch+abort saat akun berubah.

## Pengujian aktual

| Pemeriksaan | Hasil |
|---|---|
| TypeScript | Lulus |
| Frontend |11/11 lulus |
| Backend PostgreSQL ut_portal_test |150/150,1720assertions lulus pada run akhir |
| Preferensi backend |11/11,163assertions pada rerun terarah; default/invalid/legacy/cookie/account/gate/bootattribute |
| Build | Lulus; styling radio final sudah dibangun |
| Pint | Global lulus; satu tes concurrency lama hanya dirapikan whitespace, php -l lulus, tanpa perubahan logika |
| Chromium penuh |8/8 lulus;2910pemeriksaan layout, tanpa skipped/flaky |
| Chromium setelah styling radio final |3/3 lulus: kontrol/persistensi, fokus/200%text, nativezoom200% |
| WebKit utama |6pass/1fail sinkronisasi preview/1skip Chrome-only; seluruh2910layout lulus |
| WebKit rerun akhir |2/2 lulus: tes preview/fokus/200%text yang diperbaiki dan tambahan regresi keyboard/modal/pinch |
| Cakupan akhir WebKit |7skenario suite yang berlaku lulus melalui run utama+rerun, ditambah1regresi Safari;1tes nativeChrome-only tetap skip |
| Preview prepilot | Login/logout ADH di localhost melalui menu HP,3radio hanyaSettings, Medium sesuai akun, input16, build assets200; preferensi aktif tidak diubah oleh smoke |
| LAN | Health/login publik dan aset build200 dari laptop host; tidak mengirim password melalui HTTP LAN |

Matriks tiap engine:23halaman ×3ukuran ×2tema ×2bahasa ×10lebar =2760, ditambah5halaman ADH ×3ukuran ×10lebar =150; total2910. Bagian ADH tambahan memakai terang/Indonesia. Lebar320,390,600,759,760,820,1023,1024,1366,1920;820 memakai tinggi450 untuk landscape pendek. Tidak ada overflow horizontal halaman atau pageerror pada run matriks lulus. Tabel yang memang membutuhkan scroll horizontal tetap terbatas pada komponennya.

Keluarga halaman meliputi login, beranda/layanan, kendaraan/P2H/detail, temuan/tiket/detail, aset/stocktake/detail, informasi/showcase/editor, feedback/detail/form, profil, admin/readiness, Settings, register, notifikasi dan gate/pengelolaan/email delivery. Pemeriksaan khusus mencakup caption Small yang tidak mengecil, input floor, logo width, keyboard radio/fokus, identitas panjang dan teks tanpa spasi, header offset aktual, drawer/Escape, modal Safari, scroll wheel, draft/resume dan guard offline.

Native Chrome200% diuji memakai profil QA terpisah: outerWidth1366,innerWidth674,devicePixelRatio2,visualViewport.scale1 dan rootFont16px. Ini zoom browser, bukan CSS zoom atau pinch. Metode konfigurasi partition mengikuti [sumber Chromium](https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/ui/zoom/chrome_zoom_level_prefs.cc). WebKit juga lulus pembesaran teks200% lewat root rem; itu dicatat sebagai text enlargement, bukan native zoom Safari. Keduanya bukan bukti perangkat fisik.

Suite: tests/browser/font-size.spec.ts + scroll-wheel.spec.ts dan kasus keyboard viewport pada adaptive-layout.spec.ts. Bukti ignored berada di .runtime/prepilot-adm/font-size-evidence: chromium-full.json, chromium-final-controls.json, webkit-main.json, webkit-final-regression.json, layout-chromium.json/layout-webkit.json, zoom dan native-chromium-zoom.json, empat screenshot Settings, qa/prepilot-migration.json serta preview-smoke.json. Screenshot final menunggu logo dan transisi sidebar selesai; HP full-page capture dapat memperlihatkan bottom nav fixed di bagian tengah gambar, bukan bukti konten tidak bisa discroll.

## Temuan dan koreksi selama pengujian

- Dropdown sempat turun ke14.4px pada Small karena specificity lama; selector input floor diperkuat. Rerun memastikan>=16.
- Radio Large sempat membungkus teks ke bawah lingkaran akibat aturan label umum. Selector pilihan dibuat spesifik dengan nowrap pada susunan radio+teks dan wrap di dalam teks. Visual akhir diperiksa pada390/1366px dan rerun kontrol lulus.
- Tes guest JSON awal tidak mengirim cookie Laravel; withCredentials memperbaiki fixture. Fullbackend akhir150/150 lulus.
- Tes isolasi awal mengasumsikan akun pembanding belum pernah diubah oleh run terdahulu; precondition preferensi QA kini eksplisit. Tidak mereset akun/password.
- Matriks awal timeout saat menunggu networkidle pada halaman yang melakukan polling. Pengujian menunggu heading halaman siap dan budget suite disesuaikan; run akhir2910/engine lulus.
- Selector menu awal memakai nama yang salah; disesuaikan ke Buka navigasi. Smoke HP logout awal mengenai sidebar tertutup; diulang melalui tombol menu sebenarnya dan lulus.
- WebKit sempat membaca preview sebelum komponen selesai dimuat; waitFor preview ditambahkan. Rerun2/2 lulus tanpa perubahan aplikasi untuk kegagalan itu.
- Saat pengguna melanjutkan sore/malam, runtime berhenti dan IP berpindah. Pemeriksaan awal connection refused tidak dihitung pass; PostgreSQL/QA dipulihkan tanpa reset dan pengujian dilanjutkan. Global Pint menemukan whitespace tes concurrency dari perubahan lama; dirapikan tanpa perubahan perilaku dan pemeriksaan global lulus.

## Backup, migrasi dan aktivasi

Backup terenkripsi sebelum migrasi: .runtime/prepilot-adm/backups/ut_portal_prepilot_adm-1792421696720. Restore ke ut_portal_restore_1792421696720/folder terpisah lulus31jumlah tabel dan15hash file privat. Arsip ini menyimpan keadaan sebelum kolom font baru. Key tetap ignored terpisah; ini backup laptop, bukan off-server.

Migrasi prepilot000011 selesai. Snapshot17tabel sebelum/sesudah cocok ketika hanya kolom font_size baru dikecualikan; identitas, hash password, hak akses, preferensi lama dan transaksi/feedback/register/pos dipertahankan.26akun tetap, tanpa seed/reset. Demo lama tidak dimigrasi; QA browser terpisah juga dimigrasi tanpa reset.

Preview akhir localhost http://127.0.0.1:8000/login dan Wi-Fi http://192.168.100.136:8002/login aktif; PostgreSQL55432 dan QA8090 tetap loopback. Worker/scheduler mengikuti prepilot melalui helper existing hidden. Tidak mengubah firewall/ExecutionPolicy atau membuka database/QA ke jaringan. Smoke tidak mengubah ukuran akun prepilot; pengguna memilih sendiri melalui Personalisasi.

## Batas

Android/iPhone fisik, native zoom Safari/OS accessibility dan UAT manusia belum dijalankan; WebKit portable tidak dihitung sebagai iPhone. Firefox tidak dijalankan. Keterjangkauan dari perangkat kantor lain belum dibuktikan oleh pemeriksaan host ini. Email/pos operasional tetap mengikuti prasyarat DEC-053; fitur font tidak mengaktifkannya. DEC-050/054 tetap: tidak benchmark atau mengubah password lagi.
