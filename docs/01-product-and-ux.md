# Produk dan UX
PROD-001: Portal internal; seluruh informasi memerlukan login.
PROD-002: Pilot sampai 100 akun; target uji 20 aktif.
PROD-003: Nama deskriptif Portal Operasional Internal UT Palembang.
PROD-004: ADM dahulu; departemen tanpa modul memakai keadaan kosong yang jelas.

## Alur
Login ID pegawai/password → wajib ganti password awal bila ditetapkan → modal Selamat datang kembali, [nama] → beranda.
Modal menampilkan pemberitahuan belum dibaca. Klik → konfirmasi Pindah ke [tujuan]? Batal kembali. Menutup modal tidak menandai semua dibaca.
Beranda: pekerjaan sesuai kewenangan/tim dahulu, layanan pribadi dengan deskripsi tindakan, serta informasi/jadwal pelatihan. Ruang departemen hanya head/BM; head departemen sendiri normal, departemen lain redup tetapi dapat diklik untuk membaca, BM semua normal. Ini menggantikan tampilan kartu departemen untuk seluruh pegawai (DEC-026..027).
Semua pegawai mengajukan kendaraan, temuan, tiket IT dari layanan bersama. Ruang kelola mengikuti kewenangan. Head read-only lintas departemen, BM seluruh cabang; hak baca tidak otomatis memberi write.
Kartu tanpa akses redup dengan keterangan singkat. Modul belum tersedia tidak menampilkan transaksi fiktif.

## Navigasi dan visual
Beranda, Kendaraan, Temuan, Aset saya, Tiket IT, Ruang departemen, Notifikasi, Profil. Menu kelola sesuai capability.
UX-001: Aksen kuning #F4C400, charcoal #202124, putih/abu. Ini arah desain, bukan klaim kode brand resmi.
UX-002: Responsif; formulir/foto HP, dashboard desktop; sidebar dan drawer.
UX-003: Label tindakan jelas, formulir bertahap/progres, ringkasan/consent, sedikit teks bantuan.
UX-004: Status memakai teks/ikon selain warna; fokus/label/keyboard dan modal dapat diakses.
UX-005: Empty/loading/error/akses terbatas terlihat jelas. Offline tidak dianggap submit sukses.
UX-006: Approval menampilkan semua isian/foto, tombol ke bagian akhir dan konfirmasi keputusan.

## Profil dan konten
PROF-001: Identitas/jabatan/departemen/lokasi dan pengaturan akun. Role/departemen diubah admin.
INFO-001: Petugas berwenang input jadwal/pencapaian manual, judul/waktu/tempat/deskripsi/status publikasi.
INFO-002: Referensi Muaralawa hanya tampilan; tidak menarik data cabang lain.
NOTIF-001: In-app saja: approval, keputusan, assignment/reassign, penyelesaian/verifikasi, broadcast.
NOTIF-002: Tujuan dicek otorisasinya; polling tab aktif; gagal polling tidak mengubah transaksi.

## Ditunda
Booking kendaraan, return/selesai pakai, SSO, email/WhatsApp, sumber training eksternal, workflow Sparepart/Service, penomoran surat resmi, derek/perbaikan khusus.

## Pemeriksaan implementasi 2026-10-02

Modal memakai nama aksesibel dan menjaga fokus Tab/Shift+Tab; Escape menutupnya. Tes browser memeriksa sampel kontras teks minimal 4,5:1, viewport 390px dan alur upload foto/approval. Pemeriksaan dasar ini tidak menggantikan audit seluruh halaman, pembaca layar dan UAT pegawai; lihat [bukti](verification-2026-10-02.md).

