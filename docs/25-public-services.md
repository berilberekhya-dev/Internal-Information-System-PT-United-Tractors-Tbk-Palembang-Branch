# Layanan tanpa akun portal

DEC-059 membuka empat layanan dari halaman depan di `/`. Kartu geser, pencarian nama layanan, dan form memakai katalog yang sama. `/login` tetap menjadi pintu masuk ke portal internal. Penyediaan layanan baru memerlukan entri katalog, form, aturan validasi, dan policy transaksi.

### Tampilan dan gerak kartu

Komposisi desktop menggunakan delapan posisi. Tiga kartu menghadap ke depan, dua mengisi sisi kiri dan kanan, dan tiga menghadap ke belakang. Empat layanan mengisi delapan posisi secara berulang. Klik kartu samping memilih layanan. Klik kartu tengah membuka formulir. Keempat layanan dapat dipilih lewat titik di bawah kartu atau pencarian. Tombol panah kiri dan kanan pada keyboard serta drag mouse memindahkan pilihan. Tombol panah di kolom pencarian tetap menggerakkan kursor teks.

Saat maju ke kanan, kartu tengah bergeser ke kiri dan mengecil, sementara kartu kanan maju dan membesar. Bagian belakang kartu memakai muka tersendiri dengan warna solid. Preferensi **Reduce Motion** memindahkan pilihan langsung. Tautan **Mau cek pengajuan kamu? Klik disini** terletak di bawah titik indikator.

Pada lebar di bawah 760 piksel, empat layanan tersedia dalam gugus tujuh ikon bulat. Ikon mendekati tengah membesar, lalu pilihan terdekat berhenti di tengah setelah sapuan horizontal, vertikal, atau diagonal. Ketuk ikon untuk membuka layanannya. Nama ikon terpilih tampil di bawah gugus. Keyboard dan pembaca layar mendapat satu tautan per layanan.

