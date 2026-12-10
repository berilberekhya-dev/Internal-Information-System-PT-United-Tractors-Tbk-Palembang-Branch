# Pengajuan Surat Tugas · ST-001

Untuk mencoba pengajuan publik dan alur Cashier dengan akun prepilot yang sudah ada pada localhost 8000, buka [panduan uji Surat Tugas](st-local-runbook.md).

## Temuan dan urutan implementasi

[V4](features/pengajuan-surat-tugas-spec-v4.md) merupakan sumber kebutuhan. Portal memakai Laravel, PostgreSQL, Inertia/React, sesi OTP dua jam, katalog navigasi bersama, notifikasi PostgreSQL dan scheduler per menit. Nama/NRP GuestApplicant merupakan pernyataan pemohon. Email akun yang dibuat melalui Pengguna & tim memakai domain internal pengganti. Peran SUPERVISOR, SDH, PDH, BM, ADH dan CASHIER sudah tersedia. Belum tersedia master terverifikasi untuk pemohon tanpa akun, otorisasi ST per cabang atau hubungan mekanik dengan SPV. Infrastruktur notifikasi portal menggunakan polling.

1. Tambahkan master terverifikasi yang dikelola operator, hubungan akun opsional dan rute eksplisit. Gunakan OTP publik yang sama dengan grant khusus ST.
2. Simpan snapshot, langkah berurutan, konfirmasi Cashier dan riwayat dalam transaksi PostgreSQL. Catat satu aliran pengingat per penugasan.
3. Gunakan carousel desktop dan ikon HP, kelompok pekerjaan/layanan portal, formulir tinjauan dan pelacakan terotorisasi.
4. Reproduksi scan A6 `form st.pdf` dengan perender teks server, dua kolom estimasi dan persetujuan tercatat.
5. Uji batas WIB dan konkurensi, akses, empat rute, dokumen, regresi dan tampilan pada lingkungan terisolasi.

## Layanan dan hak akses

- Layanan publik tersedia di `/public/services/surat-tugas`. `/public/st/new` memakai nama, NRP dan OTP ke email master. `/public/st/history` memakai OTP ke email yang sama dengan email snapshot pengajuan. Grant ST berlaku dua jam. Kebijakan alamat email mengikuti DEC-059.
- `/st/mine` dan `/st/new` tersedia melalui Layanan Untuk Saya untuk akun non-Cashier. Akun yang dipetakan oleh pengelola master memakai identitas terverifikasi yang sama dengan kanal publik.
- `/st/tasks` menyediakan kotak persetujuan berdasarkan penugasan serta pemantauan Cashier per cabang. Mutasi melalui `/st/tasks/{id}/decision` dan `/st/tasks/{id}/checkpoint`. PDF `/st/tasks/{id}/pdf/download` atau `/st/tasks/{id}/pdf/print` memerlukan Cashier cabang dan persetujuan akhir. UI mengikuti status database dengan polling Inertia 15 detik saat aktif.
- Kas keluar dicatat setelah pemrosesan eksternal, termasuk jika uang muka nol. Operator dapat mencatat tindakan yang benar-benar terjadi meski target keberangkatan sudah terlewat. Nominal kas keluar aktual, pengecualian kas keluar, dan delegasi ST memerlukan SOP yang disahkan. Portal mencatat tindakan manual Cashier.

## Master pegawai dan dua akun SPV

Siapkan dua identitas SPV Service yang berbeda dari master yang sah. Masing-masing memerlukan NRP asli, nama, email yang telah dicocokkan pengelola, cabang, departemen Service, dan akun portal aktif berperan `SUPERVISOR`. Gunakan **Pengguna & tim** untuk membuat akun yang belum ada dengan prosedur password awal dan penggantian saat login. Gunakan akun yang sudah ada jika NRP cocok. Lakukan pencocokan SDH, PDH, BM, ADH, dan Cashier per cabang dengan prosedur yang sama. Catatan pengajuan menyimpan nama pemohon dan rute saat diajukan. Perubahan master berlaku untuk pengajuan berikutnya.

Pengelola menyusun JSON privat dengan properti `people` berupa larik. Isi setiap entri sesuai tabel. Jalankan `php artisan portal:st-directory <berkas.json>` untuk validasi tanpa simpan, kemudian tambahkan `--apply` untuk pencatatan atomik dan audit. Simpan berkas data di luar Git.

