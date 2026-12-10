# Rencana27 — Audit UI/UX, alur, dan pemuatan portal

Tanggal audit: 8 Desember 2026. Permintaan pengguna: audit seluruh portal (alur, antarmuka, struktur desain), termasuk intro dan layar pemuatan, dengan fokus UI/UX, alur, serta hierarki data (cara data disajikan dan direpresentasikan). Pengguna meminta rencana bertahap lalu eksekusi langsung. Keputusan: [DEC-066](decisions.md#dec-066---intro-singkat-skeleton-dan-hierarki-data-2026-12-08).

## Cara audit

- Prepilot localhost 8000, hanya navigasi GET (tanpa mengubah data). Akun ADH karena melihat modul terbanyak.
- Chrome 1440×900 dan 390×844, tema terang/gelap, bahasa Indonesia/English. Skrip pengukuran waktu, tangkapan layar 27 halaman, pemindaian kunci terjemahan dan label huruf kapital.
- Pembacaan kode shell (`app.tsx`, `Layout.tsx`, `PortalEntry.tsx`, `app.blade.php`) serta halaman Beranda, Dashboard, daftar, notifikasi, login, dan publik.

## Prinsip hierarki data yang dipakai

1. **Urutan pertanyaan pengguna.** Setiap halaman menjawab berurutan: apa yang menunggu saya sekarang → apa yang sedang berjalan → rujukan dan navigasi.
2. **Satu fokus per kartu.** Angka atau objek utama paling menonjol, keterangan kedua lebih redup, metadata paling kecil. Status selalu berupa teks, bukan hanya warna.
3. **Bentuk data menentukan tampilannya.** Perbandingan antar rekaman → baris daftar/tabel. Bagian dari total → cincin atau bar. Satu objek dengan banyak atribut → ringkasan detail. Pintasan navigasi → chip ringan, bukan kartu sebesar data.
4. **Tidak mengulang hal yang sama di satu layar.** Navigasi memiliki bobot visual lebih rendah daripada data.
5. **Umpan balik cepat dan jujur.** Setiap klik memberi tanda dalam 100 ms. Penantian lebih dari ±300 ms menampilkan bentuk isi yang akan datang (skeleton). Tidak ada penantian buatan atau progres palsu.
6. **Label konsisten.** Huruf kalimat (sentence case), satu bahasa per pilihan bahasa, satu istilah untuk satu hal.
7. **Ruang sebelum garis** (arahan pengguna 9 Desember 2026). Jarak 4/8/12/16/24/32 px; jarak di dalam satu kelompok lebih kecil daripada antarkelompok. Garis pemisah hanya untuk baris yang dibaca lintas kolom (tabel, checklist) dan tepi tempat isi bergulir di bawah area tetap.

## Bukti terukur sebelum perubahan

| Skenario (localhost, Chrome) | Waktu |
|---|---|
| Buka `/` sampai halaman dapat dipakai | 4.313 ms (intro 3,65 detik) |
| Klik **Sign In** sampai formulir login dapat diisi | 4.020 ms |
| Muat ulang `/` dalam tab yang sama | 4.713 ms, intro diputar lagi |
| `/login` dengan *reduced motion* | 4.523 ms, tetap menunggu penuh |
| Kirim login sampai beranda tampil | 1.205–1.832 ms |
| Pindah halaman setelah login (13 rute) | 619–2.006 ms, hanya bar tipis di atas |
| `GET /health` | ±500 ms |

Tinggi Beranda HP 390 px: 4.699 px (8 bagian). Aset: 4 ilustrasi PNG landing 340–410 KB, chunk JS bersama 515 KB (160 KB gzip) dan 477 KB (123 KB gzip).

## Temuan

| ID | Area | Temuan | Dampak | Prioritas | Fase |
|---|---|---|---|---|---|
| UXA-01 | Intro | Menahan 3,65 detik di setiap pembukaan halaman publik/login, diputar ulang saat muat ulang, juga saat klik Sign In dan pada *reduced motion*. Bar progres tidak terkait kesiapan halaman; efek dipilih acak. | Pengguna menunggu ±4 detik tanpa alasan. Pemohon publik merasakannya di setiap kunjungan. | P0 | 1 |
| UXA-02 | Boot | Sebelum JavaScript siap, yang tampil hanya teks polos "Sedang membuka portal…" di atas latar kosong. | Halaman terasa rusak di jaringan lambat dan melompat saat aplikasi muncul. | P1 | 1 |
| UXA-03 | Navigasi | Pindah halaman 0,6–2,0 detik. Halaman lama tetap tampil dan menu aktif baru berpindah setelah server menjawab. | Pengguna ragu apakah klik berhasil dan cenderung mengklik ulang. | P0 | 1 |
| UXA-04 | Notifikasi | Dialog notifikasi menampilkan teks "Memuat notifikasi…" saat pertama dibuka. | Lompatan tinggi dialog. | P2 | 1 |
| UXA-05 | Login | Panel kiri memakai navy lebih terang (#0B1739) dari kanvas (#081028), menjorok 28 px dan bersudut siku sehingga tampak seperti kotak salah tempat. Tidak ada jalan kembali ke layanan publik. Label huruf kapital berjarak lebar. | Kesan tidak rapi di layar pertama staf, dan pemohon yang salah klik Sign In tidak punya jalan kembali. | P1 | 1 |
| UXA-06 | Konsistensi | Eyebrow halaman bercampur antara huruf kapital literal ("LAYANAN BERSAMA", "KENDARAAN", "AKUN") dan huruf kalimat ("UT Palembang", "Administrasi"). | Hierarki judul tidak konsisten. | P2 | 1 |
| UXA-07 | Bahasa | 14 kunci tanpa terjemahan, termasuk grup sidebar "Tugas Saya"/"Layanan Untuk Saya", tombol "Tandai semua dibaca", dan pesan pos. Halaman Surat Tugas memakai teks Indonesia langsung di JSX. | Mode English bercampur bahasa Indonesia. | P1 | 1 (navigasi dan umum), 2 (Surat Tugas) |
| UXA-08 | Navigasi | Label "Pengajuan Surat Tugas" dipakai untuk dua tujuan berbeda: antrean petugas `/st/tasks` dan pengajuan pribadi `/st/mine`. | Petugas tidak dapat membedakan keduanya. | P1 | 1 |
| UXA-09 | Beranda | 8 bagian. Pintasan kerja mengulang menu sidebar, 7 kartu layanan besar mengulang halaman Layanan, dan di HP tingginya 4,7 ribu px. | Pekerjaan utama tenggelam di bawah navigasi. | P1 | 1 (pintasan dan layanan ringkas), 2 (urutan per peran) |
| UXA-10 | Dashboard | Pengajuan kendaraan dan laporan berjalan tampil sebagai kartu label-nilai di panel setengah lebar, sehingga satu kolom sangat panjang dan kolom lain menyisakan ruang putih kosong. | Data sulit dipindai, dan tata letak tampak tidak seimbang. | P1 | 1 |
| UXA-11 | Daftar | Setiap baris mengulang tombol "Lihat detail" berbobot penuh. Status English "Close" terbaca seperti kata kerja. | Banyak hiasan, data utama kurang menonjol. | P2 | 2 |
| UXA-12 | Landing publik | Tanpa judul/penjelasan. Gugus HP 7 ikon untuk 5 layanan sehingga ikon mobil dan chat tampil ganda. Instruksi "geser" tanpa alternatif daftar. | Pemohon baru tidak langsung paham, dan ikon ganda tampak seperti galat. Perubahan butuh keputusan karena DEC-061. | P1 | 2 |
| UXA-13 | Alur publik | Perpindahan antar langkah publik 0,4–1 detik tanpa bentuk isi. | Sama dengan UXA-03 untuk pemohon. | P2 | 2 |
| UXA-14 | Server | `/health` ±0,5 detik di localhost; halaman 0,6–2,0 detik. | Akar dari UXA-03. Pekerjaan performa dibekukan oleh DEC-050. | P1 | 3 (perlu izin) |
| UXA-15 | Aset | Ilustrasi landing total 1,47 MB PNG; chunk JS bersama besar. | Pemuatan awal HP lambat. | P2 | 3 (perlu izin) |
| UXA-16 | Pusat notifikasi | Kartu tinggi ±105 px per notifikasi; beda dibaca/belum dibaca terutama dari garis tepi. | Riwayat panjang sulit dipindai. | P3 | 2 |

## Rencana

### Fase 1 — dikerjakan 8 Desember 2026

1. **Intro singkat (UXA-01).** Maksimal sekali per 12 jam per browser pada halaman publik/login, tidak diputar saat klik Sign In, dan tidak tampil sama sekali untuk *reduced motion*. Lama ±0,9 detik lalu menghilang 0,32 detik; klik, sentuh, atau tombol apa pun melewatinya. Desain baru tanpa bar progres palsu: logo, cincin kuning yang tergambar sekali, wordmark dan slogan, lalu memudar dengan sedikit membesar.
2. **Skeleton boot (UXA-02).** HTML awal menampilkan kerangka shell (sidebar, header, judul, kartu) untuk halaman setelah login, dan komposisi merek yang sama dengan intro untuk halaman publik, sehingga perpindahan ke intro mulus. Pesan pemulihan modul gagal tetap sama.
3. **Skeleton navigasi (UXA-03).** Menu aktif berpindah saat klik. Jika halaman baru belum datang dalam 300 ms, area konten berganti ke skeleton sesuai jenis halaman (kartu, daftar, detail, formulir) dengan `aria-busy`. Halaman lama tetap ter-mount agar isian tidak hilang bila navigasi gagal; posisi gulir dipulihkan. Tidak berlaku untuk reload parsial, polling, prefetch, atau perubahan filter pada halaman yang sama.
4. **Skeleton notifikasi (UXA-04).** Tiga baris kerangka saat dialog notifikasi pertama dimuat; data lama dipertahankan saat refresh.
5. **Login (UXA-05).** Satu kanvas tanpa kotak terang, logo dan tautan **← Layanan** kembali ke layanan publik, label huruf kalimat.
6. **Konsistensi (UXA-06–08).** Eyebrow huruf kalimat, 14 kunci terjemahan plus "Tandai semua dibaca", dan antrean petugas berlabel **Antrean Surat Tugas**.
7. **Hierarki Beranda (UXA-09).** Pintasan kerja menjadi chip ringan. Layanan di Beranda memakai baris ringkas (ikon, nama, deskripsi tindakan tetap ada); halaman Layanan tetap kartu lengkap.
8. **Hierarki Dashboard (UXA-10).** Pengajuan kendaraan dan laporan berjalan memakai daftar ringkas seperti register surat: judul, status berteks, tim/PIC, dan umur. Panel tidak dipaksa sama tinggi.

Kriteria selesai: TypeScript, tes frontend, build, tes browser untuk spesifikasi terdampak (Chromium dan WebKit), pengukuran ulang waktu, dan tangkapan layar sebelum/sesudah.

### Fase 2 — berikutnya, perlu konfirmasi desain

- **Landing publik (UXA-12):** judul singkat dan tujuan halaman, gugus HP tanpa ikon ganda, dan daftar layanan sebagai alternatif gestur. Butuh keputusan karena mengubah DEC-061.
- **Baris daftar (UXA-11):** seluruh baris menjadi target, aksi sekunder lebih ringan, dan status English "Close" → "Closed" setelah memastikan istilah bisnis.
- **Surat Tugas English (UXA-07):** seluruh teks JSX modul ST melalui `t()`.
- **Pusat notifikasi (UXA-16):** baris ringkas dengan penanda belum dibaca yang lebih jelas.
- **Alur publik (UXA-13):** skeleton antar langkah formulir dan pelacakan.
- **Beranda per peran:** urutan bagian berdasarkan peran (misalnya Cashier/pos), batas tinggi HP.
- **Halaman detail:** ringkasan di atas (status, langkah berikutnya, penanggung jawab) seragam di semua modul.

### Fase 3 — perlu izin karena DEC-050 (performa)

- Profil waktu respons server (PHP built-in server, OPcache, koneksi DB) untuk UXA-14.
- Ilustrasi landing ke WebP/AVIF dan pemecahan chunk JS (UXA-15).
- Prefetch Inertia saat hover/tekan dengan invalidasi cache setelah perubahan data.

## Hasil Fase 1

| Skenario | Sebelum | Sesudah |
|---|---|---|
| Buka `/` sampai dapat dipakai | 4.313 ms | 1.950 ms |
| Klik **Sign In** sampai formulir dapat diisi | 4.020 ms | 382 ms |
| Muat ulang `/` | 4.713 ms | 582 ms, intro tidak diputar ulang |
| `/login` dengan *reduced motion* | 4.523 ms | 557 ms |
| Tanda klik navigasi setelah login | setelah server menjawab (0,6–2,0 dtk) | 58–151 ms, skeleton setelah 300 ms |

Waktu respons server tidak berubah (0,6–1,7 detik; Fase 3). Tinggi Beranda HP 3.700 px (sebelumnya 4.699), Beranda desktop 2.035 px (2.338), dashboard ADM desktop 2.026 px (3.000). Pemindaian terjemahan: 0 kunci hilang dari 1.357. Login desktop memakai satu kanvas; logo dan **← Layanan** kembali ke layanan publik.

Verifikasi: build dan graph lulus. Spec browser terdampak (public-services, ux-enhancement, spacing-dashboard, quality-drafts, st-local, header-branding, mobile-simplicity) dijalankan di QA 8090 Chromium: 27 lulus, 12 gagal, 1 dilewati (25,2 menit). Gagal: header-branding (2), public-services carousel/reduced motion/identitas (3), quality-drafts pemulihan navigasi (1), spacing-dashboard (3, login tidak sampai /home), ux-enhancement (3). Belum diperbaiki; WebKit belum dijalankan.

### Lanjutan 9 Desember 2026

- Intro hanya di halaman depan `/`; `/login` dan tautan formulir/pelacakan langsung terbuka tanpa intro (form siap ±0,7 detik).
- Carousel desktop: lima posisi terlihat selalu lima layanan berbeda dalam urutan tetap (sebelumnya Feedback/Temuan ganda).
- Skeleton navigasi tidak menggulir halaman; Back memulihkan posisi daftar (terukur 528 px sebelum dan sesudah).
- Arahan jarak dan garis pemisah (prinsip 7): daftar dashboard, riwayat, notifikasi, bagian formulir, pengaturan, sidebar, footer, dan kepala panel publik tanpa garis; celah header 12 px.
- Sidebar didesain ulang (utilitas di bawah, aktif = latar lembut + ikon aksen) dan teks merek berulang dihapus (footer setiap halaman, eyebrow Beranda dan login).
- Hasil spec browser: lihat `worklog.md` 9 Desember 2026.
