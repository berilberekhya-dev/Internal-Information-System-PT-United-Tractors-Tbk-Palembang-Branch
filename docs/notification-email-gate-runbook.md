# Email uji dan pos — DEC-053

## Gmail

Akun pengirim pupalembang2023@gmail.com harus memiliki verifikasi dua langkah dan App Password. [Panduan Google](https://support.google.com/mail/answer/185833). Jangan mengirim password lewat chat atau menyimpan pada Markdown/Git. Jika App Password tidak tersedia, email tetap nonaktif; OAuth/pengirim organisasi perlu keputusan lanjut.

Dari PowerShell existing pada root, isi prompt tersembunyi:

~~~powershell
.\scripts\setup-notification-email.ps1 -Enable -PortalUrl 'http://192.168.100.186:8002'
~~~

Skrip menulis hanya konfigurasi prepilot ignored, menetapkan batas aktivasi saat ini; restart seluruh runtime prepilot diperlukan. Tanpa -Enable kredensial disiapkan dengan kanal nonaktif. -Disable menonaktifkan. Jangan mengubah ExecutionPolicy. Port/URL Wi-Fi mengikuti jaringan yang dipakai; tautan lokal tidak dapat dibuka dari luar jaringan tersebut.

Antrean hanya notifikasi baru akun it_officer.demo/IT_OFFICER menuju alamat uji yang disetujui. Superadmin melihat /admin/email-deliveries. Accepted hanya penerimaan SMTP, bukan bukti inbox/read. Unknown tidak diulang otomatis; pemeriksa memastikan pesan belum dikirim sebelum manual retry beralasan. Email tidak membawa lampiran privat/kode pos. Pengiriman nyata/Outlook belum diverifikasi tanpa credential.

## Pos

Superadmin membuka /admin/gate, membuat petugas dengan PIN enam digit dan perangkat (kode aktivasi10menit sekali pakai). Buka /gate pada browser pos lalu pasangkan. Masukkan PIN petugas pada awal shift. Perangkat/shift mempunyai identitas terpisah dari akun portal,12jam maksimum/15menit tidak aktif. Reset/nonaktif/revoke mencabut shift.

Konfirmasi posisi awal melalui pemeriksaan fisik; default unknown tidak dapat dipakai keluar. Peminjam membuka Bukti izin keluar dari detail pengajuan sendiri. Petugas scanQR/kode90detik, cocokkan plat/pengemudi, lalu konfirmasi keluar. Catat masuk saat kendaraan benar-benar kembali. Tanggung jawab tetap pada peminjam sampai approval berikutnya. Keluar berulang pada hari WIB sama memerlukan kode baru; setelah midnight pemeriksaan/approval hari baru.

Koreksi posisi dan pencabutan izin beralasan, histori asli tidak ditimpa. Tidak ada force-exit ketika offline/status stale. Kamera membutuhkan dukungan browser/konteks aman; input kode manual tersedia. Operasional menunggu HTTPS tepercaya/SOP/perangkat/petugas/posisi. HTTP LAN hanya simulasi. Uji fisik/UAT dan perilaku OS/Outlook bukan hasil emulasi.


## Status terverifikasi 2026-10-16

Email masih nonaktif; App Password belum tersedia dan tidak ada email nyata dikirim. Password login Gmail biasa tidak digunakan. Pemilik akun membuka Google Security, mengaktifkan verifikasi dua langkah bila diperlukan, lalu membuat App Password bernama Portal UT Palembang melalui [halaman Google](https://myaccount.google.com/apppasswords). Masukkan hanya pada prompt lokal skrip di atas. Jika opsi tidak tersedia, berhenti pada kanal nonaktif dan tentukan OAuth/pengirim organisasi kemudian. Tanpa -PortalUrl, skrip memakai URL email yang sudah dikonfigurasi atau APP_URL; periksa alamat yang ditampilkan sebelum memasukkan kode.

Preview aktif pada localhost8000 dan LAN192.168.100.186:8002. Alamat ini milik Ethernet yang aktif saat pemeriksaan, bukan jaminan IP tetap. Wi-Fi saat pemeriksaan tidak terhubung. Tidak ada petugas/perangkat/posisi fisik yang diprovisikan pada prepilot; Superadmin harus menyiapkannya setelah pemeriksaan nyata. Jangan memasukkan PIN/kode aktivasi ke laporan feedback atau dokumentasi.

Demo lama tidak dimigrasi DEC-053. Pemilihan demo melalui runtime kini berhenti dengan pesan kompatibilitas sebelum menghentikan prepilot apabila schema baru belum ada; perubahan demo memerlukan otorisasi terpisah. [Hasil dan batas pengujian](verification-notifications-letters-gate-2026-10-16.md).
