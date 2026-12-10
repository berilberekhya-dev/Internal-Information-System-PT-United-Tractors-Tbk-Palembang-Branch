# Register nomor surat keluar — DEC-057

Disetujui pengguna 22 Oktober 2026. Implementasi terverifikasi dan aktif pada prepilot; [hasil serta batas](verification-outgoing-letter-register-2026-10-22.md). UAT/perangkat fisik belum.

## Keputusan pengguna
- Form, tabel, dan database sepenuhnya di portal. Referensi gambar/Google Form hanya kebutuhan; tanpa integrasi atau impor otomatis.
- Semua akun aktif mengajukan dan membaca milik sendiri. Secretary membaca seluruh data dan melakukan koreksi/pembatalan; ADH membaca seluruh data. BM/PDH/SDH/Superadmin/Developer tidak mendapat akses lintas akun pada modul ini.
- Pemilik adalah akun submit, terpisah dari nama pemohon yang diketik.
- Field wajib: nama pemohon (200), departemen ADM/PARTS/SERVICE/OTHERS, tujuan (1000), tanggal date picker, perihal (2000), jenis LUT/MEMO/SK/SP/SD.
- Panduan LUT eksternal, MEMO internal, SK Surat Keterangan, SP Surat Pemberitahuan, SD Surat Dukungan.
- Nomor JENIS/NOMOR/1300-A/TAHUN. Satu urutan lintas jenis/departemen per tahun tanggal surat. Surat pertama 1; setiap tahun punya urutan sendiri. Angka tanpa padding, tahun empat digit. Tidak ada approval.
- Koreksi Secretary dengan alasan dan revision. Jenis/nomor/tahun tetap; kesalahan jenis/tahun dibatalkan lalu dibuat baru. Batal menyimpan nomor/histori, tidak mendaur ulang nomor.

## Antarmuka
Layanan Bersama, sidebar, serta pintasan Secretary/ADH menuju daftar. Tambah register membuka halaman penuh; validasi sebelum dialog konfirmasi, POST setelah persetujuan pengguna, lalu daftar dengan nomor/salin/detail. Error/timeout mempertahankan isian dan kunci pengajuan. Tidak mengklaim autosave untuk form ini.
Daftar terbaru berdasarkan waktu submit; pencarian nomor/pemohon/perihal/tujuan, filter tahun/jenis/departemen/status, pagination25. Kolom waktu WIB/pemohon/departemen/tujuan/tanggal/perihal/jenis/nomor/status/aksi. Kartu di bawah760px area konten, metadata disclosure. Desktop table mempunyai scroller sendiri; scroll vertikal diteruskan.
Editor dan pembatalan langsung dari baris. Konflik menjaga snapshot/isian bahkan jika perubahan di perangkat lain mengeluarkan record dari filter; versi terbaru dimuat eksplisit. Dialog bersama dan guard DEC-056 dipertahankan.

## Penyimpanan/API
Migrasi additive000012: kolom nullable metadata baru, automatic_number defaultfalse, UUID/hash idempotensi privat, unik owner/key dan tahun/sequence, tabel letter_counters.
GET /letters/create sebelum route detail; POST /letters menerima form/key tanpa nomor klien. GET detail mendukung JSON terotorisasi untuk pemulihan editor; PATCH koreksi/POST void memeriksa revision dan role server.
Transaksi mengunci owner sebelum dedupe dan counter tahunan sebelum penerbitan. Nomor lama yang mengenali pola prefix/angka/1300-A/tahun dicadangkan dengan penghitung maksimum; seluruh record/histori lama tetap. Tidak menebak data pemohon lama atau mengimpor data contoh ke register aktif.
Capability manage_letters lama disimpan untuk kompatibilitas; akses modul ini mengikuti aturan eksplisit Secretary/ADH, termasuk pengecualian Superadmin.

## Verifikasi dan aktivasi
Backend PostgreSQL QA, concurrency, frontend/TS/Pint/build+graph, Chromium/WebKit. Matriks320/390/600/760/820 pendek/1024/1366 × ID/EN × dua tema × tiga ukuran font pada daftar/create/detail/editor. Perangkat fisik/UAT terpisah.
Backup terenkripsi dan restore terpisah sebelum migrasi prepilot. Akun/password/data lain dipertahankan; QA tetap loopback; LAN hanya publik untuk otomasi. Penomoran prepilot fiktif; nomor awal penggunaan resmi harus ditetapkan tersendiri.
