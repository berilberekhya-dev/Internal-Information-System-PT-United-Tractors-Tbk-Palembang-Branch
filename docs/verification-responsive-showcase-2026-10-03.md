# Verifikasi layout adaptif dan showcase — 2026-10-03

Status: implementasi dan verifikasi teknis lokal selesai. Semua pekerjaan Windows8000/container8080, tanpa skill, delegasi, pembelian atau deployment eksternal. Sesi pegawai nyata belum dilakukan.

## Implementasi yang diverifikasi

Sidebar laptop >=1024px terbuka default, hide penuh, browser preference per akun. Mobile drawer close/outside/Escape/navigation/focus return; resize/orientasi tidak menghapus input. Identitas header kanan atas dengan role_name bold, dua baris pada layar sempit. Label record cards menurut content width<760px, tabel bila cukup; status, tahap dan history event dibedakan. Pola berlaku kasus, kendaraan, aset/claims, stocktake, admin/dashboard serta prototype surat. Filters/backscroll/drafts lama tetap.

Showcase Home semua akun <=3 published lintas departemen; katalog/search/filter/pagination/detail. Hanya manage_information mengelola editorial draft/publish/withdraw. File privat PDF/JPG/PNG/WebP <=10MB; direct file/download tetap policy publication/editor, audit dan transactional evidence rollback/replacement. Tiga nama Irawan/Ega/Kukuh diubah terarah; IDs/passwords/permissions/history tidak berubah. Tiga contoh pelatihan fiktif development tanpa sertifikat asli tersedia; training tidak otomatis qualification.

## Pemeriksaan kode dan browser

- Backend PostgreSQL58/647 assertions, termasuk7showcase/132; concurrency5/25; frontend9; Pint/TypeScript serta build Windows/Linux pass.
- Windows full40:39pass/1dialog test menangkap bounding box sebelum animasi selesai (0,4px melewati batas). Helper diperbaiki menjadi poll semua kondisi posisi sekaligus. Affected rerun5/5 pass. Seluruh40 skenario unik terverifikasi, bukan klaim satu run40/40.
- Container full40:39pass/1lost-response test menunggu preview foto terkonfirmasi melebihi assertion5s. Trace: create draft201/2586ms, request foto masih pending saat tes dihentikan. Isolated rerun tes asli tanpa perubahan1/1pass (1,7s) membuktikan retry kembali ke satu case yang telah commit. Bukti gagal tersimpan privat di .runtime/responsive-container-browser-initial; trace tidak dipublikasikan karena bisa memuat session/credentials. Seluruh40 skenario unik terverifikasi melalui suite/rerun; penyebab variasi latency belum dipastikan.
- Semua8viewport ×2bahasa ×2tema ×7modul =224kunjungan per runtime pass. Shell juga820x1180→1180x820, drawer focus/Escape/outside, reload preference, content-width cards, staff/head POV, publish/imageviewer/withdraw/direct-file authorization. Tes lama bisnis/draft/offline/response-loss/notifikasi tetap lulus.
- Percobaan matrix awal monolithic150s timeout setelah banyak navigasi; dipisah perviewport untuk isolasi/diagnosis. Screenshot HP390 dan desktop1366 diperiksa visual. [Ringkasan JSON](evidence/responsive-showcase-checks-2026-10-03.json), [Home HP](evidence/responsive-home-mobile.png), [laporan HP](evidence/responsive-ticket-mobile.png), [Home desktop](evidence/responsive-home-desktop.png).

## Backup, data dan runtime

Migration000005 diterapkan kedua runtime setelah encrypted backups, tanpa reset/seed. Windows backup sebelum perubahan: .runtime/ui-ux-backup-1790996781144. Container age backup/restore sebelum migration:23files/counts/digests match16s (.runtime/backup-verification-1790996964248); safety backup/invariance .runtime/responsive-container-backup-1790997276153. Perbandingan seluruh business history dan selected account IDs/passwords/permissions sebelum/sesudah migration/nama identik. Penambahan showcase dan transaksi browser sesudahnya dicatat sebagai fixture baru.

- Restore Windows sesudah showcase:6records,3showcase files,47total files,26drafts; counts/showcase/draft/history/preferences digests cocok, seluruhSHA256 cocok,2511ms. [Laporan](evidence/restore-responsive-windows-2026-10-03.json).
- Restore container age1.3.2:4records,1showcase file,29total files,16drafts; semua counts/digests/SHA256 cocok,16detik; health pulih percobaan pertama. [Laporan](evidence/restore-responsive-container-2026-10-03.json).

Restore DB/folder terpisah, tidak menimpa aplikasi. Lampiran showcase uji berupa image fixture pada editorial draft yang telah ditarik; PDF/download/rollback juga diuji backend. Berbeda jumlah snapshot karena dua DB dan transaksi browser terpisah. Kunci/snapshot pengujian lokal bukan arsip produksi/off-server/RPO/RTO.

Final image app e21fa9f6bf8aae6666d94c4cb95df5610fddae5e2d9ec65df00e4b93e31aba5a; web fadbe1a6f04fe71700f6cf8b6db667dfd61826e6939bbc0eeaf02a43f29b491b. Semua service berjalan; app/database healthy dan kedua endpoint /health mengembalikan ok. Volume dipertahankan. Build sempat tertahan automatic approval review usage-limit; sesudah user continue, build sukses, bukan unsafe rejection.

Dokumentasi akhir, status dan prompt akun baru telah diperbarui. Pemeriksaan102tautan lokal pada paket handoff tidak menemukan file hilang; CSV usability12/12 dan UAT24/24 masih not_run.

## Batas dan tahap berikutnya

Chrome dengan emulasi viewport, bukan perangkat fisik, Safari/Firefox, screen reader manual, zoom manual atau validasi pengalaman pegawai. Sampel keyboard/fokus/kontras/reduced-motion/reflow lulus.12usability dan24UAT tetap not_run. Data nyata/petugas, SOP/P2H, operator/hosting/TLS, backup off-server dan kapasitas server tujuan tetap gate pilot. RESP-001..004,SHOW-001..004,FIX-013 selesai teknis; VERIFY-013 bagian otomatis/build/restore selesai, bagian perangkat/manusia belum. Tidak mengklaim pengalaman terbaik atau pilot siap berdasarkan tes teknis.
