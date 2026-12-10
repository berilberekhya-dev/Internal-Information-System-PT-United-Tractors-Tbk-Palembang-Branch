# Audit UI/UX Portal UT Palembang — 23 November 2026

Audit memakai build prepilot awal sebagai pembanding dan data fiktif pada PostgreSQL QA lokal. Kode email diuji dengan simulasi. Temuan di bawah menggambarkan build awal. Perubahan yang disetujui dan hasil uji ulang dicatat pada laporan revisi tersendiri.

## Temuan yang dapat dipilih

| ID dan prioritas | Halaman, peran, dan cara melihat | Dampak dan usulan |
| --- | --- | --- |
| BERIL-01 · Tinggi | Beranda publik desktop 1366×900. Buka beranda di WebKit, tunggu intro, tekan panah kanan. Saat diam dan setelah berpindah, lapisan belakang kartu berada di atas judul layanan aktif. Chromium menampilkan judul. [Bukti WebKit](../.runtime/beril-ui-ux-2026-11-23/evidence/webkit/landing-desktop-default-live.png) · [Pembanding Chromium](../.runtime/beril-ui-ux-2026-11-23/evidence/chromium/landing-desktop-default-live.png) | Pengunjung sulit mengenali kartu yang akan dibuka. Tentukan muka dari sudut kartu dan uji keterbacaan pada transisi dan posisi akhir. |
| BERIL-02 · Sedang | Petugas membuka `/gate` pada 390px. Tahan respons pertama `/gate/state`. Pesan periksa koneksi sudah muncul saat permintaan berjalan. Batalkan respons lalu pilih Perbarui untuk memulihkan. Terlihat di kedua browser. [Bukti](../.runtime/beril-ui-ux-2026-11-23/evidence/chromium/gate-pending-390x844.png) | Pemeriksaan awal terlihat seperti gangguan. Bedakan memeriksa, gagal, dan terhubung. Izin kendaraan tetap berasal dari server. |
| BERIL-03 · Sedang | Pemohon mengisi email di `/public/identity`, lalu pengiriman kode mengalami kegagalan koneksi. Di Chromium, email tetap ada dan tombol kembali aktif, tetapi pesan kegagalan tidak muncul. Pengiriman ulang berhasil. [Hasil](../.runtime/beril-ui-ux-2026-11-23/journey-chromium.json) | Pemohon bisa menunggu kode yang belum terkirim. Tampilkan galat yang dapat diumumkan, pertahankan isian, dan sediakan retry. |
| BERIL-04 · Rendah | Pengunjung membuka `/login` pada 320px. Fokus menuju ID pegawai setelah intro. Kedua browser tidak menemukan landmark `main`. [Pengukuran Chromium](../.runtime/beril-ui-ux-2026-11-23/observed-chromium.json) | Pengguna pembaca layar kehilangan pintasan ke area utama. Tandai area utama dan uji fokus ID setelah reveal. |
| BERIL-05 · Rendah | Pemohon memilih Cek pengajuan saya pada 390px. Halaman hanya meminta email, sementara petunjuk simulasi menyebut NRP. Terlihat di kedua browser. [Bukti](../.runtime/beril-ui-ux-2026-11-23/evidence/chromium/guest-track-390x844.png) | Pemohon bisa mencari kolom yang tidak ada. Jelaskan agar memakai email yang sama dengan pengajuan awal. |
| BERIL-06 · Sedang | Buka beranda HP 390px dengan EN dan teks Besar. `lang=en` dan preferensi tersimpan, tetapi judul tetap Indonesia dan label ubin tetap 11,2px. Pencarian ID memakai placeholder Inggris. [Pengukuran kedua browser](../.runtime/beril-ui-ux-2026-11-23/public-probes.json) | Label kecil dan bahasa campur mengurangi pengenalan layanan. Gunakan terjemahan dan token ukuran pada nama layanan dan kontrol. |
| BERIL-07 · Rendah | Secretary membuka register surat pada 390×844. Filter selalu terbuka. Pada sampel Chromium, bagian atas kartu hasil pertama berada sekitar 859px. [Bukti](../.runtime/beril-ui-ux-2026-11-23/evidence/chromium/letters-390x844.png) | Satu layar awal habis sebelum hasil terlihat. Pertahankan pencarian yang mudah dijangkau dan ringkas filter tambahan. |
| BERIL-08 · Sedang | Beranda HP 390×844. Bandingkan tangkapan layar dengan komponen awal yang membuat 99 ubin berulang, masing-masing dengan ilustrasi dan label. [Bukti](../.runtime/beril-ui-ux-2026-11-23/evidence/chromium/landing-390x844.png) | Banyak pengulangan bersaing dengan empat pilihan nyata. Pengguna memilih gugus tujuh ikon bulat dan palet Family Gathering untuk revisi. |

## Cakupan dan bukti

Chromium 157 mengamati 32 keadaan halaman di desktop 1366×900 dan HP 390×844. WebKit 26.6 mengamati 31 keadaan dengan ukuran yang sama. Tautan departemen ADM dialihkan ke dashboard pada pengambilan WebKit awal. Halaman departemen Sparepart diperiksa di Chromium. Sampel tambahan meliputi 320px, 759/760px, landscape pendek, dan zoom browser Chromium 200%. Tidak ada overflow horizontal dokumen pada pengukuran yang berhasil. [Chromium](../.runtime/beril-ui-ux-2026-11-23/observed-chromium.json) · [WebKit](../.runtime/beril-ui-ux-2026-11-23/observed-webkit.json) · [Zoom](../.runtime/beril-ui-ux-2026-11-23/native-chromium-zoom.json)

