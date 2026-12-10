# Verifikasi UI/UX — 2 Oktober 2026

Lingkungan: Windows lokal, portal 127.0.0.1:8000, PostgreSQL 17 port 55432. Database pengujian terpisah ut_portal_test. Ini verifikasi development, bukan persetujuan/aktivasi pilot UT. Tidak memakai existing skill atau subagent.

## Hasil aktual
- PHP style, 38 tes backend PostgreSQL / 398 assertions, 2 tes concurrency dua proses / 12 assertions, 8 tes frontend, TypeScript, dan build frontend lulus.
- Browser: 7 skenario operasional lama lulus, ditambah 6 skenario UI baru yang masing-masing lulus. Total 13 skenario unik terverifikasi melalui suite dan pengulangan terarah; bukan klaim satu eksekusi bersih 13 tes sekaligus.
- Percobaan awal 12 tes menghasilkan 11 lulus dan 1 gagal karena selector judul cocok dengan dua heading. Selector dibatasi pada h1; skenario beranda per peran lulus setelah diulang. Tes tambahan English/dark untuk layanan/admin/Security lulus 25,2 detik.
- Build awal memperingatkan properti CSS hasil transformasi; properti white-space diperbaiki. Build akhir bersih.

## Cakupan bukti
| Perubahan | Bukti dan batas |
|---|---|
| Preferensi light/dark/system dan id/en | Guest cookie, preferensi akun, enum/input, tidak mengubah kewenangan; refresh/login, mengikuti perangkat, pergantian logo, kegagalan simpan dikembalikan. |
| Bilingual | Katalog 665 string, label/validasi/pesan sistem, tanggal WIB; English/dark diperiksa pada kendaraan, aset mine/manage, tiket tim, stock taking, informasi, profil, admin, Security. Konten pengguna/manual dan snapshot lama tetap asli. |
| Formulir | Pergantian bahasa mempertahankan isian P2H. Consent baru p2h-v2 menyimpan locale, teks, identitas, dan waktu; tes approval membuktikan snapshot tetap setelah pengguna mengganti bahasa. |
| Modal/notifikasi | Native dialog terpusat pada desktop 1365×900 dan HP 390×844; konten panjang menggulir di dalam, keyboard/fokus/pengembalian fokus; alur daftar → konfirmasi → batal. Menutup tidak menandai seluruh notifikasi dibaca. |
| Beranda per peran | Staf, IT Officer, head, BM; pekerjaan relevan dahulu, layanan pribadi dengan penjelasan. Non-head tanpa Ruang departemen; head lintas departemen redup dan bisa membaca. Regresi approver/Security diuji pada skenario operasional. |
| Otorisasi lingkup | Aset mine/manage dan laporan mine/team/all dibatasi server; staf memaksa lingkup pengelolaan ditolak. Denominator stock taking mengikuti aset yang dapat dilihat. |
| Notifikasi | Kunci/parameter sistem diterjemahkan saat dibaca, dedupe/retry tetap; broadcast/manual tidak diubah. |
| Responsif/kontras | Empat kombinasi dua tema × dua bahasa di HP tanpa overflow; sampel teks kartu/heading ≥4,5:1. Ini pemeriksaan dasar, belum audit seluruh kontrol/pembaca layar atau UAT pegawai. |
| Fixture | 84 rekaman fixture asli diperbarui dalam transaksi, dry run ulang 0; nama/login/relasi/data kustom diuji. Riwayat kendaraan/revisi/audit/case_events/asset_claims tidak ditulis ulang. |

Tes relevan: tests/Feature/UiPreferencesTest.php, tambahan consent pada tests/Feature/PortalTest.php, tests/frontend/i18n.test.mjs, tests/browser/ui-preferences.spec.ts dan tests/browser/portal.spec.ts.

## Backup dan perubahan fixture lokal
Backup terenkripsi dibuat sebelum migrasi/pembaruan di .runtime/ui-ux-backup-1790923855727. Putaran enkripsi/dekripsi dump cocok; manifest/checksum/key diverifikasi sebelum updater --apply. Ini backup keselamatan database lokal dengan key di mesin yang sama; lampiran privat tetap di tempat. Bukan backup off-server produksi atau uji restore bencana.

Hash gabungan vehicle_requests, request_revisions, audit_events, case_events, asset_claims sebelum dan langsung sesudah pembaruan sama:
172b3e354681d8a551402d2051a1b1789d991a78fc40a42e6e7d1f317034ee93.

Tes browser berikutnya sengaja membuat transaksi; jangan membandingkan hash terkini dengan snapshot pra-tes untuk menyimpulkan kehilangan data. Nama tampilan/plat/aset realistis tetap fiktif; ID login .demo dipertahankan dan lingkungan development ditandai pada login/profil.

## Logo resmi
Aset di public/branding beserta sources.json; PNG diperiksa dan digunakan pada login/sidebar/favicon. Tidak digambar, dihasilkan AI, atau diwarnai ulang.
- [Logo UT resmi](https://www.unitedtractors.com/wp-content/uploads/2019/07/Logo_UT-55px.png): SHA256 A09FFA4EDDE25E192E465760E4DF6AA8ACADB7A93F516291460D20B94BF79D44.
- [Logo putih resmi](https://www.unitedtractors.com/wp-content/uploads/2019/07/UT-member-of-ASTRA-horizontal-White-250px.png): SHA256 AE27EED1A8D18E85E08F646E87A5F0B194E280A5275BCF8DED881B2555BC25C7.
- [Ikon resmi](https://www.unitedtractors.com/wp-content/uploads/2019/07/logo-UT-bulat-1-100x100.png): SHA256 DABFB5A37C077BCA8A45BA0FD44753AFC2F849AA4E8CBD6FADFD40D11A2A4A64.

## Bukti visual
- [Beranda IT desktop](evidence/ui-it-home-desktop.png).
- [HP light Indonesia](evidence/ui-light-id-mobile.png).
- [HP light English](evidence/ui-light-en-mobile.png).
- [HP dark Indonesia](evidence/ui-dark-id-mobile.png).
- [HP dark English](evidence/ui-dark-en-mobile.png).

## Batas dan langkah berikutnya
Snapshot laporan UI ini mencatat Docker8080 masih baseline saat ditulis. Sesi lanjutan sudah memperbarui dan menguji container; gunakan [laporan container terbaru](verification-container-ui-2026-10-02.md) untuk status terkini. Beban/restore container lama pada [laporan baseline](verification-2026-10-02.md) tidak menjadi bukti perubahan UI ini.

Data asli, validasi SOP/P2H Q-014, UAT pegawai, hosting/TLS/operator, backup off-server/restore staging, dan kapasitas server tujuan tetap gate pilot. Instagram belum diimplementasikan. Tidak ada pembelian, deployment eksternal, commit atau push.

Handoff: [status](status.md), [rencana dan progres](09-ui-ux-implementation-plan.md), [prompt akun baru](continue-ui-ux-prompt.txt). Charter pengajuan merupakan [draf terpisah](project-charter-draft.md), bukan tanda persetujuan pilot.
