# Sesi prepilot ADM di laptop

Data fiktif terpisah dari demo lama. Semua peserta memakai browser di Wi-Fi yang sama. Jangan memakai untuk izin operasional nyata; Q-001–014 tetap gate organisasi.

## Persiapan sekali
Jalankan runtime PostgreSQL lokal, lalu `node scripts/prepare-prepilot.mjs`. Database ut_portal_prepilot_adm/folder .runtime/prepilot-adm dibuat bila belum ada. Rerun mempertahankan akun/password/transaksi/feedback. Katalog lokal .runtime/prepilot-adm/credentials.txt memuat akun fiktif termasuk role sistem; jangan salin ke Markdown/Git. Superadmin/Developer wajib ganti password awal. Katalog menyimpan password awal, bukan password baru setelah diganti.

## Awal dan akhir sesi
1. `node scripts/prepilot-backup.mjs --mode prepilot --verify` sebelum sesi/migrasi/peralihan pertama; `--verify` membuktikan restore ke DB/folder baru tanpa menimpa aktif.
2. `scripts/office-review.ps1 -Start -Environment prepilot` memilih prepilot pada localhost8000 dan IP Wi-Fi8002. Worker/scheduler ikut lingkungan tersebut. Beri URL IP yang dilaporkan kepada peserta.
3. Tinjau health/login; pilih akun sesuai role pada katalog; jalankan panduan skenario. Catat feedback dengan kode skenario dan screenshot tanpa password/data sensitif.
4. `node scripts/prepilot-backup.mjs --mode prepilot` pada akhir sesi. Backup mencakup DB/lampiran/feedback, terenkripsi; key di .runtime/backup-keys terpisah dari folder arsip. Ini backup laptop, bukan off-server.
5. `scripts/office-review.ps1 -Stop` menutup hanya Wi-Fi; localhost tetap berjalan. `scripts/dev.ps1 -Stop` menghentikan web/worker/scheduler proyek; PostgreSQL tetap berjalan agar QA tidak terputus.

## Memilih demo lama kembali
`scripts/office-review.ps1 -Start -Environment demo` memilih ut_portal dan private demo lama. `scripts/dev.ps1 -Environment demo` untuk localhost saja. Cookie/config/storage berbeda; login ulang normal. Pemilihan tidak reset/seed/password change. Jika schema demo lama belum mengikuti aplikasi baru, migrasi additive hanya sesudah backup terverifikasi.

## Bukti dan akses
Semua pengguna login membaca laporan aktif/komentar/screenshot. Peserta tidak mengubah status. Superadmin/Developer menindaklanjuti dan mengekspor Markdown/CSV dari daftar feedback (filter berlaku). Pelapor edit saat Backlog; komentar terkirim tidak dihapus. Arsip mencabut akses peserta termasuk URL lampiran; restore memulihkan.

Tes otomatis hanya ut_portal_test/browser_* loopback8090; tidak memakai prepilot8000/8002. Semua hasil otomatis dan temuan audit berbeda dari signoff pegawai. iPhone Safari fisik/keyboard kamera/safearea harus dicatat oleh sesi pengguna nyata.

## Pemeriksaan restart/restore

Setelah `--verify`, laporan backup menyebut database `ut_portal_restore_*` dan folder `verified-private`. Utilitas `scripts/check-prepilot-snapshot.php` hanya menerima prepilot/restore lokal di loopback, memeriksa relasi feedback, referensi file, capability sistem, dan digest data tanpa menampilkan kredensial. Jalankan dengan environment sumber atau salinan environment yang menunjuk database/folder restore; jangan menyalin environment ke log. Opsi `--export` hanya pada sumber prepilot menyimpan ekspor melalui controller pengelola ke folder ignored `exports`, tanpa mengubah status atau password akun. Simpan kedua digest untuk pembandingan. Ini bukan pengganti backup off-server.

Jika laptop restart, jalankan perintah Start kembali. Peserta perlu berada pada jaringan yang dapat mengakses laptop host, dan laptop harus menyala. IP Wi-Fi bisa berubah; gunakan URL terbaru yang dilaporkan skrip. Pengujian dari host tidak membuktikan firewall/isolasi jaringan kantor mengizinkan laptop peserta.

## Hasil dan batas terbaru

[Verifikasi14Oktober](verification-adm-prepilot-2026-10-14.md) dan [matriks](pilot/prepilot-adm-scenarios.csv) memisahkan otomatis/manusia. Lima perbaikan ReadyforTest, performa Backlog. Pengguna menghentikan fokus performa karena limit. Runtime HTTP memakai OPcache bawaan jika tersedia; timestamp check tetap aktif. Tidak mengubah php.ini global. Untuk rollback cache proses berikutnya, set PORTAL_DISABLE_OPCACHE=true pada shell saat startup. Jangan melakukan benchmark/optimasi lagi tanpa permintaan pengguna.

## Pembaruan kredensial peserta — 2026-10-14

[DEC-051](decisions.md): password bersama24peserta diperbarui atas permintaan pengguna; gunakan katalog ignored terbaru. Sesi lama dicabut sehingga peserta harus login ulang. Kredensial sistem tetap terpisah. Jangan menjalankan ulang penggantian/seed pada sesi berikutnya.


## Sesi Wi-Fi 2026-10-16

Listener kembali aktif pada http://192.168.100.50:8002/login, localhost8000 tetap tersedia. Health/login publik200 dari host, PostgreSQL55432loopback. IP ini mengikuti Wi-Fi saat sesi dan dapat berubah. Keterjangkauan perangkat kantor lain belum diperiksa; peserta memakai jaringan yang dapat mengakses laptop dan laptop tetap menyala. Password fixture mengikuti DEC-054 tanpa perubahan.

## Surat keluar — aktivasi22Oktober2026
Register otomatis DEC-057 sudah dimigrasi additive000012 setelah backuprestore. Prepilot tanpa seed/reset akun/password. Riwayat nomor tidak dihapus atau didaur ulang. [Verifikasi](verification-outgoing-letter-register-2026-10-22.md). Data QA berada pada database browser/test terpisah; tidak memasukkan fixture hasil tes ke register aktif.

## Sesi Wi-Fi 2026-11-23

Skrip prepilot menyalakan kembali `127.0.0.1:8000` dan `192.168.100.50:8002`. Setelah PostgreSQL menyelesaikan recovery otomatis, GET `/`, `/login`, dan `/health` memberi HTTP 200 pada kedua alamat dari laptop host. PostgreSQL tetap mendengarkan di `127.0.0.1:55432`. Keterjangkauan dari perangkat lain belum diperiksa.