## UI terbaru — 2026-10-02
UX-007: light/dark/system, preferensi akun mengatasi perangkat sebelum login.
UX-008: Indonesia/English untuk UI/pesan sistem; konten pengguna/manual tetap asli. Pergantian bahasa mempertahankan isian.
UX-009: semua native dialog dipusatkan; konten panjang bergulir internal, fokus/keyboard dan kembali ke pemicu.
UX-010: pekerjaan berdasarkan capability/tim dahulu; layanan bersama menjelaskan tindakan bagi staf. Head membaca lintas departemen tanpa tambahan write.
UX-011: logo resmi di public/branding dengan sumber/hash; hitam/putih sesuai tema, favicon resmi.
UX-012: nama fixture realistis tetap fiktif, ID login tetap, penanda development login/profil.
Bukti serta batas pada [laporan UI](verification-ui-ux-2026-10-02.md). P2H p2h-v2 menyimpan bahasa/teks consent baru; snapshot lama asli.

## Keputusan UI11 berlaku sekarang — DEC-038, 2026-10-03

Menggantikan alur welcome/konfirmasi notifikasi yang bertentangan: login langsung ke home dengan ringkasan prioritas, tanpa blocking popup. Bell/dialog keputusan/foto di tengah; memilih notifikasi langsung ke tujuan dan read sesudah halaman berhasil dirender. Theme switch binary ON gelap/OFF terang; Follow device di profil. Services dan navigasi HP, form panjang halaman penuh, error fokus/linked summary, daftar HP dan draft privat/foto/server recovery sudah diimplementasikan. Consent tidak dipulihkan. [Rencana](11-ux-quality-plan.md) dan [bukti](verification-ux-quality-2026-10-03.md) menjadi rujukan UI terkini, sedangkan keputusan bisnis tetap.

## Tambahan13 — RESP-001..004, SHOW-001..004
Sidebar desktop hide/show penuh, drawer HP/tablet dengan Escape/outside/focus return, bottom nav. Nama/departemen/jabatan bold kanan atas; header dua baris saat sempit. Semantic cards saat content-width<760px pada kasus, kendaraan, aset/alokasi, stocktake, admin/dashboard dan prototype surat. Label pelapor/tim/PIC/status/tahap/waktu terpisah; stage assigned=menunggu PIC, event assigned=penugasan. Filter/return scroll/draft dipertahankan.
Home semua akun memiliki showcase sesudah layanan bersama sebelum informasi umum. Preview3/latest, katalog pencarian/filter/pagination/detail. Petugas manage_information mengisi attendance/qualification/achievement dan file optional; published dibaca semua login, draft hanya petugas. Tidak ada self-submit atau klaim training=sertifikasi. [Spesifikasi13](13-responsive-showcase-plan.md).
# Pembaruan UX14 — 2026-10-03

Rujukan terbaru untuk header HP adalah [rencana14](14-mobile-simplicity-plan.md) dan DEC-042. Header satu baris di bawah760px; nama/avatar membuka dialog akun dengan identitas lengkap, tema/bahasa cepat dan tautan Pengaturan/Profil. Notifikasi cukup di navigasi bawah. Halaman /settings menyediakan Personalisasi untuk tema, mengikuti perangkat dan bahasa. Showcase menyederhanakan judul dan menyimpan filter departemen/kategori di panel Filter; jumlah dan nama filter aktif tetap terlihat. Perubahan preferensi cepat tidak memindahkan halaman atau menghapus isian.

Catatan kontinuitas: header/preferensi pada bagian historis di atas telah digantikan DEC-044/055/056. Identitas lengkap tetap terlihat pada HP; tema, bahasa dan ukuran teks hanya di Personalisasi, dengan satu kontrol tema Terang/Gelap/Perangkat. Jangan mengembalikan kontrol cepat dari rencana lama.

## Tambahan kualitas pilot15

Home membedakan tindakan saya, laporan saya yang sedang diproses dan layanan; ringkasan tindakan maksimal3 sebelum diperluas. Umur dan aktivitas terakhir memberi konteks tanpa janji SLA. Daftar operasional menyediakan search terlihat, filter HP disclosure, reset/count/pagination dan bantuan sesuai konteks. Pusat notifikasi memuat riwayat25 per halaman, preview10, global unread dan indikator pesan baru tanpa mengganti halaman aktif.

