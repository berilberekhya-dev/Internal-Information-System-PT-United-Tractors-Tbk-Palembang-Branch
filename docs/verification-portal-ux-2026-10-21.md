# Verifikasi penyempurnaan UX portal — 2026-10-21

Rujukan: [rencana22](22-portal-ux-enhancement-plan.md), DEC-056 dan UX-013–018. Verifikasi otomatis memakai PostgreSQL QA terpisah; hasil ini bukan UAT peserta atau pemeriksaan perangkat fisik.

## Perubahan

- Katalog navigasi/pintasan bersama berdasarkan capability dan penugasan server. Kelompok sidebar tersimpan per akun/browser; kelompok aktif terbuka. Beranda mengutamakan tindakan, pintasan tetap, tiga draft terbaru, progres pribadi dan layanan.
- Hierarki tipografi, panel, jarak, status, filter aktif dan pagination diseragamkan. Ukuran teks serta header responsif tetap mengikuti DEC-044/045/055.
- Ringkasan detail menjelaskan status, tahap, PIC dan langkah berikutnya. Riwayat berada setelah penanganan; snapshot ditampilkan dengan label tanpa mengubah data historis.
- Konteks kembali internal tersimpan per tab/akun, memulihkan filter dan scroll. Notifikasi kembali ke pusat notifikasi; tautan langsung memakai daftar modul. Formulir kendaraan mengingat daftar pilihan asal.
- Dialog konfirmasi/alasan bersama melindungi Batal, tutup, navigasi dan Back; reload/tutup tab tetap memakai peringatan browser. Penyimpanan draft dan pengiriman yang sudah dipersiapkan tetap memiliki pengecualian terbatas.
- Notifikasi lebih ringkas dengan disclosure teks panjang. Register tidak lagi berlabel prototipe; pos menampilkan urutan dan koneksi. Login menyediakan tampilkan password; tema memakai satu kontrol Terang/Gelap/Perangkat di Personalisasi.

## Bug yang ditemukan dan diperbaiki

| Temuan | Perbaikan | Bukti |
|---|---|---|
| Parameter `page` feedback dipakai sekaligus untuk modul dan pagination. | Pagination memakai `feedback_page`; filter modul lama tetap kompatibel. | Regresi FeedbackTest, 14 tes/238 assertion lulus. |
| Polling JSON mengonsumsi flash validasi/sukses sebelum halaman interaktif membacanya. Modal dapat tertutup tanpa pesan validasi. | Middleware mempertahankan flash untuk permintaan JSON latar belakang, lalu halaman interaktif mengonsumsinya seperti biasa. | BackgroundFlashTest mula-mula mereproduksi kegagalan; setelah perbaikan 1 tes/32 assertion dan regresi surat browser lulus. |
| Dialog yang baru di-mount oleh klik pembuka tidak sempat mencatat pointer Safari; penutupan konfirmasi bertingkat juga dapat memindahkan fokus ke dialog yang sudah tertutup. | Pencatatan pembuka dipasang sejak bootstrap; pemulihan fokus ditunda sampai frame berikutnya dan memeriksa dialog aktif. | Regresi dialog bertingkat WebKit lulus setelah perbaikan. |
| Resize tepat sebelum listener media-query terpasang dapat meninggalkan status desktop pada viewport HP. | Sinkronkan nilai media-query segera setelah listener dipasang, untuk desktop maupun header HP. | Regresi membuka formulir surat setelah resize ke320px lulus. |
| WebKit mempertahankan kegagalan modul setelah reload biasa. Retry dapat tetap gagal atau membuat context notifikasi berbeda bila halaman mengimpor bootstrap lagi. | Retry manual memakai URL dokumen/aset baru dari manifest yang divalidasi, import map menyamakan seluruh URL modul, shared context terpisah dan validasi graph melarang impor balik ke bootstrap. | HTTP503 pada bundle halaman, entry dan shared; pulih ke formulir/beranda dengan jumlah notifikasi benar dan tanpa bootstrap ganda, lulus WebKit. |

## Pemeriksaan kode dan server

Typecheck, 11 tes frontend dan build lulus. Pint seluruh PHP lulus. Suite backend PostgreSQL QA: **152 tes, 1.771 assertion lulus**. Suite concurrency terpisah: **10 tes, 50 assertion lulus**. Setelah perubahan view bootstrap, subset preferensi/flash **12 tes, 195 assertion lulus**. Build juga memeriksa graph dependensi agar chunk lain tidak mengeksekusi bootstrap ulang. Ini pemeriksaan correctness recovery, bukan benchmark/optimasi performa. Tidak ada migrasi untuk perubahan ini.

