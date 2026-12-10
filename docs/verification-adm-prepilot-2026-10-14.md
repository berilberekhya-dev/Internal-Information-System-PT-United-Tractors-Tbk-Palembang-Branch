# Verifikasi prepilot ADM — 14 Oktober 2026

Implementasi mengikuti keputusan pengguna [DEC-049](decisions.md) dan [rencana19](19-adm-prepilot-plan.md). Data fiktif prepilot dipisahkan dari demo lama, QA backend dan QA browser. Peralihan localhost8000/Wi-Fi8002 dimajukan atas permintaan pengguna agar laptop lain dapat mencoba selama audit. Ini belum merupakan signoff pilot operasional nyata.

## Perubahan yang tersedia

Feedback & Bug muncul pada Layanan Bersama, dengan daftar/count/filter/pagination, formulir tiga jenis, screenshot, komentar peserta, riwayat aktor/waktu WIB, owner edit Backlog, tujuh status pengelola, arsip/pulihkan serta ekspor Markdown/CSV. Idempotensi, revision conflict, transaksi lampiran/audit/outbox dan otorisasi server diuji.

Superadmin dan Developer terpisah dari 23 jabatan perusahaan. Capability efektif dikirim server; hanya Superadmin mengelola akun sistem, akses terakhir dilindungi dan perubahan hak mencabut sesi. Role sistem tidak melewati policy approval/PIC/verifikasi/broadcast.

Prepilot memakai `ut_portal_prepilot_adm` dan `.runtime/prepilot-adm`. PostgreSQL tetap loopback55432. Folder dedicated berisi lampiran privat, konfigurasi, log, backup terenkripsi, ekspor dan katalog akun ignored. Berkas database aktif tetap dikelola PostgreSQL. Bootstrap/importer rerun mempertahankan data. Demo lama tetap tersedia melalui pilihan lingkungan; migrasi additive pada demo didahului backup/restore dan fingerprint pengguna/transaksi/histori cocok.

## Inventaris dan panduan

[Inventaris route](pilot/prepilot-adm-routes.csv) memuat83route aplikasi dan policy/module terkait. [Matriks skenario](pilot/prepilot-adm-scenarios.csv) memisahkan kasus otomatis dari159tugas simulasi manusia:18tugas umum per delapan role plus15tugas khusus. [Panduan role](prepilot-adm-simulation-guide.md) menyediakan prasyarat, aktor pendukung, langkah dan hasil. Katalog objek/akun berada pada folder ignored.

Jumlah testcase bukan jumlah seluruh kombinasi input yang mungkin. Sebuah testcase mencakup beberapa assertion/keadaan. Referensi modul pada inventaris bukan klaim semua endpoint dijalankan melalui browser. Status manusia tetap `not_run` sampai peserta benar-benar mencoba; daftar UAT lama tidak diisi dari otomatis.

## Temuan audit dan koreksi

| ID | Temuan | Koreksi dan bukti |
|---|---|---|
| PP-BUG-001 | ID bertitik ditolak admin | Regex Unicode/titik/underscore/dash, unik tetap; FeedbackTest/PrepilotCrudTest. |
| PP-BUG-002 | Prototipe surat melempar saat storage penuh | Catch/pesan, contoh tetap dalam memori; browser storage quota. |
| PP-BUG-003 | Superadmin ditolak Kesiapan Data | Gate memakai capability efektif; Superadmin200/Developer403 backend/browser. |
| PP-BUG-004 | Signed storage melewati login | Serve disk local dinonaktifkan; tes sebelum200, sesudah404. Semua bukti tetap lewat policy /attachments. |
| PP-BUG-005 | Tombol kirim HP berpindah sebelum klik selesai | Blur mengubah posisi bottomnav dan scroll701→616; pointerup mengenai figure. Geometry ditahan sampai click/cancel/fallback, tanpa mengganti aturan keyboard/pinchzoom. Reproduksi WebKit gagal sebelum fix; lima kiriman berulang berhasil setelahnya, regresi mouse-hold dengan/tanpa screenshot. |

Lima laporan perbaikan bersumber **Audit otomatis** dan berstatus **Ready for Test**. Temuan performa PP-PERF-001 tetap **Backlog**. Status itu tidak menyatakan UAT manusia selesai atau feedback Closed. Pengelola dapat menilai komentar peserta sebelum menutup.

## Hasil dan bukti otomatis

Backend PostgreSQL:130/130tes,1.449assertions; concurrency dua proses7/7tes,35assertions. Frontend11/11; TypeScript, Pint dan build lulus. JUnit/TAP/build log disimpan di `work/prepilot*` ignored, tanpa menyalin secrets.

