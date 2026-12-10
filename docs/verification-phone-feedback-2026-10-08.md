# Verifikasi feedback HP — 2026-10-08

Implementasi [rencana18](18-phone-feedback-plan.md)/DEC-048, terkait RESP-001–004, VEH-004/010, FIND-002/004–006 dan IT-002. Semua mutasi pengujian memakai PostgreSQL `ut_portal_test` atau QA `ut_portal_browser_1791338611461` di port8090. Database demo/akun/password tidak direset atau di-seed ulang; tidak ada migrasi.

## Hasil akhir

| Pemeriksaan | Hasil |
|---|---|
| TypeScript, frontend, Vite | `npm run check` lulus;11tesfrontend, termasuk UUID v4 tanpa randomUUID |
| PostgreSQL PortalTest/DraftTest/UiPreferencesTest |53tes/589assertions lulus |
| Browser feedback |8/8 lulus pada build akhir; `work/browser-phone-feedback.json` |
| Browser regresi |7/7 lulus; `work/browser-windows.json`; jenis perangkat IT, resume foto/draft, konflik dua tab/salinan, offline guard/retry, consent kendaraan tidak dipulihkan, Back, scroll wheel |
| Preview |8000 dan listener LAN8002: health/login/appJS/keduaCSS HTTP200, HTML merujuk build akhir |
| Binding |PostgreSQL127.0.0.1:55432; web8000 loopback, web8002 tetap pada IP Wi-Fi yang sebelumnya diotorisasi |

Delapan skenario feedback memeriksa pengajuan mobil bersama dari HTTP tidak aman dengan randomUUID tidak tersedia; fallback foto; kunci pengajuan stabil selama resize/reload/resume; ADH→IT→hasil tanpa foto→verifikasi; kegagalan koneksi/retry; action error server tidak tertimpa; hasil IT dengan foto; PIC sama no-op/penggantian nyata; modal/fokus/scroll; validasi keterangan/timeout30detik/klik ganda/guard navigasi sebenarnya; fallback render; dan penolakan hasil temuan tanpa foto. Delapan tes tersebut lulus dalam satu run akhir, regresi tujuh tes dalam run terpisah.

Modal diuji320/390/430/768/1366px, light/dark dan id/en:52pembukaan modal Akun/Notifikasi/Alihkan tim. Lebar sesuai min(580,viewport−24), tanpa overflow horizontal, Escape/fokus kembali/scroll unlock lulus. Rotasi390×400→430×844 mempertahankan alasan pengalihan. Visual viewport keyboard400px disimulasikan dan tombol tutup tetap tersedia. Geometry dipusatkan di adaptive.css; animasi transform dialog yang bertabrakan dihapus. Tema/bahasa tetap hanyaSettings.

## Pemeriksaan visual

Gambar berasal dari fixture fiktif QA, tanpa kredensial. Modal telah ditinjau: gutter12px, teks/input terbaca, tombol terjangkau, isi Notifikasi panjang dibatasi viewport.

- [Akun terang](evidence/phone-feedback-2026-10-08/phone-feedback-account-light.png)
- [Notifikasi gelap](evidence/phone-feedback-2026-10-08/phone-feedback-notifications-dark.png)
- [Alihkan tim terang](evidence/phone-feedback-2026-10-08/phone-feedback-transfer-light.png)

## Percobaan awal dan batas

