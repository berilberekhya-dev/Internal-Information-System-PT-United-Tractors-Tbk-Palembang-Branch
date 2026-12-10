## Perubahan panduan DEC-053 — 2026-10-16

Kendaraan holder/dinas di luar portal; bagian historis di bawah tidak mengaktifkannya kembali. Simulasi baru memakai kendaraan bersama saja. Satpam mencoba /gate melalui perangkat dipasangkan dan shift PIN personal; pengelola mengonfirmasi posisi awal berdasarkan pemeriksaan fisik. Register: Secretary mencatat/mengoreksi/membatalkan dengan alasan; ADH membaca. Laptop notifications di Settings pada localhost/HTTPS, email masih nonaktif. [Tugas tambahan dan batas](verification-notifications-letters-gate-2026-10-16.md). UAT manusia belum dijalankan.

# Panduan simulasi prepilot ADM

Data fiktif dan akun dari katalog lokal ignored. Mulai dari [runbook](prepilot-adm-runbook.md). Isi hasil nyata pada [matriks](pilot/prepilot-adm-scenarios.csv); status manusia masih not_run. Tes otomatis tidak menggantikan signoff peserta.

## Cara sesi berjalan

Fasilitator siapkan ADH/GA/IT/pelapor/Security pada browser terpisah; jangan menukar akun di satu sesi aktif. Login role peserta, jalankan tugas umum dan tugas khusus di bawah. Aktor pendukung masuk memakai akun sendiri. Katalog objek/ID/holder/approver/nomor/SN ada pada .runtime/prepilot-adm/scenario-data.json. Unit dinas2–8/44 tidak lagi untuk pengajuan; kendaraan bersama10–17 dapat dipakai perrole; pilih aset6–11 yang masih kosong sesuai kondisi saat sesi. Gunakan unit/aset fiktif yang sesuai katalog; tidak ada booking/akhir tanggung jawab kendaraan atau auto-close kasus; masuk pos hanya posisi fisik.

Bila hasil berbeda, buka Layanan → Feedback & Bug, pilih Bug, isi judul, pilih halaman/modul, jelaskan masalah pada Uraian dan isi Hasil yang diharapkan; screenshot opsional. Bila perlu merujuk tugas simulasi, tulis ID tugas pada Uraian. Tidak ada kolom kode skenario/langkah/hasil aktual terpisah sesuai DEC-052. Ide bukan bug terhadap aturan yang sudah disepakati. Semua peserta login membaca feedback; jangan lampirkan password/data sensitif.

## Tugas umum untuk setiap delapan role

### ADM-M-ROLE-01 — Akun dan akses

Ganti ROLE dengan kode jabatan peserta. Coba ID/password salah, lalu akun dari katalog lokal; lihat profil, logout dan Back.

Hasil: Login salah ditolak; login benar masuk; logout tidak membuka halaman privat. Identitas/role benar; halaman/file privat meminta login.

### ADM-M-ROLE-02 — Beranda dan scope

Ganti ROLE dengan kode jabatan peserta. Buka Beranda/Layanan; cari layanan pribadi; coba ruang dept/admin di luar hak.

Hasil: Navigasi dan pekerjaan sesuai hak. Tidak ada kewenangan otomatis; data scope lain tetap dibatasi server.

### ADM-M-ROLE-03 — Personalisasi

Ganti ROLE dengan kode jabatan peserta. Pengaturan → Personalisasi: terang, gelap, ikuti perangkat, ID/EN; reload.

Hasil: Tema/bahasa/perangkat dan reload. Preferensi tersimpan; kontrol hanya di Personalisasi.

### ADM-M-ROLE-04 — Kendaraan bersama

Ganti ROLE dengan kode jabatan peserta. Pilih unit bersama belum punya P2H sah hari ini; isi P2H/foto/fitness/consent; minta ADH approve; buka Security.

Hasil: Full pertama, pending dan persetujuan. Pending belum memindahkan tanggung jawab; approval memindahkan; foto/consent/history tersimpan.

### ADM-M-ROLE-05 — Kendaraan dinas

Ganti ROLE dengan kode jabatan peserta. Buka tautan lama kendaraan dinas/holder dari katalog dan coba pengajuan.

Hasil terbaru DEC-053: kendaraan di luar layanan portal, pengajuan ditolak dengan pesan jelas; histori lama tetap sesuai akses. Ekspektasi holder otomatis sebelumnya sudah digantikan.

### ADM-M-ROLE-06 — Kendaraan lanjutan

Ganti ROLE dengan kode jabatan peserta. Setelah izin sah hari WIB sama ajukan Quick; buat pengajuan lain untuk reject/cancel; minta GA edit unit pending lalu refresh.

