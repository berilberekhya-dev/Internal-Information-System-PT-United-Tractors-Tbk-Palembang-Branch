# Portal Operasional Internal UT Palembang

**Konteks proyek per 3 Desember 2026.** Portal ini dikembangkan oleh Beril Berekhya dalam kegiatan magang di United Tractors Cabang Palembang. Fokus awalnya adalah pekerjaan administrasi dan operasional cabang yang melibatkan beberapa orang atau tim. Aplikasi sudah tersedia dalam lingkungan uji lokal dengan data fiktif. Penggunaan rutin dengan data cabang masih memerlukan validasi pengguna dan prosedur kerja.

## Latar belakang dan tujuan

Pekerjaan di cabang sering berpindah tangan. Pegawai yang melaporkan printer rusak perlu tahu siapa yang menanganinya dan kapan ia perlu mencoba hasil perbaikan. Peminjam kendaraan membutuhkan keputusan dari pemberi izin, sedangkan satpam perlu memastikan izin itu cocok dengan kendaraan dan orang yang tiba di pos. ADH membutuhkan gambaran pekerjaan yang masih terbuka dan cara untuk memeriksa rinciannya.

Portal menyatukan pengajuan, penugasan, bukti, keputusan, dan riwayat yang berkaitan dengan satu pekerjaan. Pemohon dapat mengikuti pengajuan miliknya. Petugas dapat melihat hal yang menunggu tindakan mereka. Pimpinan dapat membuka rincian dari ringkasan cabang. Kemudahan pelacakan merupakan tujuan proyek. Waktu yang dihemat dan tingkat pemakaian oleh pegawai belum diukur.

## Siapa yang memakai portal

| Pengguna | Pekerjaan di portal |
|---|---|
| Pegawai atau pemohon | Mengajukan kebutuhan, melaporkan masalah, mengikuti status, dan memeriksa hasil penanganan laporannya. |
| Tim IT | Menangani tiket perangkat, menunjuk petugas, mengelola data aset, memeriksa perbedaan pengguna perangkat, dan memantau pemeriksaan berkala. |
| Tim GA, Maintenance, atau K3 | Menerima temuan sesuai tim tujuan, membagi tugas, dan melaporkan hasil penanganan beserta bukti. Pengelola kendaraan yang diberi akses juga merawat data unit dan penunjukan pemberi izin. |
| Secretary | Mengelola register nomor surat keluar, mengoreksi atau membatalkan catatan dengan alasan, serta mengelola informasi cabang, pelatihan, dan pencapaian. |
| Cashier | Memantau Surat Tugas cabang yang telah disetujui, mengambil formulir, lalu mencatat pemrosesan surat dan konfirmasi kas keluar. |
| ADH (Administration Department Head) | Memantau pekerjaan cabang melalui dashboard, membaca seluruh register surat keluar, dan memberi keputusan atas pengajuan yang memang menjadi bagiannya. |
| Pemberi persetujuan | Memeriksa pengajuan yang ditugaskan. Untuk kendaraan, penugasan mengikuti unit. Untuk perjalanan dinas, urutannya mengikuti kategori pegawai dan hubungan atasan yang terdaftar. |
| Security atau satpam | Memeriksa izin kendaraan yang berlaku, mencocokkannya dengan kondisi di pos, dan mencatat lintasan kendaraan. |
| Pengelola sistem | Mengelola akun, tim, hak akses, dan data sesuai kewenangan. Superadmin mengelola akun sistem. Developer dan Superadmin dapat menindaklanjuti feedback. Keputusan bisnis tetap memerlukan penugasan terkait. |

Seorang pegawai bisa memegang lebih dari satu tanggung jawab. Sebagai contoh, IT Officer dapat menangani tiket milik tim sekaligus membuat pengajuan pribadi. Hak membaca ringkasan cabang, mengubah data, menyetujui kendaraan, dan menutup laporan diberikan secara terpisah.

## Tiga cara mengakses layanan

**Halaman depan.** Lima layanan tersedia tanpa akun portal: Tiket Pengaduan IT, Temuan di Lapangan, Pinjam Kendaraan, Feedback & Bug, dan Pengajuan Surat Tugas. Pemohon mengisi nama, nomor registrasi pegawai (NRP), serta email. Kode verifikasi membuktikan akses ke alamat email tersebut. Pemohon dapat melacak pengajuan publik miliknya dengan alamat yang sama. Untuk Surat Tugas, identitas juga harus cocok dengan daftar pegawai yang telah disiapkan. Kode email tidak memberikan akses ke akun internal. Istilah *publik* di proyek ini mengacu pada akses tanpa login akun pegawai. Lingkungan uji berjalan secara lokal.

