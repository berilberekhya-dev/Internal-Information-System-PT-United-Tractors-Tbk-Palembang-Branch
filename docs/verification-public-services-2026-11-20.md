# Verifikasi layanan tanpa akun — 20 November 2026

## Hasil QA

| Pemeriksaan | Hasil |
| --- | --- |
| Backend PostgreSQL terpisah | 162 tes dan 2.180 asersi lulus. Cakupan baru meliputi OTP sekali pakai, kepemilikan antar-email, draft dan lampiran privat, tindak lanjut kasus, feedback, approval kendaraan, penolakan identitas di pos, serta keluar dan masuk kembali. |
| Regresi transaksi bersamaan | 11 tes dan 55 asersi lulus. |
| TypeScript, frontend, Pint, build | Typecheck dan Pint lulus. 11 tes frontend lulus. Build dan pemeriksaan graph lulus. |
| Browser QA | Chromium 3/3 dan WebKit 3/3. Cek delapan lebar dari 320 sampai 1.920px, landscape pendek, kontrol keyboard, pencarian, aset, pengajuan tiket dari dua sesi, lampiran temuan, komentar feedback, dan pembukaan form pemeriksaan kendaraan. |

Percobaan awal memerlukan perbaikan pada locale kosong, pemisahan penghitung pembatasan rute, dan rollback migrasi PostgreSQL. Satu percobaan WebKit bentrok dengan Chromium karena folder hasil dipakai bersamaan. Pengulangan dengan folder hasil terpisah lulus.

## Data prepilot

Backup terenkripsi disimpan di `.runtime/prepilot-adm/backups/ut_portal_prepilot_adm-1795140581150`. Pemulihan ke PostgreSQL terpisah memverifikasi jumlah record 31 tabel dan hash 15 file. Migrasi 000013 lulus pada salinan hasil pemulihan dan prepilot. Pada kedua lingkungan, jumlah record sebelum dan sesudah cocok untuk akun, surat, kendaraan, pengajuan kendaraan, kasus, feedback, lampiran, dan draft.

Aktif di localhost port 8000 dan Wi-Fi 192.168.100.50 port 8002. Chromium localhost merender halaman depan dan membuka identitas untuk simulasi. GET Wi-Fi untuk halaman depan, login, kesehatan, dan lima aset menghasilkan HTTP 200. PostgreSQL tetap terikat ke loopback.

## Penyempurnaan visual dan animasi

Gambar referensi berukuran 2.560 × 1.490. Pengukuran build terakhir memberi panel tengah pada x884, y389, dengan ukuran 791 × 807 piksel. Aset tiket, kendaraan, feedback, temuan, dan panel kuning berasal dari pengguna. Latar dan wordmark dirakit ulang. Panah, indikator layanan, dan **Cek pengajuan saya** tersedia di bawah kartu.

TypeScript, 11 tes frontend, build dan pemeriksaan graph lulus. Chromium lulus 6 tes. WebKit lulus 5 tes dan melewati satu tes yang menggunakan emulasi sentuh Chromium. Pengujian menelusuri posisi kartu keluar dan masuk pada beberapa frame, pergantian arah cepat, klik kartu samping, keyboard, drag mouse, mode Reduce Motion, dan pelepasan sapuan tanpa navigasi yang keliru. Pemeriksaan visual mencakup lebar 320–1.920 piksel dan gambar pada ukuran referensi. Kesegaran build dikonfirmasi lewat gerak kartu pada localhost dan GET aset final pada Wi-Fi. Pengujian sentuhan memakai emulasi, dengan perangkat fisik belum diperiksa.

Pengulangan pada database QA lama mencapai batas kirim kode email dan mendapat HTTP 429. Kedua browser lulus pengulangan pada database QA baru.

## Revisi jarak kartu, tema publik, dan intro login

Carousel merender satu kartu per layanan. Kartu memudar sebelum memutar melewati sisi belakang, dan kartu samping berskala 90% terhadap kartu aktif sebelum perspektif. Pemeriksaan setiap frame yang tersampel selama satu putaran penuh pada preview 8000 menemukan jarak minimum antarbatas panel dan ilustrasi 38,6 px pada lebar 1366, 23,2 px pada 820, 13,8 px pada 390, dan 11,4 px pada 320. Tombol panah keyboard bekerja tanpa memfokuskan kartu dahulu. Panah tetap mengedit teks di kolom pencarian. Semua titik terpusat dan tautan di bawahnya membuka pencarian pengajuan.

Konfigurasi pola latar yang sama digunakan pada beranda, identitas, formulir, dan detail layanan. Intro dimulai saat login berhasil, membuka URL tujuan semula, dan tidak diputar kembali setelah reload. Tampilan diam mengikuti Reduce Motion. Tetapan waktu adalah 3,65 detik dengan transisi akhir 0,36 detik di dalam durasi tersebut.

Backend QA lulus 162 tes dan 2.180 asersi. TypeScript, 11 tes frontend, Pint untuk berkas PHP yang diubah, build dan pemeriksaan graph lulus. Suite penuh browser lulus Chromium 9 dan WebKit 8 dengan satu tes sentuh khusus Chromium dilewati. Sesudah penyesuaian jarak terakhir, regresi terfokus lulus Chromium 7 dan WebKit 6 dengan pengecualian tes sentuh yang sama. Halaman dan aset build final di Wi-Fi port 8002 memberi HTTP 200. Sentuhan fisik masih menunggu uji perangkat.

## Intro halaman publik, menu HP, dan simulasi NRP

TypeScript, 11 tes frontend, build, serta pemeriksaan graph lulus. Backend PostgreSQL QA lulus 162 tes dan 2.180 asersi setelah perubahan controller. Pint untuk tiga berkas PHP yang diubah lulus. Kombinasi putaran awal dan uji ulang menutup 9 skenario Chromium dan 8 skenario WebKit. Skenario drag diagonal dengan CDP hanya dijalankan di Chromium. Uji ulang memperbaiki kesiapan tes saat intro masih aktif dan kasus Chromium tidak mengirim klik setelah drag sentuh. Skenario terakhir memastikan drag tidak membuka layanan dan ketukan berikutnya menuju identitas.

Tes intro memaksa kedua pilihan efek secara bergantian dan menahan respons halaman masuk. Bar tetap belum penuh sampai respons dilepas. Intro diputar pada muat ulang dan Sign In, lalu proses login sukses serta muat ulang autentikasi berjalan langsung. Pengukuran visual pada 1366 × 800, 390 × 844, dan 820 × 420 menemukan ukuran halaman sesuai viewport. Foto layar kedua efek dan tampilan desktop/HP disimpan sebagai bukti lokal. Pengujian browser mengirim kode simulasi untuk NRP `001234`, menyelesaikan verifikasi dan membuka tiket IT. Input Gmail pada HTTP lokal menampilkan petunjuk simulasi. Pengiriman asli belum diaktifkan. Build akhir memberi HTTP 200 untuk halaman depan, login, health, dan aset di localhost 8000 serta Wi-Fi 8002. Ketukan pada HP emulasi WebKit membuka identitas di preview localhost.

## Batas

Pengiriman email sungguhan memerlukan pengirim yang diotorisasi dan HTTPS. Bukti browser memakai otomasi desktop. Pemeriksaan kartu pegawai dan kendaraan fisik di pos serta uji peserta tetap menunggu sesi lapangan.
