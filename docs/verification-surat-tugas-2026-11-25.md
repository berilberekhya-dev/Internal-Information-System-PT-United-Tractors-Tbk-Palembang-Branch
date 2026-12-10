# Verifikasi Pengajuan Surat Tugas

## Hasil pada 25 November 2026

| Pemeriksaan | Hasil |
| --- | --- |
| Migrasi | `000014_create_st_workflow` berhasil pada PostgreSQL 17.11 di database tes dan database browser terpisah. Migrasi rilis belum dijalankan. |
| PHPUnit | 211 tes dan 2.489 assertions lulus untuk Unit, Feature dan Concurrency. Termasuk format waktu WIB, kalender, batas 24/48/72 jam, empat rute, pergantian approver, deduplikasi dua proses, kepemilikan OTP, hak lintas-cabang, retry, rate limiting, validasi impor, dan dua konfirmasi Cashier. |
| Regresi | Tes perubahan portal, register surat, pos, penyimpanan draft dan diagnostik termasuk dalam hasil PHPUnit. Percobaan awal dari workspace mendapat tiga kegagalan karena PHP Windows tidak membaca logo atau menilai storage dapat ditulis. Salinan uji sementara dengan ACL sandbox dan socket PostgreSQL privat menyelesaikan ketiganya. |
| Frontend | TypeScript, 11 tes Node, build Vite ke direktori QA dan pemeriksaan dependensi entrypoint lulus. Vite memperingatkan ukuran salah satu chunk bersama. |
| Browser | Chromium dan WebKit dengan build QA menjalankan carousel desktop, ikon HP, OTP fiktif, peninjauan dan pengajuan tanpa biaya terperinci, persetujuan ADH, dua tahap Cashier, dan pencocokan status di pelacakan. Browser terhubung melalui pengalihan permintaan Playwright ke kernel HTTP Laravel dan PostgreSQL QA. Kanal email memakai simulasi. |
| PDF | Endpoint pengunduhan dan tampilan inline diuji untuk empat rute serta penolakan sebelum approval dan lintas cabang. Tes renderer memeriksa font tertanam, ukuran, urutan nama/peran, tanggal WIB, biaya kosong dan biaya nol. Poppler merender empat contoh satu halaman serta contoh tujuh halaman beruraian panjang. Hasil dibandingkan secara visual dengan scan A6. |

## Perintah verifikasi

- Jalankan `php artisan migrate --env=testing` pada koneksi `ut_portal_test` terisolasi.
- Jalankan `vendor/bin/phpunit tests/Unit tests/Feature tests/Concurrency` dengan `ST_PDF_PYTHON` menunjuk Python yang memiliki ReportLab. Pada sesi ini PHP Windows diluncurkan via path absolut dan salinan sandbox, memakai socket PostgreSQL privat.
- Jalankan Pint pada berkas PHP yang berubah, PHP lint, `npm run typecheck`, `npm test`, build Vite QA dan `scripts/check-build-graph.mjs`.
- Jalankan `python tests/pdf/test_st_pdf.py` dengan ReportLab dan pypdf. `ST_TEST_PDF_DIR` opsional untuk menyimpan PDF pengujian. Gunakan `pdftoppm` untuk inspeksi render.

## Berkas dan aktivasi

- Schema dan konfigurasi di `database/migrations/2026_11_25_000014_create_st_workflow.php`, `config/st.php`, `.env.example`, `routes/st.php`, `routes/web.php` dan `routes/console.php`.
- Alur ST di `app/Services/St`, `app/Models/St*`, `StEmployeeController`, `StTaskController`, `PrivateStResponse`, `GuestIdentityController` dan `ImportStDirectory`.
- Integrasi notifikasi di `PortalNotification`, `PortalController`, `HandleInertiaRequests`, `StNotice`, template email portal, pusat notifikasi dan pustaka polling.
- UI di `resources/js/pages/St*`, `resources/js/pages/Public/St*`, halaman identitas, katalog navigasi, carousel dan ikon layanan. Perender di `scripts/st-pdf.py`, dependensi container di `Dockerfile`.
- Verifikasi di `tests/Unit/StReminderPolicyTest.php`, `tests/Feature/StWorkflowTest.php`, `tests/Concurrency/StConcurrencyTest.php`, `tests/Support/st-worker.php`, `tests/pdf/test_st_pdf.py`, dan pembaruan regresi layanan publik.

