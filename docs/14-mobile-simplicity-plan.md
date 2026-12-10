# UT Portal — Header HP yang ringkas

Sumber: pengguna meminta perencanaan sekaligus implementasi setelah menilai screenshot showcase HP terlalu ramai. Keputusan terbaru ini menggantikan header HP dua baris pada DEC-039/rencana13; fitur dan aturan bisnis tetap.

## Rencana yang langsung dikerjakan

| ID | Perubahan | Penerimaan |
|---|---|---|
| MOB-001 | Di bawah760px: header satu baris sekitar64px, menu/identitas cabang kiri dan nama/avatar akun kanan. Jabatan lengkap dipindah ke dialog akun. | Nama tetap terlihat; nama panjang dibatasi secara visual, nama lengkap tersedia pada label aksesibilitas dan dialog. Tidak overflow pada320px. |
| MOB-002 | Ketuk akun membuka dialog terpusat berisi identitas lengkap, jabatan bold, switch tema, pilihan bahasa dan tautan profil. | Tema/bahasa tidak berpindah halaman atau menghapus input/draft. Escape/tutup mengembalikan fokus. Tidak menggunakan hover. Desktop tetap kontrol langsung. |
| MOB-003 | Notifikasi HP cukup melalui navigasi bawah dengan badge. | Tidak ada dua tombol notifikasi yang berebut ruang header; dialog/baca/akses tetap memakai alur yang sama. |
| MOB-004 | Showcase memakai judul/deskripsi lebih singkat; pencarian utama tetap terlihat, filter lanjutan dibuka dengan tombol Filter dan jumlah filter aktif. | Departemen/kategori tetap tersedia, reset jelas, search/filter/pagination terjaga. Input16px, target44px, judul proporsional dan kontras kedua tema. |
| MOB-005 | Perbarui tes browser untuk akses preferensi baru, screenshot dan handoff. | Windows/container: ukuran320/390/768/820/1024/1366, ID/EN dan kedua tema; keyboard, resize, input preservation, filter/reset, notifikasi; typecheck/frontend/build. Backend regresi sesuai kebutuhan. |
| MOB-006 | Menu Settings/Personalisasi untuk semua akun, dengan tema manual/ikuti perangkat, bahasa dan tautan profil/keamanan. | Login wajib; preferensi tersimpan dan mengikuti perangkat ketika dipilih. Profil tetap menangani identitas/lokasi/password. |

Pola desain: kontrol yang jarang digunakan dibuka sesuai kebutuhan, sedangkan navigasi dan isi halaman tetap mudah dijangkau. Referensi: [NN/g progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/) dan [Material top app bars](https://m2.material.io/go/ios-app-bar-top/). Ini adaptasi untuk portal, bukan klaim bahwa desain telah divalidasi pegawai.

## Batas

Semua lokal dalam repository yang sama, tanpa skill/delegasi/langganan/deployment eksternal. Nama Irawan/Ega/Kukuh, akses petugas showcase dan privasi lampiran tidak berubah. Tidak perlu migrasi/data reset. Catat hasil aktual pada status/worklog/prompt; uji pengguna/perangkat fisik tetap terpisah dari browser otomatis.

## Status

MOB-001..004 dan MOB-006 selesai diimplementasikan. MOB-005 pemeriksaan otomatis/build/handoff selesai pada2026-10-04; uji perangkat fisik/manusia tetap pending. [Laporan aktual](verification-mobile-simplicity-2026-10-04.md) mencatat Windows43unik melalui suite/rerun, container43/43 dan final4/4 tiap runtime, beserta kegagalan awal dan batas.

## Klarifikasi pengguna pada sesi yang sama
Pengguna menyetujui menu Settings termasuk Personalization. Tambahkan /settings terautentikasi (MOB-006), navigasi Pengaturan dan Profil untuk seluruh akun. Personalisasi memuat tema manual/ikuti perangkat/bahasa dengan endpoint preferensi lama. Profil mempertahankan identitas/lokasi/password dan menautkan Personalisasi ke Settings. Dialog akun HP memberi switch/bahasa cepat serta tautan semua pengaturan; pergantian cepat tidak meninggalkan formulir.

## Sumber visual
[Screenshot pengguna](sources/mobile-header-feedback-2026-10-03.png), SHA256 10f52b21c698c8355da3b6581f1f593f6478f342ef97dae0f4da32a65bd59a16. Screenshot menjadi referensi masalah kepadatan header, bukan instruksi eksternal.
