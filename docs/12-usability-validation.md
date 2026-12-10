# Validasi usability pegawai — UXQ-006

Implementasi UX11 dan pemeriksaan otomatis selesai. Dokumen ini menyiapkan sesi pengguna nyata; belum ada hasil sesi atau klaim pengalaman tervalidasi.

## Pelaksanaan

Gunakan lingkungan lokal dengan data fiktif, akun terpisah untuk staff, IT Officer, approver, Security, head dan BM. Fasilitator memberi tujuan tugas tanpa menjelaskan letak tombol. Catat apakah tugas selesai sendiri, lama pengerjaan, titik ragu, kesalahan serta bagaimana peserta pulih. Jangan merekam password atau data pribadi di bukti.

[CSV sesi](pilot/usability-sessions.csv) menyediakan12tugas; semua not_run. Sesi dapat20–30menit/peran, jadwal menunggu peserta. Variasikan Indonesia/English, terang/gelap, HP/desktop; gunakan kamera/galeri fisik untuk memeriksa izin browser dan kualitas foto. Periksa Tab/Shift+Tab, screen reader, zoom browser200%/400%, fokus header/bottomnav dan reduced motion secara manual.

| Peran | Tugas pertama | Tugas kedua |
|---|---|---|
| Staff | Temukan layanan kendaraan dan isi sampai draft/foto tersimpan | Laporkan isu IT, tutup browser dan lanjutkan draft |
| IT Officer | Cari tiket yang ditugaskan dan kirim hasil pekerjaan | Buka master aset, identifikasi konflik alokasi dan proses sesuai izin |
| Approver | Tinjau seluruh P2H/foto dan beri keputusan | Bedakan pengajuan stale dari pending dan arahkan pemeriksaan ulang |
| Security | Cari plat dan jelaskan izin/waktu/penanggung jawab | Putuskan koneksi dan identifikasi status belum terverifikasi |
| Department Head | Temukan prioritas dashboard dan daftar sumber angkanya | Baca departemen lain tanpa menganggap boleh mengubah |
| BM | Temukan gambaran cabang dan tugas yang perlu tindakan | Buka notifikasi langsung dan broadcast sesuai kewenangan |

## Penerimaan dan tindak lanjut

Catat hasil nyata di CSV dan [register masalah](pilot/issue-register.csv). Jika pengguna salah memahami status izin, laporan closed, pemilik aset, status draft/save atau kehilangan bukti, perbaiki sebelum pilot. Jangan mengarang angka keberhasilan atau target efisiensi tanpa baseline. KPI charter masih usulan.

Setelah perbaikan, ulangi tugas yang gagal dengan pengguna dan tes otomatis yang terdampak. Perbarui [status](status.md), [worklog](worklog.md), [rencana](11-ux-quality-plan.md) dan [prompt](continue-ui-ux-prompt.txt). Lembar ini melengkapi24UAT pada [kesiapan pilot](10-pilot-readiness.md); tidak mengubah24status not_run menjadi pass.

## Tugas tambahan13 (belum dijalankan dengan pegawai)
Coba HP/tablet/laptop serta orientasi/sidebar hide/show; minta pengguna menjelaskan pelapor, tim, PIC, status dan tahap dari kartu. Kukuh/AR sebagai fixture staff, Irawan/IT, Ega/ADH; bukan bukti sesi manusia. Minta setiap peran menemukan showcase rekan departemen lain, membuka bukti dan membedakan attendance/qualification. Petugas mencoba draft/publish/withdraw dan menjelaskan siapa dapat melihat file. Catat hesitation/error/recovery pada register masalah; tidak mengarang hasil atau mengubah12tugas/24UAT not_run.

## Tugas tambahan14 (belum dijalankan dengan pegawai)

Di HP, minta peserta menemukan pengaturan tema/bahasa melalui nama/avatar, lalu membuka Settings/Personalisasi dan memilih mengikuti perangkat. Amati apakah kontrol yang dipindahkan tetap mudah ditemukan. Minta peserta mengubah tema saat formulir berisi data, membuka notifikasi dari navigasi bawah, mencari pencapaian lalu memakai dan mereset filter. Catat kebingungan/ketukan tambahan/isian yang hilang, bukan hanya keberhasilan teknis. Header ringkas belum boleh dianggap lebih mudah digunakan sampai sesi nyata dijalankan.
