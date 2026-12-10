# Perapian Feedback & Bug — DEC-052

Permintaan pengguna: wrap/padding responsif, hapus pencarian, formulir lebih ringkas dengan dropdown modul, dan status berbeda warna. FB-002 diperbarui tanpa migrasi, reset data/akun atau perubahan kewenangan.

## Hasil

- TypeScript, 11/11 tes frontend, Pint tiga berkas PHP terdampak, serta build lulus. Build akhir setelah konsolidasi CSS dan tambahan terjemahan juga lulus.
- PostgreSQL `ut_portal_test`: FeedbackTest 13/13, 219 assertions; FeedbackConcurrencyTest 2/2, 10 assertions. Cakupan mencakup formulir tanpa field legacy, harapan semua jenis, whitelist modul, edit modul lama tanpa menghapus metadata/history, validasi gambar, akses, revision dan idempotensi.
- Chromium 4/4 dan WebKit 4/4: kirim/edit Bug, komentar peserta, semua status, arsip/pulihkan, ekspor, validasi/koneksi gagal/retry dengan isian/foto dipertahankan, konflik dua pengelola dan guard navigasi.
- Layout daftar/form/detail: 180 kombinasi per engine, lebar 320,360,375,390,412,430,600,759,760,768,820,1023,1024,1366,1920px × terang/gelap × ID/EN. Tidak ada overflow horizontal halaman. Landscape820×390 diperiksa. Tujuh warna tab berbeda; pencarian dan isian lama tidak tampil pada formulir.
- Pemeriksaan build akhir di kedua engine: screenshot desktop1366/HP390 ditinjau, kolom Jenis71px dan Pelapor133px terbaca tanpa pemotongan kata pendek, teks tanpa spasi tidak menyebabkan overflow, scroll wheel halaman berfungsi. Screenshot berisi fixture QA, bukan data peserta.
- Health/login200 pada localhost8000 dan Wi-Fi192.168.100.50:8002; HTML menyertakan aset build terkini. Prepilot memakai database/folder yang sama; tidak ada migrasi/reset/password/seed atau pengujian benchmark.

## Percobaan awal dan batas

Awalnya PostgreSQL serta preview8000/8002 sedang mati. Percobaan backend13/13 menghasilkan connection refused/starting up, satu browser timeout lalu dihentikan, QA resume belum sehat. Runtime dipulihkan dengan skrip existing lalu seluruh pemeriksaan terkait diulang dan lulus. Pemeriksa screenshot awal memakai selector button[type=submit] yang tidak ada pada login; diperbaiki ke tombol login existing dan dijalankan ulang. Kegagalan awal tidak dihitung lulus.

QA browser tetap loopback8090/database terisolasi; `ut_portal_test` terpisah. Hasil emulasi/engine bukan bukti iPhone/Android fisik, laptop lain atau UAT manusia. Tidak menjalankan audit seluruh portal atau benchmark baru; DEC-050 tetap berlaku.

Laporan mesin dan screenshot lengkap hanya pada work/ ignored: feedback-refinement-chromium.json, feedback-refinement-webkit.json dan feedback-refinement-smoke-{engine}.json. Bukti tersaring: [daftar HP](evidence/feedback-refinement-phone.png), [formulir HP](evidence/feedback-refinement-form.png).