Form menggunakan nama field stabil, required/inline/linked errors dan fokus pada error. Penonaktifan akun menampilkan alasan dan dependensi, serta memerlukan pengakuan dampak; pekerjaan/penanggung jawab tidak dipindahkan otomatis. Pemeriksa kesiapan mengikuti capability dan menyediakan tautan perbaikan. Security memeriksa15detik, timeout10detik, hasil lebih tua45detik ditandai belum dapat diverifikasi; online/fokus memicu pemeriksaan baru.

Verifikasi lab15 menemukan indikator boot mendorong halaman saat hilang; loading/recovery kini fixed di luar aliran layout. Input preferensi16px termasuk desktop. Header HP tetap satu baris menurut DEC-042. Bukti teknis dan batas pengujian ada pada [laporan15](verification-pilot-quality-2026-10-07.md); tidak menggantikan [usability nyata](12-usability-validation.md).

## Arah portal terkini — DEC-056

[Rencana22](22-portal-ux-enhancement-plan.md) menetapkan UX-013–018: korporat bersih, beranda berdasarkan pekerjaan, katalog navigasi/pintasan bersama, kelompok sidebar per akun, ringkasan detail dan langkah berikutnya, riwayat berlabel, konteks kembali serta dialog perubahan bersama. Header/logo mengikuti DEC-044, layout DEC-045/048, feedback ringkas tanpa pencarian DEC-052, kendaraan/register/pos DEC-053 dan font DEC-055. Bagian historis yang menyebut kontrol tema biner/cepat, header identitas tersembunyi atau surat prototipe telah digantikan. Hasil otomatis serta batasnya dicatat pada [verifikasi22](verification-portal-ux-2026-10-21.md); UAT manusia tetap terpisah.

## UX-019 — jarak bersama dan ringkasan surat

DEC-058: panel16/24px,kelompok tombol12px,antarpanel24px,label8px,history16px. Kolom mengikuti konten dengan batas pembungkus; kartu760contentpx/scroller lokal. [Rencana24](24-spacing-dashboard-plan.md).

DEC-066: skala jarak 4/8/12/16/24/32 px di atas token DEC-058; jarak dalam satu kelompok lebih kecil daripada jarak antarkelompok (misalnya 8 px di dalam baris, 24 px antarbaris). Riwayat memakai jarak 24 px tanpa garis. Garis pemisah hanya untuk baris yang dibaca lintas kolom (tabel, checklist, baris admin) dan tepi tempat isi bergulir di bawah area tetap (kepala/kaki modal, navigasi bawah). Daftar, bagian formulir, identitas akun, footer, sidebar, dan notifikasi dipisahkan dengan ruang, permukaan, dan bobot huruf. Sidebar: navigasi kerja di atas, utilitas (Feedback & Bug, Notifikasi, Akun, Keluar) di bawah, menu aktif = latar lembut + ikon aksen. Nama cabang tampil sekali di bawah logo; tidak ada footer merek di halaman setelah login.

## Standar UI/UX Beril