- Tes backend awal44/45 gagal karena tes memilih event pertama dari relasi yang sudah orderBy ascending; query tes diperbaiki memakai reorder desc. Implementasi kemudian lulus45/45 dan run akhir gabungan53/53.
- Run browser awal2/5: proxy HTTP IP tidak meneruskan redirect, fixture IT hanya satu anggota, dan locator notifikasi ambigu. Fixture pergantian PIC menggunakan tim GA yang memang memiliki dua anggota. Locator dibatasi header/bottomnav sesuai viewport.
- Run berikut4/5 dan retry kendaraan gagal karena proxy berbasis intercept merusak byte multipart sehingga backend menolak gambar. Ini kegagalan transport tes; proxy tersebut dihapus.
- Peninjauan otomatis menolak listener QA tambahan pada Wi-Fi karena potensi paparan cookie/kredensial/data QA. Tidak dijalankan. Alternatif memakai hostname `qa-http.test` yang dipetakan Chromium ke127.0.0.1:8090; tidak membuka port QA ke jaringan. Browser mengonfirmasi secure=false/randomUUID=undefined, lalu mengirim lampiran asli lewat koneksi loopback langsung. Ini simulasi kondisi keamanan HTTP, bukan uji jaringan HP fisik.
- Percobaan render failure awal tidak memicu error karena ada kunci draft tersimpan. Tes diganti dengan props kendaraan invalid yang sengaja disuntikkan, lalu fallback/akses beranda lulus. Riwayat percobaan tidak dianggap run lulus tunggal.
- Chromium tersedia. Firefox/WebKit belum terpasang; tidak dijalankan. iPhone fisik setelah perubahan, keyboard Safari sebenarnya, safe area perangkat dan pinch zoom asli masih memerlukan percobaan pengguna. Feedback iPhone sebelumnya membuktikan pengguna berhasil mengakses dan membuat tiket, tetapi bukan verifikasi build ini.

Build akhir: `app-BlJdUJBe.js`, `app-DM4d8Syt.css`, `app-TIgpx7WL.css`. Windows8000/8002 memakai file yang sama; reload halaman diperlukan untuk tab yang masih membawa modul lama. Docker8080 tidak diperbarui. Tidak ada deployment eksternal atau perubahan firewall.


## Koreksi tinggi isi modal Safari — 2026-10-08, setelah feedback gambar

Pengguna melaporkan modal Alihkan tim masih terpotong di iPhone: lebarnya benar, tetapi body hanya menampilkan bagian kecil pilihan tim di antara heading/footer. Hasil Chromium sebelumnya tidak cukup untuk memverifikasi tinggi isi di Safari. `.modal-body` sebelumnya memakai flex:1 (basis0%). Kini geometry memakai flex:0 1 auto agar tinggi intrinsik isi dipertahankan; heading/footer tetap tidak menyusut dan body dapat menyusut/scroll ketika viewport pendek/keyboard muncul. Fokus kembali memakai pemicu klik yang sebenarnya, karena WebKit tidak selalu memfokuskan button saat pointer click.

Runtime WebKit26.6/v2359 diunduh ke .runtime/playwright (ignored), bukan aplikasi terpasang/deployment. Baseline CSS pada WebKit terbaru tidak mereproduksi collapse pada screenshot iPhone; workaround basis auto mengatasi ketergantungan pada basis persen tanpa mengklaim root cause terkonfirmasi pada versi Safari perangkat. Tes WebKit pertama mengungkap kegagalan fokus pemicu, diperbaiki sebelum rerun.

Verifikasi akhir koreksi: npmcheck/typecheck11frontend/build lulus; WebKit1/1 (empat ukuran320/390/430/768, kedua field sepenuhnya di dalam body tanpa scroll pada layar cukup, akun/notifikasi panjang, landscape/rotasi/visual viewport keyboard/fokus/scroll unlock), Chromium3/3 (tes tinggi sama, matrix52modal id/en/light/dark, scrollwheel). Mutasi hanya QA8090; tidak ada perubahan backend/schema/database aplikasi dan tes backend53/589 sebelumnya tidak diulang untuk koreksi CSS/fokus ini. [Gambar WebKit yang ditinjau](evidence/phone-feedback-2026-10-08/modal-content-height-webkit.png) memperlihatkan kedua field utuh. WebKit otomatis bukan Safari iPhone fisik; pengguna masih perlu mencoba ulang di perangkat.

Preview8000/8002 login/appJS/keduaCSS200 dan HTML merujuk build baru: app-246V9ehI.js, app-DEQpHvBO.css, app-BgSj_N_Y.css. Tidak ada perubahan akun/password/reset/reseed/firewall/listener baru. Firefox tetap tidak tersedia. Klaim WebKit tidak tersedia di bagian sebelumnya berlaku untuk run sebelum koreksi ini.
