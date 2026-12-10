# Verifikasi register nomor surat keluar — 22 Oktober 2026

Status teknis: **terverifikasi / Ready for Test**, aktif pada prepilot. UAT pegawai/perangkat fisik belum dijalankan. Sumber keputusan: [rencana23](23-outgoing-letter-register-plan.md), DEC-057. Menggantikan penomoran manual dan akses modul surat terkait DEC-053.

## Hasil implementasi
- Layanan bersama serta navigasi untuk seluruh akun aktif. Secretary/ADH mempunyai pintasan pekerjaan; menu lain pada Layanan saya, tanpa duplikasi sidebar.
- Form portal sendiri: nama, ADM/PARTS/SERVICE/OTHERS, tujuan, date picker, perihal, LUT/MEMO/SK/SP/SD. Tidak memakai atau mengimpor Google Form.
- Konfirmasi sebelum POST; nomor terbit saat transaksi berhasil; kembali ke tabel, pesan nomor/salin/detail. Isian/key tetap pada error, offline, timeout dan retry. Tidak mengklaim autosave lintas reload untuk form ini.
- Urutan bersama per tahun tanggal surat; mulai1, 1300-A semua departemen; lock owner/counter, unik tahun/sequence dan owner/key, hash payload. Retry mengembalikan record awal, payload berbeda dengan key sama ditolak.
- Secretary membaca/koreksi/batal seluruh register; ADH membaca seluruhnya; head lain/Superadmin/Developer/staf hanya milik akun sendiri. Nama pemohon bebas tidak memberi kepemilikan. JSON/detail/history memakai batas yang sama.
- Koreksi beralasan/revision, tahun/jenis/nomor tetap. Pembatalan beralasan tanpa menghapus/mendaur ulang nomor. Legacy dipertahankan, metadata kosong tidak ditebak; ordinal pola lama dicadangkan melintasi prefix.
- Desktop tabel lengkap dengan scroller sendiri, HP kartu/disclosure. Dialog/fokus/guard mengikuti DEC-056; ID/EN, dua tema, tiga ukuran teks.

## Bukti pengujian
| Pemeriksaan | Hasil aktual |
|---|---|
| Backend penuh PostgreSQL ut_portal_test | 157/157 tes, 1.965 assertions |
| Subset akhir surat/flash setelah tambahan JSON read dan reservasi prefix legacy | 7/7 tes, 258 assertions |
| Concurrency PostgreSQL QA | 11/11 tes, 55 assertions; dua pemilik berbagi counter, retry simultan satu record/event |
| Frontend / TypeScript | 11/11 tes; tsc lulus |
| Format / build | Pint global lulus; Vite dan pemeriksaan graph bootstrap lulus |
| Chromium | 6/6 skenario pada run regresi; matriks final diulang1/1 setelah penyesuaian kolom |
| WebKit portable | 6/6 skenario pada build final |
| Layout per engine | 336 pemeriksaan = 4 tampilan × 7 lebar × 2 tema × 2 bahasa × 3 ukuran teks |
| Label Inggris akhir | Save/Cancel/Reason for cancellation lulus pada Chromium dan WebKit setelah perbaikan tiga terjemahan lama |
| Prepilot localhost | Secretary/ADH/Cashier login, izin, form, logout lulus; tanpa membuat register/mengubah preferensi |
| Wi-Fi | GET publik health/login/entry JS/dua CSS seluruhnya200; tanpa kredensial/sesi |

Lebar320/390/600/760/820/1024/1366; tinggi450 pada820, lainnya844. Tampilan daftar/create/detail/editor, teks panjang/tanpa spasi, wrap header tabel, fokus/Escape, guard Batal/Back dan scroll wheel di atas tabel dicakup. Halaman tidak overflow horizontal; tabel desktop boleh scroll internal. Screenshot final Chromium dan WebKit ditinjau visual, termasuk form HP dan tabel desktop.

Alur browser mencakup konfirmasi batal, isian dirty, respons submit diputus setelah commit lalu retry; koreksi konflik yang mengeluarkan record dari filter, pemuatan versi terbaru eksplisit, pembatalan, serta ADH/BM/IT/Superadmin membaca sesuai akses. Tes navigasi memeriksa10role, tema tunggal dan fokus dialog pada Large.

Run awal Chromium menemukan tanggal kosong yang diformat saat render dan overflow dari label tabel tersembunyi. Keduanya diperbaiki. Lebar kolom auto pada data panjang juga dirapikan. Harness diperbaiki untuk membaca HTML Inertia dan redirect PATCH302; kegagalan harness tidak dihitung sebagai kelulusan aplikasi. Semua skenario akhir lulus melalui run/rerun; bukti run awal dipertahankan.

## Backup, migrasi dan aktivasi
Backup terenkripsi sebelum migrasi: ut_portal_prepilot_adm-1792634331686. Restore ke database terpisah ut_portal_restore_1792634331686: 31 jumlah tabel cocok dan15 hash berkas privat cocok. Pada backup belum ada register surat aktif; tidak menambahkan data QA ke prepilot.

Migrasi additive2026_10_22_000012 diterapkan hanya prepilot dan QA. Fingerprint sebelum/sesudah migrasi cocok untuk users, vehicles, vehicle_requests, case_records, case_events, portal_drafts, attachments, feedback_reports, feedback_comments, letter_events. Tidak seed/reset akun/password, benchmark, deployment eksternal, atau memperluas database ke jaringan.

Preview: http://127.0.0.1:8000/login dan http://192.168.100.50:8002/login. Build entry app-B6V5xiv7.js; CSS app-CbPex9fy.css dan app-CxljfJ21.css. Listener PostgreSQL55432/QA8090/8000 hanya127.0.0.1;8002 hanya192.168.100.50.

Startup pertama belum selesai karena recovery PostgreSQL setelah shutdown sebelumnya; sesudah recovery, runtime hidden dijalankan kembali dan sehat. Tidak mengubah ExecutionPolicy atau firewall.

## Bukti lokal dan batas
Bukti ignored pada .runtime/prepilot-adm/outgoing-letter-evidence/: chromium-initial/second/correction-final/six/layout-final.json, webkit-main/final.json, layout--chromium/webkit.json, activation.json, local-smoke.json, public-lan.json, serta screenshot. Arsip tidak memuat password dalam dokumentasi/Git.

Emulasi dan engine WebKit bukan pengujian iPhone/Android fisik. Firefox, keyboard perangkat nyata, dan UAT peserta belum dijalankan; checklist manusia tidak diisi. Nomor prepilot fiktif; penetapan nomor awal penggunaan resmi tetap perlu keputusan operasional. Tidak ada integrasi Google atau penerbitan dokumen surat.