Berlaku untuk pekerjaan antarmuka setelah DEC-060. Portal melayani pemohon publik, pegawai, pelaksana tugas, pengelola, dan petugas pos. Utamakan tindakan berikutnya sesuai peran, status yang dapat dipahami, serta pemulihan saat gagal. Kewenangan, validasi foto, persetujuan, histori, dan kepemilikan data tetap mengikuti keputusan modul dan policy server. [Keputusan proyek](decisions.md#dec-060--adopsi-standar-uiux-beril-2026-11-23).

### Visual dan ruang

- Gunakan React, TypeScript, Inertia, dan komponen yang sudah dipakai portal. Pakai judul yang menyebut tugas, satu tindakan utama per area keputusan, status dengan teks, serta keterangan yang membantu pengguna mengambil keputusan. Pertahankan isi pengguna, referensi transaksi, keterangan fixture, dan label Indonesia/English yang didukung proyek.
- Gunakan token portal di `resources/css/tokens.css` (DEC-067, menggantikan DEC-065). Tema terang: kanvas abu hangat `#F4F4F2`, panel `#FFFFFF`, teks `#1A1A19`, teks sekunder `#5B5A56`, garis `#E3E2DE`. Tema gelap arang (bukan navy): latar `#141413`, panel `#1C1C1A`, teks `#F2F1ED`, teks sekunder `#B3B1AA`, garis `#33322F`. Batas isian memakai `--control-border` dengan kontras minimal 3:1. Kuning UT `#F4C400` satu-satunya warna merek, hemat (tombol utama, penanda menu aktif, satu KPI sorotan); warna data `--data-*` dari kuning dan abu netral, merah hanya untuk peringatan. Gunakan token semantik untuk sukses, peringatan, galat, dan fokus. Gunakan elevasi terutama untuk dialog dan elemen yang mengambang.
- Gunakan Segoe UI dengan fallback Arial dan skala tipe tunggal 12/14/16/20/24/32 (`--text-*` di `resources/css/tokens.css`, DEC-069); angka KPI/tabel memakai tabular-nums. Pada Sedang, judul halaman 32px desktop atau 24px HP, judul bagian 20px, isi 16px, kontrol/rekaman 14px, dan metadata 12px. Ikuti Kecil/Sedang/Besar dari DEC-055, jaga isian minimal 16px, dan izinkan nama, jabatan, label, serta deskripsi membungkus.
- Gunakan geometri `resources/css/app.css`. Jarak dasar kelipatan 4px, panel 16/24px, antarpanel 24px, kelompok tombol 12px, label 8px, dan riwayat 16px. Kartu radius 8px dan kontrol 6px (DEC-067). Tabel mengikuti lebar isi dengan gulir lokal dan kartu berlabel saat ruang konten di bawah 760px. Pertahankan identitas lengkap di header, safe area, keyboard layar, gulir vertikal, dan akses ke tombol.
- Sudut konsentris (DEC-075): elemen bersudut bulat di dalam wadah bersudut bulat yang berpadding memakai radius = radius wadah dikurangi tebal garis dan padding, tidak pernah di bawah setengah radius wadah; makin besar padding, radius itu kembali halus ke radius elemen sendiri dan penuh pada jarak dua kali radius wadah. Pakai `.ut-konsentris` dengan `--konsentris-luar`, `--konsentris-garis` dan `--konsentris-isi` (`resources/css/portal.css`) supaya tetap benar saat token berubah; acuannya `design/tokens/concentric.mjs`.
- Pertahankan susunan merek yang diminta pengguna. Area publik memakai palet Family Gathering dari DEC-061, carousel desktop, serta gugus tujuh ikon bulat di HP. Intro merek ([DEC-066](decisions.md#dec-066---intro-singkat-skeleton-dan-hierarki-data-2026-12-08)) tampil sekitar 0,9 detik lalu memudar 0,32 detik, paling banyak sekali per 12 jam per browser dan hanya pada halaman depan layanan (`/`), dapat dilewati, tidak diputar saat memilih Sign In atau membuka `/login` dan tautan formulir secara langsung, dan tidak tampil dengan *reduced motion*. Perubahan terhadap durasi atau pemicunya memerlukan keputusan pengguna.

### Input, aksesibilitas, dan gerak

- Gunakan kontrol semantik, label yang terhubung dengan isian, landmark, urutan baca yang logis, dan nama yang jelas untuk tombol ikon. Targetkan WCAG 2.2 AA. Uji kontras teks normal minimal 4,5:1, teks besar yang memenuhi syarat minimal 3:1, dan penanda visual kontrol atau fokus yang relevan minimal 3:1. Target proyek untuk tindakan utama dan sentuh adalah 44 CSS px.
- Pastikan Tab, Shift+Tab, Enter, Space, dan Escape bekerja sesuai kontrol. Dialog menjaga fokus selama terbuka lalu mengembalikannya ke pemicu atau tujuan yang logis. Form dengan kesalahan menunjukkan ringkasan/label, menautkan field bila sesuai, memindahkan fokus ke kesalahan, dan mempertahankan isian. Gestur memiliki alternatif ketuk atau keyboard. Tombol panah mengendalikan carousel tanpa mengganggu input teks atau editor.
- Gunakan token gerak yang ada. Aksi mulai segera. Pemakaian `prefers-reduced-motion` berlaku sejak render awal, termasuk fokus dan isi yang tetap dapat diakses. Jaga posisi akhir ketika gestur dibatalkan atau arah berubah. Untuk fitur browser opsional, sediakan jalur inti melalui tautan, tombol, atau input biasa.
- Kode email memakai satu field berlabel dengan input numerik, `autocomplete="one-time-code"`, dan dukungan ketik serta tempel. Gunakan konfirmasi server, batas percobaan, dan kedaluwarsa sesuai DEC-059. Pisahkan petunjuk identitas pengajuan baru dari cek pengajuan lama. Jejak audit dan screenshot memakai data uji fiktif.

### Status permintaan dan pemulihan

- Bedakan pemeriksaan awal, refresh, kosong, offline, akses ditolak, galat, dan penyimpanan berjalan pada alur yang relevan. Pertahankan isi lama ketika refresh cocok dengan akun dan filter, lalu tandai jika pembaruan gagal. Skeleton yang mengikuti geometri hanya berguna untuk penantian awal yang terasa. Aksi berhasil setelah hasil server mengonfirmasi, dengan referensi atau langkah berikutnya saat berguna.
- Gunakan pembaruan optimistis hanya untuk tindakan ringan yang dapat dipulihkan. Simpan nilai terkonfirmasi per operasi atau entitas, urutkan perubahan, cocokkan dengan hasil kanonis, dan lindungi perubahan terbaru dari kegagalan atau respons lama. Tawarkan Undo hanya jika pemulihan tetap tersedia sesuai perilaku yang dijanjikan. Konfirmasi approval, penomoran surat, perubahan hak, dan pencatatan kendaraan keluar melalui server.
- Untuk submit atau retry yang bisa menggandakan transaksi, pertahankan kunci idempotensi untuk maksud yang sama, gunakan referensi yang sama ketika hasil belum pasti, dan tampilkan konflik versi dengan opsi pemulihan. Gunakan mekanisme draft yang sudah ada sesuai modul. Pertahankan isian/foto yang dapat dipulihkan, hormati konfirmasi keluar, dan minta ulang consent yang diwajibkan.
- Partisi data cache, draft, dan preferensi menurut akun atau sesi serta cakupan/query. Bersihkan atau pisahkan pada pergantian identitas. Lampiran privat dan data pos memakai pemeriksaan server saat akses atau saat mencatat keputusan. Izin atau status pos yang belum segar ditampilkan sebagai belum dapat diverifikasi.
- Gunakan kembali router, cache, dan komponen yang sudah tersedia. Pilih pola tambahan berdasarkan kebutuhan alur. Portal web memakai navigasi dan dialog yang ada, jalur kode manual, serta media yang disediakan proyek.

### Bukti untuk perubahan UI

Gunakan skenario pembanding dengan route, viewport, data, dan tahap yang sama sebelum dan sesudah perubahan. Periksa HP dan desktop, batas layout yang relevan, kontras, fokus, reduced motion, bahasa dan tema yang didukung, serta gagal/ulang untuk alur yang terpengaruh. Uji transaksi dengan PostgreSQL QA terpisah. Catat hasil aktual, batas perangkat, dan usulan yang perlu disetujui. Saat meminta audit terlebih dahulu, gunakan prioritas dan langkah reproduksi untuk memilih perbaikan. [Audit awal dan bukti](verification-beril-ui-ux-2026-11-23.md).
