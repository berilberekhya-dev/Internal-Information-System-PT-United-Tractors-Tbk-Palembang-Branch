# Jarak portal, tabel adaptif dan ringkasan surat ADH — DEC-058

Disetujui pengguna 22 Oktober 2026. Memperluas UX-013/018, RESP-001–004 dan LETTER-004; aturan surat DEC-057 tetap.

## Keputusan pengguna

- Padding isi panel16px pada ruang sempit/24px pada ruang luas, tanpa menggandakan inset tabel/kartu. Antarpanel24px, label–nilai8px, riwayat16px.
- Kelompok tindakan/filter/footer memakai gap12px dua sumbu, membungkus dan target44px. Geometry berada di adaptive.css; intrinsic modal Safari dan guard tetap.
- Hapus tabel surat1580px dan lebar tiapkolom tetap. Tabel mengikuti konten; pembungkus isi compact sekitar120–160px, identitas220px, uraian320px maksimum. Kolom dapat menyusut; horizontal hanya dalam scroller. Kartu di bawah760contentpx, main maksimum1500px.
- Secretary prepilot secretary.demo menjadi Amanda Regita Fatris dengan update nama terarah, audit dan katalog ignored. Password, ID, hak, relasi dan snapshot historis tidak berubah. Demo lama tidak disentuh.
- Dashboard Operasional ADH menampilkan5surat terbaru berdasarkan waktu submit/ID, setelah angka sebelum rincian lain. Daftar nomor/pemohon/perihal/tanggal/status, detail dan Lihat semua; tidak ada edit/filter/pagination. Surat batal tetap terlihat. Role head lain tidak menerima props daftar lintas akun.

## Antarmuka dan data
ResponsiveRecords.Column mendapat size opsional compact/identity/text; pemanggilan lama kompatibel. Pembungkus sel dan kelompok aksi berbagi aturan geometry. Props Dashboard.letters opsional, hanya ADH, field minimum. Tidak ada migrasi/endpoint transaksi baru/perubahan penomoran.

## Verifikasi/penerapan
TypeScript/frontend/backend terkait pada PostgreSQL QA, format/buildgraph, browser Chromium/WebKit lintas keluarga halaman,8lebar320–1920/landscape pendek,2tema/IDEN/3font/sidebar, padding/tombol/fokus/modal/wheel. Data prepilot dibackup dan restore terpisah sebelum perubahan nama. Aktivasi8000/8002 sesudah pemeriksaan, auth otomatis localhost dan GET publik LAN terpisah. Tidak benchmark/reset/seed/password. Perangkat fisik/UAT terpisah.

Hasil aktual dan batas dicatat pada [verifikasi](verification-spacing-dashboard-2026-10-22.md); jangan menyimpulkan lulus dari rencana ini.
