# Verifikasi header HP dan Settings — 2026-10-04

[Rencana14](14-mobile-simplicity-plan.md), [hasil terstruktur](evidence/mobile-simplicity-2026-10-04.json). Pengembangan lokal Windows8000 dan container8080; tanpa skill/delegasi, migrasi, reset akun, langganan atau deployment eksternal.

## Hasil implementasi

MOB-001..004 dan MOB-006 selesai: header satu baris64px di bawah760px, akun/dialog terpusat dengan nama/departemen/jabatan bold dan tema/bahasa cepat, notifikasi lewat navigasi bawah. Tablet/desktop mempertahankan kontrol langsung. Settings/Personalisasi terautentikasi menyediakan tema manual, mengikuti perangkat dan bahasa; profil mempertahankan lokasi/password. Showcase memakai judul/deskripsi ringkas, pencarian dan filter lanjutan yang dapat dibuka, penghitung/summary/reset serta feedback request. ID/EN, aturan bisnis dan policy file tetap.

## Pemeriksaan aktual

| Pemeriksaan | Hasil |
|---|---|
| Backend PostgreSQL |58 tes/647 assertions lulus |
| Transaksi bersamaan |5 tes/25 assertions lulus |
| Frontend |9 tes, TypeScript, Pint dan build Windows lulus |
| Windows browser |Run regresi43:42 lulus/1 gagal; tes terkait lulus pada rerun1/1. Seluruh43 skenario unik terverifikasi melalui suite/rerun. Final affected4/4 lulus sesudah teks Follow device/helper stabil. |
| Container browser |Run penuh43/43 lulus; image final rebuilt dan activated tanpa reset volumes, affected4/4 lulus. |
| Build container |App/web berhasil, worker/scheduler memakai image aplikasi yang sama; seluruh layanan healthy. |
| Health akhir |Windows dan container status ok. |

Tiga tes baru memeriksa320/390/600px, ID/EN dan light/dark, header tidak overflow, dialog keyboard/fokus/Escape dan input preservation, resize820, Settings320/390/reload/follow-device/auth guest, showcase filter/search/reset/back dan unread tetap saat dialog ditutup. Regresi menyertakan matrix responsive sebelumnya320/390/768/820/1024/1180/1366/1920 pada kedua bahasa/tema dan tujuh modul, akses showcase/file serta alur bisnis/draft.

Kegagalan Windows akhir berasal dari selector Appearance yang juga cocok dengan dialog Account & appearance; selector exact diperbaiki. Rerun berikutnya menangkap race locale saat login (HTML sementara ID sebelum akun EN diterapkan); helper menunggu kontrol/dua animation frame sebelum membaca locale. Isolated rerun kemudian lulus. Run awal lain dihentikan setelah empat kegagalan akibat batas10 draft pada fixture lama; bukan kelulusan run itu. Jangan menyebut Windows satu run43/43 bersih.

Cleanup browser kini hanya menghapus ID draft baru yang benar-benar diamati melalui POST201 pada context tes tersebut dengan owner/revision/CAS; tidak melakukan purge berdasarkan nama/prefix. Setelah backup/restore berhasil, empat draft lama yang terbukti dibuat tes (57,30,19,11) dihapus terarah; enam lainnya(50,34,23,12,3,2) dipertahankan. Jangan mengulang skrip cleanup manual.

## Restore dan build yang aktif

Snapshot Windows .runtime/restore-verification-1791044881942:51 file,6 showcase/3 lampiran showcase,32 draft/4 foto draft; counts/digests/SHA256 seluruh file cocok dalam1324ms. Restore ke database/folder terpisah sebelum cleanup, bukan menimpa aplikasi. Restore container rencana13 tetap bukti historis29file/16s; tidak diulang untuk UI14 karena tanpa migrasi/perubahan penyimpanan. Off-server/RPO/RTO produksi belum dibuktikan.

Image app: sha256:66f610ee08758492efd6d10175b1a60bc9dc1d65c12f6bdcf8417c5c99c312ed; web: sha256:011694fff395fb1d3930764bbc4e66faa35eba0007afb2eafd5bb60a043baa10. Update lokal memakai up --no-build --wait, mempertahankan volume database/storage. Raw laporan browser/backup/credentials tetap private ignored .runtime; artefak docs hanya ringkasan dan gambar fixture.

## Bukti visual dan batas

[HP terang Indonesia](evidence/ui14-mobile-calm-light-id.png), [HP gelap English](evidence/ui14-mobile-calm-dark-en.png), [dialog akun terpusat](evidence/ui14-mobile-account-390.png), [Settings HP](evidence/ui14-mobile-settings-390.png) diperiksa. Dialog direkam setelah animasi selesai. Screenshot full-page dapat menempatkan navigasi fixed pada batas viewport awal; bukan bukti overlap konten.

Browser Chrome dengan viewport emulasi, bukan perangkat fisik. Safari/Firefox, screen reader manual, zoom/reflow manual, pengalaman pegawai nyata belum diuji.12 usability dan24 UAT tetap not_run. MOB-005 automated/build/handoff selesai; penerimaan perangkat/manusia tetap pending. [Panduan usability](12-usability-validation.md), [gate pilot](10-pilot-readiness.md). Tidak mengklaim portal siap pilot atau pengalaman pengguna tervalidasi.