Hasil: Quick, reject, cancel dan stale. Quick hanya sesudah P2H sah; alasan/versi/revisi utuh; borrower lama tidak ditimpa pending.

### ADM-M-ROLE-07 — Keselamatan

Ganti ROLE dengan kode jabatan peserta. Pada unit fiktif isi item bermasalah atau tidur kurang5jam/tidak bugar, submit foto/consent.

Hasil: Held tanpa izin. Tidak memberi izin; status held/pesan terlihat; tanggung jawab lama tetap.

### ADM-M-ROLE-08 — Tiket IT

Ganti ROLE dengan kode jabatan peserta. Buat tiket untuk PC/Notebook/Printer/PDT/UPS/Monitor/Smartphone/Lainnya; Lainnya isi teks; coba tanpa teks wajib.

Hasil: Semua jenis perangkat dan Lainnya. Jenis tersimpan; pilihan tidak memerlukan master aset; validasi jelas tanpa kehilangan isian.

### ADM-M-ROLE-09 — Hasil IT

Ganti ROLE dengan kode jabatan peserta. Buat tiket; Irawan tetapkan PIC dan kirim hasil tanpa foto; pelapor tolak beralasan; PIC kirim ulang dengan foto; pelapor terima.

Hasil: Tanpa foto, tolak lalu terima. Menunggu verifikasi tetap open; hanya pelapor menutup; hasil/foto lama/baru tetap tersimpan.

### ADM-M-ROLE-10 — Temuan GA

Ganti ROLE dengan kode jabatan peserta. Buat temuan GA dengan foto; GA tetapkan PIC, coba sama, alihkan PIC; hasil wajib foto; pelapor terima/tolak.

Hasil: Bukti, PIC, alihkan PIC dan verifikasi. PIC sama no-op; pengganti/hasil punya history; temuan tanpa bukti ditolak.

### ADM-M-ROLE-11 — Temuan lintas tim

Ganti ROLE dengan kode jabatan peserta. Buat temuan; tim GA alihkan ke K3 dengan alasan; PIC K3 menangani; coba pengalihan saat menunggu verifikasi.

Hasil: Pengalihan tim dan batas tahap. PIC lama kosong saat tim berubah; history/akses mengikuti tim; batas tahap ditaati.

### ADM-M-ROLE-12 — Draft dan koneksi

Ganti ROLE dengan kode jabatan peserta. Isi tiket/temuan/kendaraan sampai draft tersimpan; keluar/buka lagi dari Beranda; coba dua tab/offline/retry dan Back saat belum aman.

Hasil: Simpan/resume/isian/foto/retry. Isian/foto pulih; konflik jelas; consent kendaraan tidak dipulihkan tercentang; kiriman tidak ganda.

### ADM-M-ROLE-13 — Aset

Ganti ROLE dengan kode jabatan peserta. Daftarkan nomor+SN: aset kosong, sendiri, orang lain, salahSN dan nomor tidak dikenal; minta IT proses konflik.

Hasil: Cocok/kosong/konflik/tidak dikenal. Klaim sesuai aturan; alokasi lama tetap sampai keputusan IT; history terlihat.

### ADM-M-ROLE-14 — Stock taking

Ganti ROLE dengan kode jabatan peserta. Buka kampanye aktif; konfirmasi aset pengguna/PIC sendiri; coba ulang dan bandingkan filter/progres.

Hasil: Konfirmasi periode dan target. Satu konfirmasi per target; scope/denominator benar; tidak bisa konfirmasi aset di luar hak.

### ADM-M-ROLE-15 — Informasi/showcase

Ganti ROLE dengan kode jabatan peserta. Cari/filter informasi/pencapaian; buka bukti; Secretary tarik publikasi lalu coba URL file lama.

Hasil: Baca publikasi dan file. Konten published lintas dept; draft/file withdrawal ditolak pembaca; training bukan otomatis qualification.

### ADM-M-ROLE-16 — Notifikasi

Ganti ROLE dengan kode jabatan peserta. Tutup modal tanpa membuka pesan; klik pesan menuju transaksi; cek status dibaca dan halaman notifikasi berikutnya.

Hasil: Tujuan/read/pagination. Menutup tidak read-all; target benar; status dibaca setelah halaman berhasil terbuka.

### ADM-M-ROLE-17 — Feedback

Ganti ROLE dengan kode jabatan peserta. Layanan → Feedback & Bug; kirim ketiga jenis dengan kode simulasi; coba5gambar/terlalu besar; komentar laporan peserta lain; edit laporan sendiri saat Backlog.

