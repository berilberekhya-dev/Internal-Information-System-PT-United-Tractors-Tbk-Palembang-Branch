# Verifikasi jarak portal dan dashboard surat — 22 Oktober 2026

Status teknis **Verified / Ready for Test**, aktif pada prepilot8000/8002. [Rencana24](24-spacing-dashboard-plan.md), DEC-058; melanjutkan UX/RESP dan surat DEC-057. Pengujian fisik/UAT belum. Implementasi dan tes pada22Oktober; penutupan dokumentasi serta pemeriksaan ulang preview pada23Oktober2026 (Asia/Jakarta).

## Hasil

- Padding panel16/24px, pemisah panel24px, label8px, riwayat16px; inset detail tanpa judul dan nested history diperbaiki. Grid/card Security mempertahankan satu inset.
- Kelompok filter/aksi/footer/akun gap12px dua sumbu, membungkus, target44px. Geometry bersama adaptive.css; deklarasi app lama yang diganti dihapus. Intrinsic modal Safari, fokus, guard dan scroll tetap.
- ResponsiveRecords.Column.size opsional compact/identity/text. Isi sel dibatasi140/220/320px dengan minimum yang dapat dibaca; tabel surat auto100% tanpa1580px/lebar kolom tetap. Scroller horizontal lokal, kartu760contentpx dan wheel vertikal dipertahankan. Komponen lain memperoleh pembungkus aksi bersama tanpa mengubah data.
- Dashboard ADH mendapat5surat terbaru dengan tie-break ID, termasuk batal, minimum field dan tautan detail/semua. Daftar tidak dikirim kepada BM/PDH/SDH; akses detail tetap DEC-057.
- secretary.demo prepilot menjadi Amanda Regita Fatris, diaudit dan katalog ignored diperbarui. Field akun lain/password/hak/ID tetap, akun lain dan13tabel transaksi/relasi/counter cocok. Histori nama/pemohon lama tidak ditulis ulang; demo lama tidak diubah.

## Pengujian aktual

| Pemeriksaan | Hasil |
|---|---|
| Backend PostgreSQL ut_portal_test | 47/47,609assertions: OutgoingLettersTest dan AdmScenarioTest; latest5/empty/cancel/tie-break/minimumprops/penolakan role lain |
| TypeScript/frontend/Pint | Lulus;11/11 frontend,global PHP format |
| Build dan pemeriksaan graph | Lulus; tidak ada bootstrap cycle |
| Chromium audit awal | 2/2;837layout,dua tema/IDEN/3font/8lebar dan pengujian akses dashboard |
| Chromium final | Regresi3/3 lulus pada run3/4,delta terpisah1/1 setelah helper diperbaiki: delta dialog/sidebar/Security/detail, regresi create/guard/lost-response/retry, correction/conflict/cancel, matrix surat336 |
| WebKit final | 6/6: audit keluarga halaman,delta,akses dashboard dan3regresi surat; layout885+delta138+336 |
| Smoke prepilot | Secretary/ADH/Cashier login/form/akses/logout localhost; nama Amanda dan daftar ADH diverifikasi,tidak membuat register |
| LAN | GET publik health/login/entryJS/2CSS HTTP200; tanpa autentikasi/cookie |

Lebar320/390/600/760/820/1024/1366/1920,820tinggi450. Audit keluarga beranda/dashboard/surat/list/form/detail,kasus,kendaraan,aset,stocktake,informasi/showcase,feedback,admin,pengaturan,notifikasi dan pos. Audit utama memakai pasangan light-ID/dark-EN untuk3font; matrix surat terpisah mencakup seluruh kombinasi2tema×2bahasa×3font,7lebar. Delta menguji panel/detail,sidebar dua keadaan,akun/notifikasi/fokus/Escape,Security dan campuran preferensi lainnya. Tidak ada page overflow/errorJS pada hasil lulus. Screenshot Chromium/WebKit dan screenshot prepilot ditinjau.

Audit Chromium awal mendahului penyempurnaan kecil Security/akun/spacing dialog; hasil final delta dan matrix surat dijalankan sesudah build akhir. WebKit memakai build akhir. Run Chromium4skenario menghasilkan3pass/1timeout pada helper logout yang mencoba tombol sidebar tertutup. Pergantian akun helper diperbaiki dan delta diulang1/1; bukan kegagalan tombol pengguna saat menu terbuka. Tes backend awal sempat menunjuk /dashboard (bukan /adm/dashboard); helper diperbaiki dan47tes lulus. Percobaan rename awal rollback karena query pemeriksaan invalid; retry transaksi yang diperbaiki dan seluruh fingerprint lulus. Bukan perubahan aturan bisnis atau kehilangan data.

## Data dan aktivasi
Backup terenkripsi **ut_portal_prepilot_adm-1792653966176**, restore terpisah **ut_portal_restore_1792653966176**:31tablecounts/15filehash cocok sebelum rename. Tidak ada migrasi/reset/seed/password/benchmark. QA backend/browser tetap terpisah dan loopback. HTTP LAN hanya simulasi prepilot; pengujian autentikasi otomatis selalu localhost.

Build: entry **assets/app-D1To3TU1.js**. Aset yang diverifikasi: /build/assets/app-D1To3TU1.js, /build/assets/app-DJ-GSleR.css, /build/assets/app-DG17s1X4.css.

Bukti ignored: .runtime/prepilot-adm/spacing-evidence/summary.json,chromium-main.json,chromium-regression.json,chromium-final.json,webkit-final.json,layout/delta tiapengine,secretary-name.json,local-smoke.json,public-lan.json dan screenshot. Runtime prepilot **http://127.0.0.1:8000** / **http://192.168.100.50:8002**. PostgreSQL55432 dan QA8090 loopback.

Preview sempat berhenti selama jeda semalam; pada23Oktober dinyalakan kembali memakai office-review prepilot, tanpa mengulang perubahan nama atau reset data. QA browser tidak perlu dinyalakan ulang.

Batas: Firefox,perangkat iPhone/Android fisik,keyboard/safearea nyata,UAT manusia belum. Suite backend global/concurrency tidak diulang karena kontrak transaksi/penomoran tidak berubah; subset terkait47tes dijalankan. Tidak ada benchmark atau klaim operasional/HTTPS/UAT dari emulasi.