| Properti | Isi |
| --- | --- |
| `nrp`, `name`, `email` | Identitas tunggal dari master yang telah divalidasi pengelola |
| `branch`, `department`, `active` | Kode cabang yang konsisten, departemen dan status boolean |
| `portal_nrp` | NRP akun portal yang cocok. Opsional bagi pemohon publik |
| `duty` | `SUPERVISOR`, `SDH`, `PDH`, `BM`, `ADH`, atau `CASHIER` untuk akun yang ditugaskan |
| `classification` | `Mekanik`, `Staff Part`, `Staff Adm`, atau `Business Consultant` bagi pemohon |
| `reports_to` | Objek kode tahap ke NRP pemberi persetujuan. Mekanik memerlukan tepat satu SPV yang ditunjuk, SDH dan ADH. Staff Part memerlukan PDH dan ADH. Staff Adm memerlukan ADH. Business Consultant memerlukan BM dan ADH |

## Pengingat dan operasional

| Konfigurasi | Nilai awal |
| --- | --- |
| Usia pengajuan | 1 kali per hari sampai 24 jam, 2 kali per hari mulai 24 jam, setiap 3 jam mulai 48 jam |
| Kedekatan keberangkatan WIB | H-6 atau lebih awal 1 kali, H-5/H-4 2 kali, H-3 sampai terlewat setiap 3 jam |
| Sebelum 72 jam | 08.00–17.00 WIB Senin–Jumat dengan slot kedua 16.00. Kalender ini bersifat sementara sampai jam cabang disahkan |
| Mulai 72 jam | 07.00–21.00 WIB setiap hari dengan slot kedua 17.00 |
| Cashier | Satu notifikasi masuk per pengajuan, lalu satu siklus dari persetujuan ADH dengan pengingat setiap 3 jam selama pekerjaan belum tuntas |

Gunakan `config/st.php` untuk hari kerja, tanggal libur, slot, target H-2 dan H-1 pukul 16.00, jeda dan kanal. Usia dihitung dari `submitted_at` saat pengajuan masuk. Jadwal memilih frekuensi tercepat. Status tugas mengikuti transaksi pada semua jam, dan scheduler menghitung ulang kelayakan pengiriman saat pekerjaan jatuh tempo. Baris `st_streams` menyimpan waktu berikutnya, waktu pemberitahuan dan nomor urut. `st_deliveries` menyimpan satu identitas per pemberitahuan, sedangkan `st_mail_attempts` mencatat percobaan pengiriman. Hasil SMTP yang tidak pasti masuk status `unknown` untuk ditinjau operator. Email lama yang superseded oleh pengingat baru tidak diputar ulang. Email Cashier saat ini dikirim per pengajuan.

Jalankan migrasi `2026_11_25_000014_create_st_workflow` pada lingkungan rilis yang disetujui. Operasikan scheduler Laravel yang menjalankan `portal:st-reminders` setiap menit dan gunakan cache bersama untuk rate limit serta mutex jika ada beberapa replika. Pengiriman email memakai pengirim publik yang disahkan. Set `PORTAL_PUBLIC_URL` ke URL HTTPS, `PORTAL_PUBLIC_MAIL_FROM`, `PORTAL_PUBLIC_SMTP_HOST`, `PORTAL_PUBLIC_SMTP_PORT`, `PORTAL_PUBLIC_SMTP_USER`, dan `PORTAL_PUBLIC_SMTP_PASSWORD`. Aktifkan `PORTAL_PUBLIC_MAIL_ENABLED` untuk OTP dan `ST_MAIL_ENABLED` untuk email siklus pengajuan setelah uji penerimaan. Gunakan cookie sesi HTTPS yang aman.

PDF memakai Python 3 dan ReportLab dengan font DejaVu Sans di container serta font Vera bawaan ReportLab sebagai cadangan. Dockerfile memasang dependensi produksi. Pada runtime eksisting, set `ST_PDF_PYTHON` bila perlu. Ukuran mengikuti MediaBox A6 scan asli. Tanggal Palembang mengikuti tanggal pengajuan dalam WIB. Teks persetujuan mencatat peran, tanggal keputusan WIB, dan nama pemberi persetujuan. Referensi portal adalah referensi permohonan.

## Implementasi dan verifikasi

Kode alur tersedia di `app/Services/St` dan model `St*`. Rute dan controller ST berada di `routes/st.php` serta `app/Http/Controllers/St*Controller.php`. Verifikasi menggunakan `GuestIdentityController`, notifikasi menggunakan `PortalNotification` dan template email portal. Halaman ST berada di `resources/js/pages`, termasuk pembungkus `Public/St*`. Ilustrasi orisinal hasil generasi disimpan sebagai WebP di `public/branding/services/surat-tugas.webp`. Perender ada di `scripts/st-pdf.py`. Bukti pengujian dan batas aktivasi tersedia dalam [laporan verifikasi ST](verification-surat-tugas-2026-11-25.md).