**Ruang kerja internal.** Petugas masuk menggunakan akun portal. Beranda mengutamakan tindakan yang menunggu, lalu menyediakan pintasan sesuai pekerjaan, draf yang tersimpan, pengajuan pribadi, layanan bersama, dan informasi cabang. Menu mengikuti tugas atau kewenangan pengguna. Pengajuan yang masuk dari halaman depan diterima oleh tim internal di portal yang sama.

**Pos kendaraan.** Perangkat pos dipasangkan oleh pengelola. Petugas menggunakan PIN pribadinya untuk memulai shift pada perangkat tersebut. Identitas perangkat dan petugas tersimpan saat kendaraan diperiksa. Akses pos terbatas pada pemeriksaan izin dan pencatatan lintasan.

## Layanan dan alur kerja

### Tiket Pengaduan IT dan Temuan di Lapangan

Tiket IT mencatat gangguan pada perangkat, seperti printer, laptop, atau monitor. Pegawai memilih jenis perangkat dan menjelaskan masalahnya. Ia tetap bisa melapor ketika perangkat belum terhubung dengan daftar aset. Temuan lapangan mencatat kondisi yang membutuhkan tindakan tim terkait. Pelapor menyertakan foto, deskripsi, lokasi, dan tim tujuan.

Tim penerima menunjuk penanggung jawab atau PIC. Pekerjaan dapat dialihkan ke tim atau PIC lain, dan pergantiannya masuk riwayat. Petugas mengirim keterangan hasil. Foto hasil bersifat opsional untuk tiket IT dan wajib untuk temuan lapangan. Pada tahap ini statusnya masih menunggu verifikasi. Pelapor mencoba atau memeriksa hasilnya. Jika menerima, laporan ditutup. Jika masalah masih ada, pelapor memberi alasan dan petugas dapat melanjutkan pekerjaan pada laporan yang sama.

### Peminjaman kendaraan bersama dan pemeriksaan pos

Portal menangani pemakaian kendaraan bersama cabang. Kendaraan dinas yang melekat pada seseorang (*holder*) diurus melalui komunikasi pribadi. Riwayat lamanya tetap tersimpan. Layanan kendaraan berkaitan dengan pemakaian dan pemeriksaan pada hari berjalan, tanpa fungsi reservasi untuk tanggal mendatang.

1. Peminjam memilih unit. Untuk pemakaian sah pertama unit pada hari WIB tersebut, portal meminta pemeriksaan harian kendaraan (P2H) lengkap. Pemakaian berikutnya dapat memakai pemeriksaan ringkas. Peminjam menyertakan foto, mengisi kondisi kendaraan dan kebugarannya, lalu menyatakan kebenaran isian. Kondisi tidak layak menahan pengajuan.
2. Pemberi izin yang ditunjuk untuk unit tersebut memeriksa rincian dan foto, lalu menyetujui atau menolak. Setelah disetujui, peminjam dapat membuka bukti izin berupa QR atau kode singkat yang berlaku 90 detik.
3. Di pos, petugas memeriksa kode melalui perangkat terdaftar. Portal mengecek izin terkini. Satpam mencocokkan plat dan identitas pengemudi dengan peminjam, lalu mengonfirmasi keberangkatan. Kode yang sudah dipakai atau kedaluwarsa ditolak. Jika koneksi terputus, keberangkatan belum dapat diverifikasi.
4. Ketika kendaraan masuk kembali, satpam mencatat kedatangannya. Peminjam yang sama boleh keluar lagi pada hari WIB yang sama jika izin masih sah, dengan kode baru. Pemeriksaan harian berikutnya mengikuti pergantian tanggal WIB.

Posisi fisik dan tanggung jawab peminjam dicatat terpisah. Kendaraan bisa sudah berada di dalam kompleks sementara tanggung jawab masih tercatat pada peminjam terakhir. Tanggung jawab berpindah saat persetujuan berikutnya. Kendaraan yang masih tercatat di luar tidak dapat dialihkan kepada peminjam baru. Catatan portal membuktikan tindakan yang dicatat petugas. Kepastian kendaraan benar-benar melintas tetap bergantung pada pemeriksaan fisik di pos.

### Register nomor surat keluar

Layanan internal ini tersedia bagi semua pegawai yang sudah masuk. Pemohon mengisi nama, departemen, tujuan, tanggal, perihal, dan jenis surat, lalu mengonfirmasi pendaftaran. Portal langsung menerbitkan nomor. Pilihan departemen adalah ADM, PARTS, SERVICE, dan OTHERS. Pilihan jenis surat adalah LUT (eksternal), MEMO (internal), SK (Surat Keterangan), SP (Surat Pemberitahuan), dan SD (Surat Dukungan).