## Browser dan layout

Chromium memiliki **43 skenario unik lulus melalui run dan rerun**. Run utama40:36 lulus/4 gagal; keempatnya lulus uji ulang, termasuk surat duplikat, lintasan pos, IT tanpa foto/verifikasi pelapor dan timeout/klik ganda/guard. Tiga skenario tambahan mencakup tautan langsung/notifikasi/formulir, capture visual dan matriks formulir. **Run regresi terakhir13/13 lulus** pada build final, termasuk pemulihan HTTP503 entry/shared/page, notifikasi, modal/fokus, resize, konteks kembali dan scroll wheel. Ini bukan klaim seluruh43 lulus dalam satu run tunggal.

Matriks utama **2.910 pemeriksaan layout per engine lulus**: 23 halaman pengelola × tiga ukuran teks × dua tema × ID/EN × sepuluh lebar, ditambah lima halaman ADH × tiga ukuran × sepuluh lebar. Lebar 320, 390, 600, 759, 760, 820, 1023, 1024, 1366 dan 1920px; 820 memakai tinggi450px. Tambahan **540 per engine lulus** pada formulir/detail. Total3.450 pemeriksaan per engine, tanpa overflow halaman. Percobaan tambahan Chromium sempat gagal `net::ERR_NO_BUFFER_SPACE`; proses browser per role dan penantian request membuat rerun tuntas. Hasil gagal/interupsi sebelumnya tidak dihitung lulus. CSS tidak berubah pada perbaikan JS terakhir; regresi final menguji perilaku fokus/nav/recovery yang berubah tanpa mengulang matriks utama secara berlebihan.

WebKit memiliki **41 skenario berlaku lulus melalui run dan rerun**, dengan dua skenario khusus Chromium dilewati. Run utama43:36 lulus/5 gagal/2 skip; uji ulang terarah menutup kelima kegagalan, lalu enam regresi pada build akhir lulus. Matriks utama2.910 dan tambahan540 lulus tanpa error halaman. Tambahan540 memeriksa sembilan formulir/detail pada tiga ukuran, pasangan terang-ID/gelap-EN dan sepuluh lebar; pasangan ini tidak disebut seluruh perkalian tema/bahasa. Error polling pada percobaan sebelumnya hilang setelah harness menunggu request selesai sebelum hard navigation; assertion error tetap aktif. Dua tes lama disesuaikan agar injeksi HTTP503 benar-benar terjadi pada context baru dan area fokus mengikuti header/nav aktual, bukan angka tetap.

Screenshot Chromium dan WebKit telah diperiksa: beranda Secretary desktop/HP, ADH gelap, modal surat HP, notifikasi, login landscape pendek, serta header nama/jabatan panjang pada 320px/Large. Teks dan kontrol dapat membungkus tanpa overflow halaman. Screenshot full-page memuat navigasi fixed pada posisi viewport; ini bukan elemen yang disisipkan di tengah aliran halaman.

Bukti ignored berada di `.runtime/prepilot-adm/ux-enhancement-evidence/`: laporan JSON, matriks layout, pembesaran teks/native zoom dan screenshot. Bukti DEC-055 sebelumnya dipertahankan terpisah, tidak ditimpa menjadi hasil baru.

## Batas dan penerapan

Prepilot aktif pada **localhost8000 dan Wi-Fi192.168.100.50:8002**, memakai build yang sama dengan regresi final. Smoke ADH login/home/pintasan/dashboard/register/Personalisasi/logout localhost lulus; pilihan Medium tersimpan dan preferensi tidak diubah. Health/login serta entry JS/dua CSS keduaalamat HTTP200 dan merujuk manifest terkini. PostgreSQL55432/QA8090/8000 tetap127.0.0.1; hanya8002 terikat IP Wi-Fi. Tidak ada reset/seed/password, migrasi, perubahan policy/transaksi prepilot, benchmark, deployment eksternal atau email nyata.

Review otomatis menolak skrip smoke gabungan karena menilai ada risiko kredensial di HTTP LAN. Pemeriksaan dilakukan dengan alternatif lebih aman: skrip login hardcoded127.0.0.1 memblokir origin lain; LAN diperiksa melalui GET publik terpisah tanpa autentikasi/cookie/WebSession. Keduanya lulus. Tidak ada login otomatis HTTP LAN atau tindakan yang masih terblokir.

Firefox, Android/iPhone fisik, keyboard perangkat nyata, notifikasi OS nyata, penerimaan Outlook dan UAT peserta belum diuji pada sesi ini. Emulasi browser, mock Notifications API dan pembesaran teks tidak disamakan dengan pemeriksaan fisik atau zoom native browser.