Hasil: Bug/Ide/Lainnya, screenshot dan komentar. Laporan/screenshot/discussion tersimpan; semua login membaca; hanya pengelola mengubah status.

### ADM-M-ROLE-18 — Perangkat dan fokus

Ganti ROLE dengan kode jabatan peserta. Ulangi layar sempit, landscape, resize, scrollwheel, Tab/Escape/backdrop, modal panjang dan keyboard HP.

Hasil: HP/tablet/desktop/scroll/dialog. Tidak overflow/blank/scroll terkunci; input/fokus/aksi terjangkau. Perangkat fisik dicatat sendiri.

## ADH

Login: `adh.demo`. Password baca katalog lokal; tidak ada password di panduan ini. Jalankan ADM-M-ADH-01 sampai18, lalu tugas berikut.

### ADM-P-ADH-01 — Approval dan dashboard

Tinjau bukti/consent full, approve/reject; cocokkan dashboard ke daftar sumber; coba approval di luar penunjukan.

Hasil: Keputusan hanya perunit yang ditunjuk; angka/status/borrower sesuai transaksi.

### ADM-P-ADH-02 — Head/broadcast

Baca dept lain; broadcast ADM; periksa peserta dept lain.

Hasil: Head membaca tanpa otomatis edit; broadcast ADM bukan cabang; BM pendukung menguji scope cabang.

## SECRETARY

Login: `secretary.demo`. Password baca katalog lokal; tidak ada password di panduan ini. Jalankan ADM-M-SECRETARY-01 sampai18, lalu tugas berikut.

### ADM-P-SECRETARY-01 — Informasi CRUD

Buat training/pencapaian/pengumuman draft; edit/publish/withdraw; coba tanggal/filter.

Hasil: Pembaca hanya published; draft/edit tetap editorial.

### ADM-P-SECRETARY-02 — Showcase CRUD/bukti

Buat training/qualification/achievement; PDF/gambar; ganti/hapus lampiran; publish/withdraw dan URL langsung.

Hasil: Konten/bukti sesuai hak; file lama tidak hilang pada save gagal.

### ADM-P-SECRETARY-03 — Register nomor surat bersama

Mengikuti DEC-053/056, menggantikan simulasi prototipe browser sebelumnya. Catat nomor/tanggal/perihal/tujuan fiktif, cari/filter, koreksi dengan alasan, coba nomor ganda dan batalkan dengan alasan. ADH membaca catatan yang sama tanpa kontrol edit.

Hasil: register PostgreSQL tersimpan lintas perangkat, nomor ganda ditolak, histori koreksi/pembatalan tetap. Nomor manual; belum ada penerbitan otomatis atau sinkronisasi Excel/SharePoint.

## CASHIER

Login: `cashier.demo`. Password baca katalog lokal; tidak ada password di panduan ini. Jalankan ADM-M-CASHIER-01 sampai18, lalu tugas berikut.

### ADM-P-CASHIER-01 — Batas layanan pribadi

Coba data/file laporan orang lain serta tombol/URL admin dan feedback status.

Hasil: Tidak terbuka data operasional privat atau tindakan pengelola; feedback bersama tetap dapat dibaca.

## GA_OFFICER

Login: `ga_officer.demo`. Password baca katalog lokal; tidak ada password di panduan ini. Jalankan ADM-M-GA_OFFICER-01 sampai18, lalu tugas berikut.

### ADM-P-GA_OFFICER-01 — Master kendaraan CRUD

Buat/edit unit shared saja; approver/pengganti/perlengkapan; official historis tidak diaktifkan; coba plat ganda/akun nonaktif; nonaktifkan unit fiktif.

Hasil: Validasi jelas; perubahan versi mengharuskan P2H baru; histori/borrower tetap.

### ADM-P-GA_OFFICER-02 — Tim GA/PIC

Tetapkan, alihkan PIC, alihkan tim beralasan; hasil dengan bukti dan verifikasi pelapor.

Hasil: No-op PIC sama; riwayat aktor/tim/PIC utuh; close oleh pelapor.

## GA_MAINTENANCE

Login: `ga_maintenance.demo`. Password baca katalog lokal; tidak ada password di panduan ini. Jalankan ADM-M-GA_MAINTENANCE-01 sampai18, lalu tugas berikut.

### ADM-P-GA_MAINTENANCE-01 — Pekerjaan tim GA

Ambil penugasan PIC, hasil/foto, penolakan hasil dan perbaikan ulang; coba master kendaraan tanpa capability.

Hasil: Tim/PIC berwenang menangani; master tetap dibatasi capability.

## IT_OFFICER