Chromium baseline83:81pass/2fixturefailure; password QA lama terlalu pendek untuk pemulihan password min12. QA baru memakai password independen; kedua affectedcase lulus2/2. Matrix tambahan seluruh keluarga halaman/management form2.176pemeriksaan layout lulus. Ini koreksi fixture, bukan perubahan password demo/prepilot.

WebKit awal21:10pass/11fail. Penyelarasan locale dengan server dan fokus native select memperbaiki interaksi terlalu dini. Regresi berikut21:15pass/6fail menemukan retarget tombol HP dan permintaan notifikasi terpotong oleh navigasi penuh cepat. Setelah fix15:14pass/1selectinteractionfailure; Secretary rerun dengan form/network siap lulus. Semua percobaan gagal tetap diarsipkan, tidak dihitung lulus sebelum rerun. Hasil akhir melalui suite dan affected rerun: 85 skenario Chromium dan 23 WebKit, seluruh 108 hasil terbaru lulus. Regresi Chromium akhir 18/19 lulus; locator arsip beradu dengan label riwayat yang baru diterjemahkan, lalu affected rerun 1/1 lulus. WebKit final affected 3/3 lulus. Tiap engine menjalankan 2.176 pemeriksaan layout seluruh keluarga halaman; tombol HP, keyboard/modal, draft/retry, foto, kendaraan HTTP tidak aman dan scroll wheel juga lulus. Semua kegagalan awal tetap diarsipkan. [Screenshot QA yang ditinjau](evidence/prepilot-feedback-phone.png).

## Persistensi dan restore

Restart layanan setelah sesi12Oktober mempertahankan feedback. Backup final14Oktober diverifikasi ke database `ut_portal_restore_*` dan folder baru:26users,44vehicles,6 feedback / 1 komentar / 22 events, 6 referensi lampiran dan 7 file privat. Count, SHA256 file, digest pengguna/transaksi/feedback, relasi aktor/komentar dan capability sistem cocok. Importer rerun `created=0` serta digest sumber tetap. Ekspor MD/CSV tersedia pada `.runtime/prepilot-adm/exports`.

Diagnostic runtime menunjukkan database/storage/disk/worker/scheduler/backup sehat, failed jobs0 dan pending outbox0. Backup laptop terenkripsi, key terpisah dari folder arsip; off-server/physical disaster recovery belum diuji. Sumber aktif tidak ditimpa oleh restore.

## Pengukuran beban dan arahan terbaru pengguna

| Sesi | Request / unggahan | Error / duplikasi | p95 sebelum / sesudah OPcache |
|---|---|---|---|
| 8 ADM | 146 / 2 | 0 / 0 | 6.165 / 2.845 ms |
| 20 | 365 / 5 | 0 / 0 | 16.033 / 7.609 ms |

Hash screenshot serta retry idempotent cocok. Target p95 non-upload 1.000 ms belum terpenuhi; dua baris matriks berstatus target_not_met, bukan pass. OPcache yang sudah dibundel PHP diaktifkan pada proses HTTP saja, timestamp validation tetap aktif; tidak mengganti stack, mengurangi kekuatan password, atau memasang aplikasi. Preview8000/8002 diaktifkan dengan konfigurasi teruji; worker/scheduler/data tetap. Ini simulasi API serentak pada laptop, bukan peserta fisik atau kapasitas produksi.

Pengguna meminta menghentikan fokus performa karena batas pemakaian. Benchmark/optimasi tambahan dihentikan; PP-PERF-001 tetap Backlog sampai diminta lagi. Tidak menghapus hasil yang sudah diukur.

## Hasil matriks akhir

83 route aplikasi, 260 kasus otomatis: 137 backend/concurrency pass, 108 browser pass, 11 frontend pass, 2 operasi pass, dan 2 target beban belum terpenuhi. 159 tugas manusia tetap not_run; tidak dihitung lulus. Implementasi fungsional tersedia untuk prepilot; tidak mengklaim seluruh penerimaan performa/perangkat/UAT selesai.

## Batas dan langkah peserta

WebKit portable bukan iPhone fisik. Firefox tidak tersedia pada runtime yang diperiksa; tidak dipasang untuk mengarang bukti. Kamera/keyboard nyata, safearea/zoom Android/iPhone, keterjangkauan laptop lain pada jaringan kantor, usability dan UAT peserta tetap harus dicatat tersendiri. Gate data asli/SOP/P2H/hosting-TLS/operator/off-server tetap terbuka.

Mulai sesi melalui [runbook](prepilot-adm-runbook.md). Alamat aktif saat pemeriksaan: `http://127.0.0.1:8000/login` dan `http://192.168.100.50:8002/login`; IP dapat berubah. Password awal hanya pada katalog ignored; role sistem wajib mengganti saat login pertama. Tidak ada deployment eksternal, reset akun, perubahan firewall atau QA Wi-Fi tambahan.