Formatnya `JENIS/NOMOR/1300-A/TAHUN`. Sebagai contoh, setelah `LUT/1/1300-A/2026`, surat berikutnya bisa bernomor `MEMO/2/1300-A/2026`. Semua jenis dan departemen berbagi satu urutan per tahun. Tahun mengikuti **tanggal surat**. Surat pertama pada tahun baru mendapat urutan 1.

Kepemilikan mengikuti akun yang mengirim formulir. Pegawai melihat miliknya, ADH membaca seluruh register, dan Secretary dapat mengoreksi atau membatalkan dengan alasan. Kepala departemen lain maupun Superadmin mengikuti aturan baca milik sendiri pada modul ini. Nomor yang telah terbit tetap tersimpan saat dibatalkan. Kesalahan jenis atau tahun ditangani dengan pembatalan dan penerbitan baru. Formulir serta tabel berada di dalam portal. Google Form terdahulu merupakan referensi kebutuhan. Titik awal penomoran untuk penggunaan resmi masih memerlukan keputusan cabang.

### Surat Tugas perjalanan dinas

Pemohon mengisi tanggal perjalanan, tujuan, keperluan, dan kebutuhan uang muka. Sebelum dikirim, ia dapat meninjau isian serta urutan persetujuan. Portal menyimpan referensi pengajuan dan urutan petugas yang berlaku saat itu.

| Kategori pemohon | Urutan persetujuan dalam rancangan yang diterapkan |
|---|---|
| Mekanik | Supervisor Service yang ditunjuk, lalu Service Department Head (SDH), lalu ADH |
| Staf Part | Part Department Head (PDH), lalu ADH |
| Staf ADM | ADH |
| Business Consultant | Branch Manager (BM), lalu ADH |

Petugas masuk menggunakan akun internal yang sama dengan modul lain. Setelah persetujuan terakhir, pengajuan menjadi **Siap diproses Cashier**. Cashier dapat mengunduh atau mencetak formulir A6 dengan catatan persetujuan. Cashier kemudian mengonfirmasi bahwa Surat Tugas telah diproses. Selama kas keluar belum dikonfirmasi, status tetap menunjukkan pekerjaan yang tertunda. Setelah Cashier mencatat penyelesaian kas keluar, status menjadi **Administrasi selesai** dan dapat dilihat oleh pemohon. Portal mencatat konfirmasi atas proses keuangan yang dilaksanakan Cashier. Transfer dana berlangsung di luar portal.

### Aset IT dan pemeriksaan berkala

Daftar aset mencatat identitas perangkat, nomor seri, pengguna, lokasi, dan kondisi. Pegawai dapat mencocokkan perangkat memakai nomor aset dan nomor seri. Perangkat yang belum dialokasikan dapat diklaim sesuai aturan. Jika penanda tidak cocok atau perangkat sudah tercatat atas nama orang lain, tim IT memeriksa sebelum alokasi lama diubah. Untuk perangkat yang dipakai mitra tanpa akun, ada pegawai UT sebagai penanggung jawab.

Dalam pemeriksaan berkala (*stock taking*), IT menetapkan periode dan daftar perangkat sasaran. Pengguna mengonfirmasi perangkat yang dipegang beserta kondisi dan lokasi. IT dapat melihat jumlah perangkat yang telah dikonfirmasi dibandingkan dengan jumlah sasaran, serta perangkat yang masih perlu diperiksa.

### Informasi cabang, pelatihan, dan pencapaian

Secretary atau pengelola informasi yang diberi hak dapat menyiapkan draf, menerbitkan, dan menarik konten. Pegawai yang sudah masuk dapat membaca informasi, pelatihan, dan pencapaian yang telah diterbitkan lintas departemen. Hak membaca draf dan lampiran mengikuti status serta kewenangan. Catatan pelatihan bersifat informatif. Penetapan kualifikasi pegawai merupakan proses tersendiri.

### Feedback & Bug

Layanan ini menampung kendala penggunaan portal, ide perbaikan, dan masukan lain. Formulir memuat jenis, judul, halaman atau modul, uraian, harapan pengguna, serta pilihan untuk menyertakan tangkapan layar. Harapan wajib diisi untuk laporan bug. Contohnya, printer rusak ditangani melalui tiket IT, sedangkan tombol pengajuan yang sulit ditekan dilaporkan melalui Feedback & Bug.

Pengelola memperbarui status tindak lanjut, misalnya menunggu pengerjaan, sedang dikerjakan, siap diuji, ditutup, atau dibuka kembali. Status **siap diuji** berarti perbaikan tersedia untuk dicoba. Feedback yang diajukan melalui jalur publik hanya dapat dibaca pemohon terkait dan pengelola. Pada jalur internal, pengguna yang masuk dapat membaca serta mengomentari feedback internal aktif.

### Dashboard, notifikasi, dan administrasi

