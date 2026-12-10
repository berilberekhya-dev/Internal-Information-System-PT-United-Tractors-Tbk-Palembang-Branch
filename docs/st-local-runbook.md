# Uji Surat Tugas di prepilot 8000

Gunakan [Pengajuan Surat Tugas](http://127.0.0.1:8000/public/services/surat-tugas) dan [login petugas](http://127.0.0.1:8000/login) pada laptop host. Approver dan Cashier memakai akun `.demo` prepilot. [Katalog password lokal](../.runtime/prepilot-adm/credentials.txt).

## Skenario utama mekanik sampai kas keluar

1. **Wahyu Hidayat** membuka **Ajukan Surat Tugas** dengan NRP `mechanic.demo` dan email `mechanic.demo@example.test`. Pilih **Kirim kode** dan masukkan enam digit yang tampil di layar. Isi tanggal perjalanan, tujuan, keperluan, dan uang muka uji Rp500.000. Tinjau, kirim, dan catat referensi `ST-…`.
2. **Waston** (`supervisor.demo`), **Edy** (`sdh.demo`), lalu **Ega** (`adh.demo`) masuk bergantian. Masing-masing membuka **Tugas Saya → Pengajuan Surat Tugas**, mencari referensi, dan mengonfirmasi **Setujui pengajuan** sesuai gilirannya. Setelah Ega setuju, status menjadi **Siap diproses Cashier**.
3. **Ocha** (`cashier.demo`) membuka referensi yang sama dari **Tugas Saya → Pengajuan Surat Tugas**. Periksa PDF A6 dan catat referensi simulasi, misalnya `UJI-ST-001`. Pilih **Konfirmasi ST telah diproses**. Status menjadi **ST telah diproses · Menunggu kas keluar**.
4. Ocha memilih **Konfirmasi kas keluar selesai**. Periksa **Administrasi selesai** pada riwayat. Wahyu membuka **Lacak Pengajuan** dengan email simulasi yang sama dan memastikan status akhir pada referensi tersebut.

Pemohon dan petugas boleh memakai dua tab pada browser yang sama: logout petugas tidak mengakhiri sesi pemohon, dan pemohon mengakhiri sesinya sendiri lewat **Akhiri sesi** (DEC-064). Logout tetap diperlukan saat berganti akun petugas. Untuk uji tambahan, **Dewi Anggraini** memakai `part_admin.demo@example.test` dengan NRP `part_admin.demo` untuk jalur PDH → ADH. **Kukuh** memakai `ar_officer.demo@example.test` dengan NRP `ar_officer.demo` untuk jalur ADH. [Bukti pengujian](verification-surat-tugas-2026-11-25.md#integrasi-prepilot-port-8000).

## Lab teknis terpisah

[Preview pengembangan 8096](http://127.0.0.1:8096/public/services/surat-tugas) memakai fixture `ST-LAB` untuk empat jalur otomatis dan dua SPV fiktif.

### Skenario di lab teknis

| Nama pemohon | NRP | Email simulasi | Urutan persetujuan |
| --- | --- | --- | --- |
| Agus Pradana | `ST-LAB-MEK-A` | `st-lab-mek-a@example.test` | SPV A → SDH → ADH |
| Wawan Setiawan | `ST-LAB-MEK-B` | `st-lab-mek-b@example.test` | SPV B → SDH → ADH |
| Bayu Ramadhan | `ST-LAB-PART` | `st-lab-part@example.test` | PDH → ADH |
| Rani Saputri | `ST-LAB-ADM` | `st-lab-adm@example.test` | ADH |
| Maya Nadira | `ST-LAB-BC` | `st-lab-bc@example.test` | BM → ADH |

Untuk mencoba alur terpendek, pilih Rani. Untuk melihat pergantian penanggung jawab, pilih Agus atau Wawan.

Nama petugas di lab memakai nama fixture awal. Sejak DEC-063, nama SPV, SDH, dan Cashier di prepilot 8000 adalah Waston, Edy, dan Ocha.

| ID login | Nama tampil |
| --- | --- |
| `ST-LAB-ADH` | Ega |
| `ST-LAB-BM` | Arif Pratama |
| `ST-LAB-CASHIER` | Siska Amelia |
| `ST-LAB-PDH` | Andi Kurniawan |
| `ST-LAB-SDH` | Aditya Wibowo |
| `ST-LAB-SPV-A` | Eko Purnomo |
| `ST-LAB-SPV-B` | Tari Mahendra, identitas uji untuk jalur kedua |

### Dari pengajuan sampai kas keluar di lab

1. Pilih **Ajukan Surat Tugas**. Masukkan nama, NRP, dan email dari baris yang sama. Pilih **Kirim kode**, isi enam digit yang muncul di layar, lalu pilih **Verifikasi email**.
2. Isi tanggal berangkat, tanggal kembali, tujuan, keperluan, dan uang muka. Sebagai contoh, pilih berangkat tujuh hari dari hari ini, kembali keesokan harinya, dan uang muka `0`. Rincian biaya boleh dikosongkan. Pilih **Tinjau pengajuan**, periksa urutan persetujuan, lalu **Konfirmasi dan kirim**. Catat referensi `ST-…`.
3. Buka [login petugas](http://127.0.0.1:8096/login). ID akun memakai awalan `ST-LAB-` dengan akhiran `SPV-A`, `SPV-B`, `SDH`, `PDH`, `BM`, `ADH`, atau `CASHIER`. Gunakan password awal dari [katalog akun lokal](../.runtime/st-local/manual/credentials.txt). Pakai profil browser terpisah atau logout sebelum berganti akun. Sisakan satu jendela untuk pemohon.
4. Pada akun yang mendapat giliran, buka **Tugas Saya → Pengajuan Surat Tugas**. Cari referensi, buka pengajuan, lalu pilih **Setujui pengajuan** dan konfirmasi. Ulangi sesuai rute sampai ADH. Untuk skenario penolakan, isi alasan 30–500 karakter dan pilih **Tolak pengajuan**. Pemohon dapat melihat alasannya dan membuat pengajuan perbaikan.
5. Login sebagai `ST-LAB-CASHIER`. Buka referensi yang sama di **Tugas Saya → Pengajuan Surat Tugas**. Setelah ADH menyetujui, coba **Unduh PDF** atau **Cetak Formulir ST**. Pilih **Konfirmasi ST telah diproses**, lalu **Konfirmasi kas keluar selesai**. Kedua tombol mencatat langkah simulasi pada portal lokal.
6. Kembali ke jendela pemohon. Pada detail akan muncul **Administrasi selesai**. Untuk mencoba pelacakan dari sesi baru, buka **Lacak Pengajuan**, gunakan email pemohon yang sama, dan masukkan kode simulasi baru. Satu verifikasi membuka riwayat Surat Tugas dan **Cek pengajuan saya** sekaligus. Email simulasi `@example.test` di prepilot tidak dibatasi jumlah atau jeda permintaan kode; email nyata tetap dibatasi.

Akun `ST-LAB-ADM` juga bisa mengajukan dan melihat riwayat dari **Layanan Untuk Saya → Pengajuan Surat Tugas**. Pakai email yang sama untuk melacak pengajuan portal dari sesi publik.

Pergantian penanggung jawab langsung tercatat di portal. Detail yang sedang terbuka memeriksa pembaruan setiap 15 detik. Pengiriman pengingat untuk petugas tetap mengikuti jam simulasi WIB dan dapat diuji dengan waktu terkendali lewat perintah backend di bawah.

### Menyalakan ulang lab dan verifikasi teknis

Dari PowerShell di root repository, jalankan `node scripts/st-local.mjs`. Build, PostgreSQL loopback khusus, scheduler, dan worker disiapkan oleh skrip. Pengajuan dan kredensial awal dipertahankan saat dijalankan kembali. Gunakan `--rebuild` setelah mengubah antarmuka atau `--stop` untuk menghentikan preview manual. PDF memerlukan Python dengan ReportLab. Jika instalasinya memakai lokasi khusus, tetapkan `ST_PDF_PYTHON` ke path Python tersebut.

| Perintah | Kegunaan |
| --- | --- |
| `node scripts/st-local.mjs --browser` | Menyalakan QA browser di 8097 dengan data tersendiri |
| `node scripts/st-local-browser.mjs chromium` | Menjalankan alur lengkap di Chromium |
| `node scripts/st-local-browser.mjs webkit` | Menjalankan alur yang sama di WebKit |
| `node scripts/st-local.mjs --backend` | Menjalankan regresi PostgreSQL dan konkurensi, termasuk pengingat dengan waktu terkendali |

Data preview manual, otomatisasi browser, dan regresi backend berada di database berbeda dalam cluster loopback Surat Tugas. Katalog lokal dan bukti uji tersimpan di `.runtime/st-local`. [Dokumentasi V4](26-pengajuan-surat-tugas.md) · [Verifikasi fitur](verification-surat-tugas-2026-11-25.md).