Halaman depan, intro, login, identitas, formulir, konfirmasi, dan pelacakan memakai palet Family Gathering. Latar `#081028`, panel `#0B1739`, teks `#FFFFFF`, dan aksen `#FFC928` (diselaraskan dengan Dashdark pada DEC-065). Desktop memakai ilustrasi yang disediakan pengguna dengan warna lebih tenang. Bagian depan dan belakang kartu ditentukan dari sudutnya dan judul mengikuti kartu selama berpindah. Halaman depan mengikuti tinggi layar pada ukuran normal. Panel formulir panjang tetap dapat digulir. [DEC-061](decisions.md#dec-061--palet-family-gathering-dan-pemilih-layanan-publik-2026-11-23).

Intro tampil paling banyak sekali per 12 jam per browser dan hanya saat membuka halaman depan layanan (`/`); tidak saat memilih **Sign In / Masuk**, tidak saat membuka `/login`, formulir, atau pelacakan publik secara langsung, dan tidak dengan *reduced motion* ([DEC-066](decisions.md#dec-066---intro-singkat-skeleton-dan-hierarki-data-2026-12-08)). Logo UT dengan cincin kuning yang tergambar sekali, tulisan **UNITED TRACTORS** dan **member of ASTRA**, serta jargon **Terbang Melesat, Lanjakke Nian!** tampil sekitar 0,9 detik lalu memudar 0,32 detik. Klik, sentuhan, atau tombol apa pun melewatinya. Sebelum JavaScript siap, layar boot menampilkan komposisi yang sama secara statis. Halaman tujuan tampil langsung setelah login berhasil.

### Logo dan ilustrasi saat dimuat

Logo memakai tanda UT dan nama perusahaan berbasis teks selama berkas gambar disiapkan. Carousel dan pencarian memakai ikon layanan yang sama dengan menu HP. Pengganti tetap tampil jika unduhan atau decode gagal. Gambar asli muncul setelah siap pada ruang yang sudah dicadangkan, dan tautan tetap dapat dibuka selama proses tersebut. [Tampilan saat menunggu](../.runtime/image-fallback-2026-11-25/placeholder-desktop.png).

Uji pada Chromium dan WebKit menahan logo serta ilustrasi tiket sampai setelah intro, menggagalkan gambar feedback, lalu memastikan logo tidak bergeser dan hasil pencarian tetap dapat dibuka. Pengukuran layout beranda mencakup 320 hingga 1920px. [Tes Chromium](../.runtime/image-fallback-2026-11-25/chromium-tests.json) · [Tes WebKit](../.runtime/image-fallback-2026-11-25/webkit-tests.json).

Pratinjau manual di [beranda lokal](http://127.0.0.1:8096/) memakai build yang sama. Uji ulang desktop lulus pada Chromium dan WebKit. Pada 390px, pengganti logo tetap terlihat saat permintaan berkas mengembalikan 404 di beranda, halaman layanan, dan login. Keenam pemeriksaan mencatat selisih lebar halaman terhadap viewport sebesar 0 piksel. [Bukti 390px](../.runtime/image-fallback-2026-11-25/local-brand-404.json) · [Contoh HP](../.runtime/image-fallback-2026-11-25/placeholder-mobile.png).

## Mencoba di prepilot

1. Buka halaman depan portal dari Wi-Fi kantor, lalu pilih Tiket Pengaduan IT, Pinjam Kendaraan, Feedback & Bug, atau Temuan di Lapangan.
2. Pilih **Isi data simulasi** untuk mengisi nama fiktif, NRP `001234`, dan alamat unik berakhiran `@example.test`. Pilih **Kirim kode**, masukkan kode yang muncul di layar, lalu isi formulir dan simpan nomor referensi. Pada prepilot HTTP, alamat Gmail sungguhan menampilkan petunjuk simulasi.
3. Untuk mencoba dari browser kedua, pilih **Cek pengajuan saya** dan masukkan alamat yang sama. Pilih **Akhiri sesi** setelah mencoba dari perangkat bersama.
4. Tim internal membuka antrean modul seperti biasa. Untuk uji kendaraan di pos, gunakan unit simulasi yang sudah ditetapkan di dalam, approver yang ditunjuk, perangkat terpasang, dan shift petugas aktif.

## Identitas dan akses

- Nama dan NRP adalah pernyataan pemohon. Kode membuktikan akses ke email. Saat kendaraan keluar, petugas mencocokkan kartu pegawai, nama, NRP, plat, dan izin server. Penolakan karena identitas atau plat dicatat dan menghabiskan kode pos.
- Pemohon publik memiliki sesi terpisah yang berlaku dua jam. Kode berlaku 10 menit dengan maksimal lima percobaan dan pembatasan pengiriman per email serta IP. Verifikasi ulang dari perangkat lain dapat membuka semua pengajuan publik yang terikat pada alamat itu.
- Pengajuan publik memiliki satu pemilik. Pencocokan email atau NRP tidak memberikan kewenangan akun portal. Draft, lampiran, dan tindakan ditentukan dari kepemilikan di server. Feedback publik bisa dibaca pemohon sendiri dan pengelola feedback. Form dan daftar feedback peserta internal tetap dapat digunakan dengan akses sebelumnya.
- Pengelola menerima pengajuan pada antrean internal yang sama. Email tindak lanjut dicatat pada antrean publik tersendiri dengan kunci deduplikasi. Pesan memuat tautan portal dan petunjuk verifikasi. Data pemeriksaan, foto, NRP, dan kode pos dilihat pada halaman yang berwenang.

## Pengiriman nyata dan tahap akses internet

Uji Wi-Fi HTTP memakai mode simulasi lokal `PORTAL_PUBLIC_SIMULATION=true`. Untuk penggunaan dengan identitas sebenarnya, siapkan alamat HTTPS tepercaya dan cookie sesi secure. Set `PORTAL_PUBLIC_URL` ke alamat tersebut, isi `PORTAL_PUBLIC_MAIL_FROM` dan konfigurasi `PORTAL_PUBLIC_SMTP_*` di konfigurasi lokal/rahasia hosting. Aktifkan `PORTAL_PUBLIC_MAIL_ENABLED` setelah pengirim diotorisasi, lalu uji penerimaan Gmail dan email kantor. Scheduler menerbitkan email tindak lanjut. Status `accepted` berarti server penerima menerima pesan. Status `unknown` perlu ditinjau sebelum mengirim kembali. Notifikasi uji IT Officer memiliki konfigurasi tersendiri.

Jika akses dari luar kantor diperlukan, siapkan hosting dan DNS HTTPS dengan PostgreSQL serta penyimpanan lampiran privat. Uji pemulihan cadangan, pengiriman email, pembatasan spam, dan alur pos dengan perangkat serta petugas fisik sebelum penggunaan operasional.


## Layanan kelima - Pengajuan Surat Tugas
DEC-062 menambah surat tugas pada carousel desktop dan ikon HP. Pengajuan dan pelacakan ST menggunakan kode email yang sama dengan pemeriksaan master pegawai serta grant khusus ST. [Panduan](26-pengajuan-surat-tugas.md)
