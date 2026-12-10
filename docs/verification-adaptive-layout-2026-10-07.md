# Verifikasi layout adaptif17 — 2026-10-07

Rujukan: [rencana17](17-adaptive-layout-plan.md), RESP-001–004, HDR-001–005 dan DEC-044. Lingkungan Windows/Chrome lokal, PostgreSQL QA `ut_portal_browser_1791338611461`, storage privat QA, base8090. Tes backend memakai `ut_portal_test`. Tidak memakai database demo8000 untuk transaksi tes.

## Implementasi aktual

- Geometry shell/header/navigation/grid/form/dialog/login terpusat di `adaptive.css`; aturan geometry yang digantikan di CSS lama dihapus. Breakpoint navigasi760/1024 dan kartu content-width760 tetap.
- Grid mengikuti lebar konten (minimum kartu260/form280 dibatasi100%). Padding12–28, main max1500, input16/control44. Teks/nama/file/error/action/pagination dapat membungkus.
- ResizeObserver mengukur header, menentukan sticky message dan scroll margin. Header non-sticky pada tinggi<=500. Safe area memakai viewport-fit=cover dan CSS env; dvh memiliki fallbackvh.
- Input teks HP memindahkan bottom nav ke dokumen. Visual viewport menyesuaikan dialog saat mengetik pada skala1; selama pinch zoom geometry dipertahankan. Navigasi menghitung ulang keadaan input setelah node form dilepas. Tidak ada remount form saat resize.
- ResponsiveRecords menambah field priority opsional, default primary. Serial/organisasi/nama-jenis unit tambahan dapat dibuka melalui native details. ID pegawai/status/tahap/PIC/holder/approver/waktu/alasan konflik atau keputusan tetap tersedia langsung. Desktop tabel lengkap.
- Deskripsi editorial>240karakter mendapat ringkasan dan disclosure pada content-width<760; desktop lengkap. Laporan, hasil pekerjaan dan bukti pemeriksaan operasional tidak dilipat.
- API/schema/hak/transaksi/preferensi/backend tetap; tidak ada migrasi/reset/reseed/perubahan akun/password/histori demo aktif.

## Hasil pemeriksaan

| Pemeriksaan | Hasil |
|---|---|
| TypeScript | Lulus, termasuk setelah utilitas viewport final |
| Frontend | 10/10 lulus |
| Build Vite | Lulus; CSS base `app-CbGO_Out.css`, geometry `app-T7RO_1zh.css` |
| Backend UiPreferencesTest | 8tes/100assertions lulus pada PostgreSQL `ut_portal_test` |
| Browser run awal | 8skenario:7pass/1fixture role salah; Warehouse→Service mendapat403 sesuai policy. Diperbaiki menjadi Mechanic, bukan mengubah akses server |
| Browser regresi | 16/16 lulus; mencakup5adaptive + draft/Settings/filter/offline/Back/fokus320/disclosure/tabel-kartu/dialog/P2H |
| Browser final terarah | Run3=2pass/1timingpredicate, zoomrerun1/1 lulus:234sampel page families dengan ID/light dan EN/dark eksplisit, viewport keyboard/zoom sintetis, rollback preferensi |
| Preview8000 dan screenshot final | HTTP login/health8000=200; kedua CSS=200, geometry baru ditemukan;6screenshot final diambil dan ditinjau |

Matrix shell60kombinasi:15lebar(320/360/375/390/412/430/600/759/760/768/820/1023/1024/1366/1920) ×2tema ×2bahasa; ditambah12landscape(width600/844/1024,height360 ×4preferensi). Header16 sebelumnya diuji8lebar ×4preferensi dengan open/close. Tes login30width/theme serta shortviewport/largefont. Page family audit234sampel melalui7akun; form create/master/editor, list/detail, Home/Services/Settings/Profile, dashboard/letters/information/showcase/Security/Department. Tidak ada overflow horizontal halaman pada sampel yang lulus.

Regresi lulus: fokus Escape/backdrop/tabtrap dan resize/drawer lock; persisten sidebar; judul/jabatan/unbrokentext panjang; safe spacing sintetis dan teks diperbesar; ringkasan editorial/disclosure keyboard; draft Case/P2H dipulihkan lewat Home; offline leave warning/Back; filter/search/reset/history; wheel tiket/aset/admin3halaman; shortdialog centering/focus return. Detail info tetap accessible tanpa query data baru.

Artefak terperinci ignored: `.runtime/work/adaptive17-browser-initial.json`, `.runtime/work/adaptive17-browser-regression.json`; `.runtime/work/adaptive17-browser-final.json`, `.runtime/work/adaptive17-preview.json`; screenshot sanitized di docs/evidence/adaptive17-*. Angka browser tidak diklaim sebagai satu clean full suite.

## Batas

Tes zoom pertama mengambil bounding box saat animasi masuk dialog masih berlangsung: selisih0,33px dibanding toleransi0,005px. Tes diperbaiki dengan menunggu animasi selesai, membandingkan posisi dalam toleransi1CSSpx, serta memeriksa bahwa tinggi viewport320px tetap tersimpan selama skala2. Rerun1/1 lulus. Laporan run3 lengkap tetap disimpan pada `.runtime/work/adaptive17-browser-targeted.json`; kegagalan tes awal tidak dihapus dari riwayat.

Chrome sistem Windows dipakai. Runtime Firefox/WebKit tidak tersedia; tidak dipasang pada sesi ini. Tidak ada Android/iPhone fisik tersambung: keyboard nyata/browser chrome/safe area/pinch zoom/native text scaling masih perlu pemeriksaan manual. Perubahan visual viewport sintetis menguji geometri/reaksi event, bukan perilaku keyboard perangkat fisik. Perbesaran teks melalui CSS bukan native browser zoom.

Container8080 tetap build15 dan tidak diuji/diaktifkan untuk17. Semua langkah lokal; tidak ada deployment eksternal/commit/push, perubahan master organisasi atau penyelesaian gate pilot/UAT.

## Kesimpulan teknis

22 skenario browser unik terverifikasi melalui run8=7pass/1fixturefailure, regresi16/16, targeted3=2pass/1timingpredicate + zoomrerun1/1. Bukan satu clean22/22. ADAPT-001–005 selesai verifikasi teknis Windows dengan batas di atas. [Contoh HP](evidence/adaptive17-home-phone.png), [daftar HP](evidence/adaptive17-assets-phone.png), [landscape](evidence/adaptive17-assets-landscape.png), [desktop](evidence/adaptive17-assets-desktop.png), [login](evidence/adaptive17-login-390.png), [dialog](evidence/adaptive17-dialog-phone.png).