Aktivasi menunggu master pegawai, data dua akun SPV asli, penunjukan per mekanik, kalender cabang, HTTPS dan pengirim email yang disahkan. Uji penerimaan email aktual, build image produksi, cetak fisik, dan UAT lapangan masih terbuka. Pengujian mencatat simulasi tindakan eksternal oleh Cashier pada lingkungan QA. [Panduan operasional ST](26-pengajuan-surat-tugas.md)

## Preview manual dan pengujian HTTP lokal

[Preview manual 8096](http://127.0.0.1:8096/public/services/surat-tugas) memakai `ut_portal_st_local`. QA browser pada 8097 memakai `ut_portal_st_browser`. Regresi memakai `ut_portal_test` pada cluster Surat Tugas yang hanya menerima koneksi `127.0.0.1:55441`. Pemeriksaan manual mencakup health, halaman pemohon, OTP simulasi yang membuka jalur SPV → SDH → ADH, dan login Cashier menuju daftar kosong. Delapan akun portal dan lima contoh pemohon tersedia. Pada pemeriksaan terakhir, database manual memiliki nol pengajuan dan scheduler menjalankan pengingat. [Panduan mencoba](st-local-runbook.md) · [Bukti smoke](../.runtime/st-local/manual/smoke.json) · [Bukti runtime](../.runtime/st-local/manual/runtime-proof.json).

| Pemeriksaan | Hasil aktual |
| --- | --- |
| Alur lintas peran | Chromium dan WebKit masing-masing lulus satu rangkaian lengkap. Jalurnya SPV A → SDH → ADH, PDH → ADH, ADH, dan BM → ADH. Seluruhnya berlanjut ke pemrosesan ST, kas keluar, dan status administrasi selesai. Kedua mesin juga menguji penolakan oleh SPV B, pelacakan dari sesi terpisah, pergantian tahap melalui polling, serta pembatasan akses approver dan pemohon. |
| Pengajuan perbaikan | Identitas pemohon mempertahankan referensi pengajuan awal ketika verifikasi ulang diperlukan. Regresi PostgreSQL mengonfirmasi `previous_id` tersimpan, dan pengajuan awal tetap berstatus ditolak. |
| PDF melalui HTTP | Delapan PDF yang diambil dari Cashier sah memiliki satu halaman A6 dengan MediaBox 297,36 × 421,20 pt. Teks approval mengikuti urutan setiap jalur. Uji juga mencakup unduhan melalui browser, tampilan inline, rincian kosong, nilai nol, estimasi kasar, dan larangan mengunduh sebelum approval akhir. |
| Backend dan build | PHPUnit lulus 212 tes dan 2.521 assertions pada PostgreSQL, termasuk konkurensi, pengingat dengan waktu terkendali, dan verifikasi ulang. TypeScript, 11 tes frontend, Pint, PHP lint, tes renderer PDF, dan pemeriksaan graph build lulus. |

Percobaan awal browser sempat mencapai batas waktu saat beberapa tab memantau status. Pada uji akhir, tab yang sedang tidak dipakai dijeda dan suite dijalankan bergantian. Bukti akhir memakai permintaan HTTP ke server lokal, data fiktif, OTP simulasi, dan konfirmasi eksternal oleh Cashier di portal. Verifikasi fisik dan aktivitas sistem eksternal masih menunggu UAT serta SOP. [Chromium](../.runtime/st-local/browser/chromium-results.json) · [WebKit](../.runtime/st-local/browser/webkit-results.json) · [Pemeriksaan PDF](../.runtime/st-local/browser/pdf-proof.json) · [PHPUnit](../.runtime/st-local/backend/phpunit-result.log).

## Tautan Surat Tugas dari localhost 8000

Sebelum perbaikan, kedua port meminta komponen `Public/StEntry`. Build yang dipakai 8000 belum memuat komponen tersebut, sehingga browser menampilkan pesan gagal meski HTTP 200. Build 8096 membuka halaman yang sama. [Bukti sebelum](../.runtime/st-local/8000-entry-before.json).

Router pengembangan mengalihkan GET dan HEAD pada tautan masuk Surat Tugas dari prepilot loopback 8000 apabila komponen belum tersedia dan health pada 8096 mengonfirmasi preview manual. Uji HTTP membuktikan respons 302 untuk tautan langsung, 409 dengan lokasi baru untuk Inertia, serta pengecualian untuk host lain. Chromium dan WebKit membuka layanan dari pencarian 8000 sampai formulir identitas 8096. Simulasi preview tidak aktif memberi 503 dengan penjelasan khusus. PHP lint dan Pint lulus. Paket halaman prepilot cocok dengan hash sebelum perbaikan. [HTTP](../.runtime/st-local/entry-bridge-rQrw5L/http.json) · [Browser](../.runtime/st-local/entry-bridge-rQrw5L/browser.json).

Indikator Surat Tugas pada carousel build lama dapat memilih kartu lain. Di Chromium, memilih kartu dengan panah keyboard lalu mengklik kartu tengah membuka preview 8096. [Bukti klik kartu](../.runtime/st-local/entry-bridge-rQrw5L/carousel.json).

## Penyelarasan nama petugas

Membaca nama tampilan fixture prepilot untuk ADH, BM, Cashier, PDH, SDH, dan Supervisor Service. Memperbarui `users.name` serta `st_people.name` pada enam akun `ST-LAB` dalam satu transaksi dengan enam catatan audit. Pemeriksaan hash sebelum dan sesudah cocok untuk kolom identitas, kredensial, hubungan, dan penugasan. Lima contoh pemohon menghasilkan urutan persetujuan yang diharapkan. Katalog manual dan pembuat fixture mencatat nama yang sama. [Hasil data](../.runtime/st-local/names-3cMNXE/result.json).

Login ADH pada Chromium menampilkan **Ega**. Tinjauan mekanik setelah kode simulasi menampilkan **SPV · Eko Purnomo**, **SDH · Aditya Wibowo**, lalu **ADH · Ega**. Pemeriksaan browser berhenti pada tinjauan. PHP lint dan Pint lulus. [Bukti browser](../.runtime/st-local/names-3cMNXE/browser.json).

## Integrasi prepilot port 8000

Cadangan prepilot terenkripsi lulus pemulihan pada database terpisah dengan 26 akun dan 18 berkas. Salinan QA dari hasil pemulihan menerima migrasi `000014` serta sembilan identitas Surat Tugas yang terikat pada akun prepilot. Data QA memakai email simulasi dan kanal pengiriman dimatikan. [Laporan cadangan](../.runtime/prepilot-adm/backups/ut_portal_prepilot_adm-1795660593542/report.json).

Chromium menjalankan pengajuan Wahyu dari beranda sampai pelacakan akhir menggunakan salinan data prepilot. Persetujuan memakai `supervisor.demo`, `sdh.demo`, dan `adh.demo`. `cashier.demo` memantau permohonan sejak menunggu persetujuan, membuka cetak dan unduh PDF setelah keputusan final, lalu mencatat pemrosesan dan kas keluar. PDF A6 memuat referensi, nama pemohon dan ketiga petugas, serta Rp500.000. Uji frontend 11 kasus, TypeScript, build, dan pemeriksaan graph lulus. [Alur](../.runtime/prepilot-adm/st-8000-SDuwhU/qa-result.json) · [PDF](../.runtime/prepilot-adm/st-8000-SDuwhU/qa-pdf.json).

Aktivasi lokal 8000 memakai migrasi dan master yang sama. Sidik data dari enam tabel, termasuk akun dan data modul lama, cocok sebelum dan setelah aktivasi. Browser menguji kartu publik hingga form identitas, login `adh.demo` hingga **Persetujuan Surat Tugas**, dan login `cashier.demo` hingga **Pemantauan Surat Tugas**. Seluruh navigasi tersebut berada pada 8000. Transaksi kas keluar pada salinan menjadi bukti uji otomatis, sedangkan sesi pengguna Jumat menjadi UAT. [Aktivasi](../.runtime/prepilot-adm/st-8000-SDuwhU/activated.json) · [Browser aktif](../.runtime/prepilot-adm/st-8000-SDuwhU/live-browser.json).
