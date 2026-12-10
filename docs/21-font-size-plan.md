# Ukuran teks Small, Medium, Large

Sumber: rencana pengguna disetujui untuk implementasi2026-10-19. DEC-055 memperluas Personalisasi DEC-044 dan layout DEC-045; implementasi/verifikasi teknis selesai dan aktif pada prepilot. [Hasil/batas](verification-font-size-2026-10-19.md).

| ID | Perilaku dan penerimaan |
|---|---|
| FONT-001 | Personalisasi saja: radio Kecil/Sedang/Besar, preview judul/kalimat/label, keyboard/fokus, pilihan aktif dan wrap |
| FONT-002 | Small90%, Medium baseline/default, Large120%; dasar<=12 tidak mengecil pada Small, lainnya minimum12; input>=16 dan kontrol utama>=44 |
| FONT-003 | Akun/cookie menyimpan pilihan; login cookie/defaultMedium, akun sendiri menang setelah login, gate cookie browser; atribut sebelum paint |
| FONT-004 | PATCH /preferences kompatibel klien lama, field font_size opsional/preserve; save berurutan, rollback, abort/isolate pergantian akun |
| FONT-005 | Tipografi semua keluarga halaman/inline/responsive memakai token rem; navigation breakpoints/headeractual/modalSafari/draft/scroll/zoom tetap; QA dan rollout prepilot setelah backup |

Tipe FontSize small/medium/large dan Preferences.font_size. Migrasi additive000011 menambah users.font_size defaultmedium. Cookie portal_font_size mengikuti pola privat tema/bahasa. Logo/ikon/gambar/QR, template email dan ekspor tidak diskalakan. Token resources/css/typography.css memisahkan ukuran teks dari geometry di adaptive.css; root browser tidak dizoom/transform.

Uji tiga ukuran/dua tema/ID-EN/lebar320,390,600,759,760,820,1023,1024,1366,1920 dan landscape pendek. Backend PostgreSQL ut_portal_test/browserQA8090 terpisah; Chromium/WebKit, typecheck/frontend/build/Pint; password/data tidak reset. Backup sebelum migrasi prepilot; demo lama di luar rollout. Hasil hanya dicatat setelah verifikasi, physical/UAT terpisah.