| Keluarga | Yang diamati di QA | Batas |
| --- | --- | --- |
| Layanan publik, login, dan identitas | Beranda, pencarian dan keyboard, kartu, grup HP, login, verifikasi email simulasi, pengajuan P2H dengan foto, bukti, serta pembukaan ulang dari daftar milik pemohon. | Perjalanan lengkap kendaraan tercatat di Chromium. Submit publik lain belum ditutup dalam audit ini. |
| Beranda pegawai, layanan, dashboard ADH | Pintasan staf dan ADH, daftar layanan, dashboard dengan ringkasan surat, dan halaman departemen pada Chromium. | Alur navigasi sampel. Seluruh peran dan variasi izin belum diaudit ulang. |
| Tiket IT dan temuan | Daftar pribadi, antrean IT, serta formulir. | Skenario penutupan temuan lama berhenti pada pemilih teks ganda. Hasil akhir PIC hingga verifikasi belum diperoleh pada audit ini. |
| Kendaraan, Security, dan pos | Daftar kendaraan, P2H, approval ADH, pemasangan perangkat dan shift, kode tidak sah, offline, cek izin sah, hasil keluar yang hilang lalu dipulihkan, serta masuk kembali pada Chromium. Kedua browser memeriksa keadaan awal pos. [Alur pos](../.runtime/beril-ui-ux-2026-11-23/gate-journey-chromium.json) | Perangkat pos dan kendaraan fisik belum dipakai. |
| Surat | Daftar dan form Secretary, navigasi keyboard sampel, koreksi/konflik/batal dan riwayat, pemulihan kiriman ganda, serta ringkasan ADH pada uji Chromium. | Pengulangan semua cabang di WebKit belum selesai. |
| Aset dan stocktake | Daftar aset dan kampanye IT. | Tes konfirmasi lama berhenti karena pemilih komponen ganda. Perjalanan alokasi hingga konfirmasi belum diperoleh. |
| Informasi dan showcase | Daftar Secretary dan form showcase. | Siklus perubahan draft hingga publikasi belum selesai dalam audit ini. |
| Feedback | Daftar staf dan tampilan adaptif. | Pembuatan, komentar, dan siklus status belum selesai dalam audit ini. |
| Administrasi | Akun, kesiapan data, master kendaraan, perangkat pos, dan status email. Uji sampel pencarian akun dan kesiapan Chromium. | Audit tampilan dan baca. Mutasi akun prepilot di luar cakupan. |
| Profil, pengaturan, dan notifikasi | Tampilan profil, pengaturan, pusat notifikasi, penolakan izin native, dan variasi preferensi sampel. | Penerimaan notifikasi OS, email eksternal, kombinasi semua preferensi, pembaca layar, perangkat fisik, dan UAT masih terbuka. |

Beberapa skenario Chromium yang sudah ada perlu menunggu intro selesai agar input aktif. Salinan pengujian disimpan di folder QA yang diabaikan Git. Temuan ditetapkan dari pengamatan yang dapat diulang. Pengujian lama yang berhenti tidak dihitung lulus. TypeScript, 11 tes frontend, dan pemeriksaan graph build awal lulus.

## Standar visual Beril

| Pemeriksaan | Catatan build awal |
| --- | --- |
| V5.01 | Gradien dan tekstur biru-hijau merupakan pengecualian merek build awal. Pengguna kemudian memilih palet baru. |
| V5.02–V5.08 | Tidak terlihat gradien judul, glow menyeluruh, orb generik, emoji sebagai ikon utama, badge dekoratif, slogan sebagai pengganti layanan, atau klaim AI. |
| V5.09–V5.10 | Pusat komposisi dipakai untuk selector. Tombol masuk memiliki tujuan tersendiri. |
| V5.11–V5.15 | Tidak terlihat social proof atau angka promosi. Spasi padat pada 100%, bentuk pil terbatas pada pencarian dan masuk, hierarki memakai font portal, dan pemeriksaan kontras seluruh kombinasi warna masih terbuka. |
| V5.16–V5.18 | Judul kartu kapital dan ilustrasi milik pengguna disengaja. Label HP yang kecil dan pengulangan berlebih tercatat pada BERIL-06 dan BERIL-08. |
| V5.19–V5.20 | Intro merek sementara dan carousel dikendalikan pengguna. Uji posisi akhir WebKit menemukan BERIL-01. Preferensi akses penuh keyboard pada Safari fisik belum diperiksa. |

## Pemulihan

Snapshot adopsi mencakup enam dokumen lama dan satu laporan baru. Skrip `rollback.mjs` menawarkan `preview` untuk melihat perubahan, `test` untuk mengulang latihan dalam folder terpisah, dan `restore` untuk menerapkan setelah meninjau konflik. Hasil latihan memeriksa hash SHA-256, penghapusan hanya untuk laporan baru, pengulangan aman, serta perlindungan perubahan setelah snapshot. Revisi berikutnya memakai snapshot tersendiri agar perubahan yang sudah diterapkan dapat dibedakan. [Manifest](../.runtime/beril-ui-ux-2026-11-23/manifest.json) · [Bukti pemulihan](../.runtime/beril-ui-ux-2026-11-23/verification.json)