Login: `it_officer.demo`. Password baca katalog lokal; tidak ada password di panduan ini. Jalankan ADM-M-IT_OFFICER-01 sampai18, lalu tugas berikut.

### ADM-P-IT_OFFICER-01 — Tiket/PIC IT

Tetapkan Irawan, coba ulang, alihkan ke Dimas; kirim hasil tanpa/denganfoto; pelapor memverifikasi.

Hasil: PIC aktif valid; alihkan berbeda bahasanya; hasil tetap open sampai diterima.

### ADM-P-IT_OFFICER-02 — Master aset CRUD/mitra

Buat/edit nomor/SN/merek/kondisi/lokasi/penggunaUT/mitra/PICUT; duplikasi/tanpaPIC; proses klaim approved/rejected/stale.

Hasil: Identitas unik/PIC aktif; konflik tidak menimpa alokasi lama sebelum keputusan.

### ADM-P-IT_OFFICER-03 — Stocktake pengelola

Buat periode/target, coba targetganda/periodeinvalid; detail/filter/progres; konfirmasi sebagai PICUT mitra.

Hasil: Kampanye/target/konfirmasi valid dan history sekali.

### ADM-P-IT_OFFICER-04 — Akun dan tim

Buat/edit/reset/nonaktif/aktifkan akun fiktif; alasan/dampak; penghapusan anggota PICopen; coba role sistem.

Hasil: Sesi dicabut sesuai perubahan; tanggung jawab tidak otomatis pindah; system role hanya Superadmin.

## AR_OFFICER

Login: `ar_officer.demo`. Password baca katalog lokal; tidak ada password di panduan ini. Jalankan ADM-M-AR_OFFICER-01 sampai18, lalu tugas berikut.

### ADM-P-AR_OFFICER-01 — Batas layanan pribadi

Coba data/file laporan orang lain serta tombol/URL admin dan feedback status.

Hasil: Tidak mendapat hak IT/admin/approval hanya karena jabatan; layanan pribadi lengkap.

## SECURITY

Login: `security.demo`. Password baca katalog lokal; tidak ada password di panduan ini. Jalankan ADM-M-SECURITY-01 sampai18, lalu tugas berikut.

### ADM-P-SECURITY-01 — Status kendaraan dan koneksi

Cari plat/izin/kondisi/borrower; putus koneksi/timeout; sambungkan dan cek ulang setelah approve/master berubah.

Hasil: Izin lama tidak dianggap sah saat belum terverifikasi; Security tidak memberi approval otomatis.

## Pengelola sistem

`superadmin.prepilot`: password fixture bersama sesuai DEC-054, tanpa ganti password wajib saat login; kelola akun/tim/master/info/Security/feedback. Coba membuat role Developer, mencoba menghapus Superadmin aktif terakhir, dan mencabut sesi setelah hak berubah. Bukan head/approver/PIC/verifikator otomatis.

`developer.prepilot`: password fixture bersama sesuai DEC-054, tanpa ganti password wajib saat login; gunakan Feedback. Baca daftar semua laporan, cari/filter/pagination, kelola tujuh status dengan alasan/ringkasan/cara uji. Uji komentar peserta, konflik dua tab, no-op status sama, arsip/pulihkan dan URL lampiran, ekspor Markdown/CSV. Halaman admin harus ditolak.

## Hasil yang dicatat

Per skenario: actual_result, pass/fail/blocked, tester, waktu WIB, evidence_ref dan issue_id. Jangan mengisi hasil yang belum dicoba. Catat perangkat/browser/portrait/landscape, keraguan pengguna, waktu tugas dan pemulihan. Perangkat fisik/kamera/keyboard/safearea/zoom serta off-server/SOP/data nyata tetap bukti terpisah.

Perubahan ide/bisnis tetap Backlog sampai disetujui. Pengelola menutup feedback setelah mempertimbangkan komentar pengujian, bukan peserta mengubah status sendiri.

## Panduan surat terbaru — DEC-057
Semua peserta: Layanan Bersama → Register nomor surat keluar → Tambah register → isi enam field → periksa dialog → Daftarkan surat. Nomor tampil setelah berhasil, dapat disalin/dibuka; tabel peserta hanya milik akun sendiri, walau nama pemohon diketik nama lain.
Secretary: tabel seluruh peserta, Edit untuk koreksi dengan alasan, Batalkan tanpa menghapus nomor/histori. Jenis/tahun salah memerlukan batal+register baru. ADH: tabel seluruh peserta tanpa edit/batal. Head lain/Superadmin tidak mendapat akses seluruh register. [Rencana23](23-outgoing-letter-register-plan.md). Simulasi tetap fiktif dan belum menandai UAT manusia selesai.