Dashboard Operasional ADH merangkum kendaraan, temuan terbuka, aset, dan tiket IT berdasarkan transaksi yang tercatat. ADH dapat membuka daftar di balik angka serta melihat lima pengajuan register surat keluar terbaru, termasuk status pembatalan. Beranda pribadi menjawab pertanyaan yang berbeda, yaitu pekerjaan mana yang sedang menunggu tindakan pengguna tersebut.

Pusat notifikasi menampilkan penugasan, keputusan, dan hasil yang perlu diperiksa. Pengguna dapat membuka catatan terkait langsung dari pemberitahuan. Pemberitahuan laptop tersedia setelah pengguna mengaktifkannya pada browser yang mendukung selama portal terbuka. Pengujian lokal memakai localhost. Pengiriman email sungguhan dan penerimaan di kotak masuk masih menunggu pengirim yang diotorisasi serta pengujian tersendiri.

Pengelola yang berwenang dapat mengelola akun, keanggotaan tim, penugasan, dan data induk sesuai modul. Perubahan akses dan tindakan operasional penting memiliki riwayat. Penonaktifan akun menjaga identitas pelaku pada transaksi lama. Pekerjaan aktif dan tanggung jawab aset atau kendaraan memerlukan tindak lanjut tersendiri.

## Pengalaman penggunaan dan dasar teknis

Halaman depan memakai identitas United Tractors Cabang Palembang, warna navy dengan aksen kuning, dan jargon **“Terbang Melesat, Lanjakke Nian!”**. Di laptop pengguna memilih layanan melalui kartu berputar atau pencarian. Di HP tersedia gugus ikon bulat yang dapat digeser dan diketuk. Ruang kerja internal mengutamakan daftar tugas. Tabel menyesuaikan lebar layar menjadi kartu berlabel pada HP. Tema, bahasa Indonesia atau Inggris, serta ukuran teks kecil, sedang, atau besar dapat dipilih melalui Personalisasi.

Seluruh modul berada dalam satu aplikasi web. Laravel menangani aturan dan hak akses, React dan TypeScript dengan Inertia menampilkan antarmuka, dan PostgreSQL menyimpan transaksi. Lampiran bersifat privat dan akses diperiksa ketika berkas dibuka. Waktu kegiatan ditampilkan dalam WIB. Transaksi yang dapat diajukan bersamaan, seperti penerbitan nomor surat atau konfirmasi kendaraan keluar, memiliki pemeriksaan untuk menjaga konsistensi ketika dua orang bertindak bersamaan atau tombol ditekan ulang.

## Perkembangan dan bukti yang tersedia

- **September–Oktober 2026.** Kebutuhan cabang dan pembagian peran dipetakan. Modul kendaraan, laporan, aset, informasi, dan dashboard dikembangkan. Lingkungan simulasi ADM disiapkan dengan data terpisah serta panduan untuk delapan peran. Pengembangan berikutnya mencakup pemeriksaan pos, register surat keluar dengan penomoran otomatis, notifikasi, serta perbaikan penggunaan di HP.
- **November 2026.** Halaman depan dibuka untuk empat layanan tanpa akun portal. Surat Tugas kemudian menjadi layanan kelima. Pengajuan perjalanan, persetujuan, dan pekerjaan Cashier diintegrasikan pada portal uji yang sama. Audit penggunaan menghasilkan perbaikan antarmuka serta pemeriksaan ulang pada browser.
- **Contoh hasil uji.** Dua pegawai yang mendaftarkan surat secara bersamaan memperoleh nomor berbeda. Pengiriman ulang permintaan yang sama tidak menerbitkan surat kedua. Pemeriksaan pos menolak pencatatan keluar ganda. Dalam simulasi perjalanan dinas mekanik, tiga petugas menyetujui secara berurutan, Cashier memperoleh PDF dan menjalankan dua konfirmasi, lalu pemohon dapat melihat status akhir. Cadangan data prepilot juga pernah dipulihkan ke lingkungan terpisah untuk memeriksa hasil pemulihan.

Pada tahap ini, pengujian fungsi dengan data fiktif, pengujian di browser, dan penerimaan operasional oleh pegawai mempunyai status masing-masing. Nama, jumlah perangkat, jumlah laporan, dan nominal dalam simulasi adalah data contoh. Bukti penggunaan rutin, tingkat adopsi, penghematan biaya, dan hasil uji penerimaan menyeluruh oleh pegawai belum tersedia.

Penggunaan operasional masih bergantung pada validasi data pegawai, penugasan atasan, data aset dan kendaraan, nomor awal surat resmi, persetujuan prosedur pemeriksaan kendaraan dan kas keluar, serta kesiapan akses HTTPS dan email. Pengujian di perangkat HP dan pos fisik bersama petugas tetap menjadi bagian dari kesiapan cabang.
