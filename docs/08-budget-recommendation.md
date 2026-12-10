# Rekomendasi pengajuan layanan

Tanggal pemeriksaan: 2 Oktober 2026, Asia/Jakarta. Status: usulan untuk tabel pengajuan, belum persetujuan pembelian/deployment. Pengguna menetapkan Codex US$20 per bulan akan diambil; layanan lainnya dipilih dari penyedia yang disebut dalam dokumen proposal.

Sumber: [proposal asli](sources/proposal-adm-instagram-v1.docx), [ekstraksi lengkap](sources/proposal-adm-instagram-original.md). Harga pada proposal merupakan estimasi 24 September 2026; harga di bawah diperiksa pada halaman resmi saat sesi ini. Isi proposal tidak mengganti keputusan bisnis terbaru.

## Tabel yang dapat dipakai untuk pengajuan

| No. | Kebutuhan | Pilihan | Biaya dasar per bulan (USD) | Dasar pemilihan dan catatan |
|---|---|---|---|---|
| 1 | Asisten pengembangan | Codex via ChatGPT Plus | 20 | Pilihan tetap dari pengguna; untuk pengembangan dan perbaikan kode. |
| 2 | Database dan penyimpanan foto | Supabase Pro, satu project Micro | Mulai 25 | PostgreSQL sesuai aplikasi; kuota database 8GB dan file storage 100GB. Satu Micro ditanggung kredit compute bawaan; tambahan project/compute/pemakaian menambah biaya. [Harga resmi](https://supabase.com/pricing). |
| 3 | Hosting aplikasi, worker dan scheduler | Railway Pro | Minimum 20 | Sesuai deployment Laravel dengan proses latar. Biaya pemakaian melampaui kredit US$20 ditagih tambahan; ini bukan tarif tetap untuk kapasitas tanpa batas. [Harga resmi](https://railway.com/pricing), [panduan Laravel](https://docs.railway.com/guides/laravel). |
| 4 | Auto-reply Instagram, bila ikut diajukan | Manychat Essential, pembayaran bulanan | 17 | Mulai dengan FAQ/keyword dan eskalasi ke manusia/sales, maksimal 250 kontak aktif bulanan dalam paket; lebihnya dikenai biaya. Paket/kelayakan akun bergantung wilayah. [Paket resmi](https://help.manychat.com/hc/en-us/articles/25800276116508-Essential-plan). |
| 5 | Alamat portal dan HTTPS | Subdomain resmi UT + konfigurasi HTTPS | Konfirmasi IT | Mengutamakan fasilitas/domain perusahaan yang sudah ada; tidak mengasumsikan biaya nol atau membeli domain baru. |
| 6 | Backup database dan foto terpisah | Fasilitas backup yang disetujui IT | Belum ditentukan | Wajib ada tujuan terpisah, key, operator, jadwal dan restore. Harga tidak diisi dengan tebakan. |
| 7 | Pemeliharaan setelah magang | PIC internal UT | Alokasi internal, konfirmasi | Pengawasan layanan, patch, backup dan pembaruan FAQ tetap diperlukan; biaya jasa eksternal belum termasuk. |

## Subtotal dan anggaran pengajuan

- Portal saja: Codex 20 + Supabase 25 + Railway 20 = minimum US$65/bulan, atau US$390 untuk enam bulan jika seluruhnya aktif selama enam bulan.
- Portal dan Instagram: tambah Essential 17 = minimum US$82/bulan, atau US$492 untuk enam bulan jika seluruhnya aktif selama enam bulan.
- Usulan pagu awal: US$80/bulan untuk portal, atau US$100/bulan jika Instagram ikut. Selisihnya cadangan pemakaian, bukan harga paket penyedia atau jaminan plafon tagihan. Evaluasi pemakaian staging sebelum mengunci anggaran.

Belum termasuk pajak, kurs/biaya kartu, setup awal, backup off-server, biaya domain/email jika diperlukan, pemakaian berlebih dan layanan AI/API tambahan. Pagu di atas tidak otomatis mencakup komponen yang belum mendapat harga. Operator perlu alert biaya; jangan menjadikan penghentian mendadak aplikasi sebagai satu-satunya kontrol anggaran.

Essential US$14/bulan di proposal adalah ekuivalen pembayaran tahunan US$168 di muka. Untuk masa kerja enam bulan, pembayaran bulanan US$17 menghasilkan US$102 untuk enam bulan tanpa komitmen setahun. Jika Instagram baru diaktifkan kemudian, biayanya mulai dihitung saat aktivasi. [Penjelasan tarif](https://help.manychat.com/hc/en-us/articles/25800276116508-Essential-plan).

## Alasan memilih kombinasi ini

Kode aktual memakai Laravel 13/PHP 8.4, PostgreSQL 17, queue dan scheduler; React berada dalam aplikasi Inertia. Railway mempunyai panduan deployment untuk pola app/worker/scheduler/database. Rekomendasi ini menggunakan Supabase sebagai satu-satunya database; tidak membeli database kedua di Railway.

Supabase dipilih supaya database terkelola dan foto berada dalam paket yang jelas. Template PostgreSQL Railway secara resmi dinyatakan unmanaged, sehingga memilih Railway saja juga berarti menanggung konfigurasi/pemeliharaan database. [Dokumentasi Railway](https://docs.railway.com/databases/postgresql).

Cloudflare Workers/Vercel tidak menjadi pilihan utama hosting portal saat ini: runtime serverless berbeda dari deployment PHP-FPM dan proses latar yang sudah dibuat. Vercel menyediakan opsi PHP komunitas, tetapi tidak berarti Compose saat ini dapat dipindah tanpa penyesuaian. Firebase Firestore pada proposal memerlukan perubahan dari model PostgreSQL sekarang. Neon tetap opsi PostgreSQL, tetapi kebutuhan penyimpanan foto masih harus dipenuhi tersendiri. Ini penilaian kecocokan proyek, bukan larangan kemampuan penyedia. [Runtime Workers](https://developers.cloudflare.com/workers/runtime-apis/), [runtime Vercel](https://vercel.com/docs/functions/runtimes).

Render tetap alternatif yang layak untuk container dan PostgreSQL; Railway dipilih sebagai satu opsi hosting untuk pengajuan ini, bukan mengajukan keduanya. Harga baris Railway/Render US$5–20 pada proposal tidak dapat dianggap mencakup seluruh aplikasi, proses latar, database, storage dan backup produksi.

## Batas Instagram dan koreksi dokumen

Manychat Free saat ini memiliki 25 kontak aktif per bulan dan empat otomasi aktif, sehingga cocok untuk mencoba flow kecil. Klaim 1.000 kontak pada proposal sudah tidak menjadi dasar pengajuan baru. [Free plan resmi](https://help.manychat.com/hc/en-us/articles/25800197498652-Free-plan).

Essential ditujukan untuk otomasi FAQ/keyword. AI percakapan yang lebih kompleks mengarah ke paket Pro, yang tidak dipilih pada tabel ini. Karena pengguna mengutamakan opsi dokumen, anggaran Essential tidak boleh diklaim sudah mencakup klasifikasi/percakapan generatif AI. Kebutuhan tersebut harus diajukan terpisah bila diwajibkan. [Batas Essential](https://help.manychat.com/hc/en-us/articles/25800276116508-Essential-plan).

## Persyaratan sebelum pembelian dan deployment

Rekomendasi lokasi awal: Singapore untuk app/database, hanya bila TI Head Office mengizinkan data disimpan di luar Indonesia. Kedua penyedia menawarkan Singapore; daftar region yang diperiksa tidak menawarkan Jakarta. Bila wajib Indonesia, gunakan jalur penyedia lokal/AWS-GCP Jakarta yang juga disebut proposal, dengan quotation terpisah. Tidak memilih harga baru tanpa spesifikasi. [Railway regions](https://docs.railway.com/deployments/regions), [Supabase regions](https://supabase.com/docs/guides/platform/regions).

Backup database Supabase tidak mencakup objek foto. Retensi backup bawaan Pro tujuh hari juga belum memenuhi target proyek 30 hari. Database dan foto tetap perlu backup terpisah dengan retensi 30 hari dan restore staging yang diuji. [Batas backup](https://supabase.com/docs/guides/platform/backups), [harga/retensi](https://supabase.com/pricing).

Akun layanan menggunakan email/kepemilikan perusahaan, PIC minimal developer+IT untuk handover, dengan hak sesuai peran. Domain, lokasi data, operator dan tujuan backup mengikuti keputusan IT perusahaan, bukan diasumsikan sudah disetujui.

Belum ada pembelian, akun layanan baru atau deployment. Kode saat ini menyimpan foto di disk local secara eksplisit; integrasi Supabase Storage privat perlu perubahan adapter/upload/download/cleanup dan pengujian otorisasi. Deployment Railway juga perlu penyesuaian start/health/DNS/proses; Docker Compose lokal tidak langsung menjadi konfigurasi Railway. Login/role tetap ditangani Laravel. Load/restore lokal yang lulus belum membuktikan kapasitas, latensi atau recovery konfigurasi cloud yang direkomendasikan.
## Arah pengguna — development dahulu

Pengguna ingin berlangganan Codex dahulu dan menunda layanan lain sampai pilot pertama. Untuk development dan pengujian lokal, layanan cloud berbayar belum diperlukan: aplikasi, PostgreSQL, file foto, worker dan scheduler tersedia di lingkungan lokal yang sudah disiapkan.

Tabel biaya di atas tetap menjadi referensi calon pengajuan, bukan daftar pembelian sekarang. Anggaran langganan development saat ini hanya Codex US$20/bulan sesuai pilihan pengguna. Railway, Supabase dan Manychat ditunda; tidak ada perubahan kode, data atau deployment.

Sebelum pilot pertama dipakai pegawai melalui perangkat masing-masing, tentukan server dan akses jaringan yang tersedia selama jam operasional. Server internal yang disediakan IT dapat digunakan tanpa membeli langganan cloud baru. Tetap siapkan akses aman, data/P2H yang disahkan, backup dan operator. Laptop localhost saat ini merupakan lingkungan development; kebutuhan pilot nyata ditinjau tersendiri.
