# Layout adaptif seluruh portal

Disetujui pengguna untuk implementasi, 2026-10-07. Sumber kebutuhan: permintaan web responsif pada berbagai ukuran HP; pilihan pengguna **ringkasan + detail**; rencana lengkap kemudian diminta diimplementasikan. Ini memperluas RESP-001–004 dan mempertahankan HDR-001–005/DEC-044.

## Kebutuhan dan penerimaan

| ID | Perilaku / kriteria selesai |
|---|---|
| ADAPT-001 | Geometry shell/header/grid/form terpusat; konten mengikuti ruang tersedia. Navigasi HP<760/drawer<1024/sidebar>=1024 tetap. Grid kartu min260/form min280 dapat menyusut ke100%, padding12–28 dan main max1500. |
| ADAPT-002 | Tinggi header aktual menentukan sticky error/scroll margin; header mengikuti scroll pada tinggi<=500. Safe area dan viewport dinamis/fallback; resize tidak mereset form, fokus atau scroll lock. |
| ADAPT-003 | Daftar memakai kartu di content-width<760; primary default aman. Serial/organisasi/metadata tambahan melalui Informasi lainnya. Status/tahap/penanggung jawab/waktu/alasan keputusan/konflik tetap terlihat. Tabel desktop lengkap. Deskripsi editorial panjang dapat diperluas; bukti operasional tetap lengkap. |
| ADAPT-004 | Input>=16px/control utama>=44px, teks membungkus. Dialog short scrollable sesuai visual viewport saat mengetik pada skala1; pinch zoom tidak diambil alih. HP fokus input teks memindahkan bottom nav ke alur dokumen. Login satu kolom<760 dan branding ringkas pada layar pendek. |
| ADAPT-005 | Audit seluruh page families, lebar320–1920/batas760/1024, landscape/resize, ID/EN/light/dark, teks panjang/disclosure/fokus/draft/leave guard/filter/pagination/wheel. QA terisolasi dan checks, kemudian preview8000 serta kontinuitas. |

## Implementasi dan asumsi teknis

- `resources/css/adaptive.css` menjadi sumber geometry bersama, diimpor sesudah styling antarmuka. Aturan geometry yang digantikan di CSS lama dihapus, bukan ditumpuk lagi. Grid auto-fit memakai minimum yang dibatasi100%.
- Utilitas viewport global dan observer header mengubah CSS variables saja; tidak memberi key/remount pada halaman/form. Event navigasi mengoreksi fokus yang berubah ketika node halaman dilepas.
- Field ResponsiveRecords menambah `priority?: 'primary' | 'secondary'`; default primary. Disclosure memakai native details/summary; hidden representation tetap keluar dari accessibility tree.
- Ringkasan deskripsi editorial maksimal240 karakter, isi lengkap melalui disclosure pada content-width<760; desktop tetap lengkap. Ini asumsi teknis, bukan pengubahan data/deskripsi pengguna.
- Tidak mengubah endpoint/schema/transaksi/hak akses/preferensi akun. Semua fixture tetap QA/fiktif. Tidak memerlukan migrasi atau reset akun/data.

## Verifikasi

ADAPT-001–005 selesai implementasi/verifikasi teknis Windows: TypeScript/10frontend/build,8backendpreferensi/100assertions dan22browserunik melalui suite/rerun lulus. Preview8000 terkini; lihat laporan aktual untuk kegagalan fixture awal dan batas. Perangkat fisik Android/iPhone, keyboard/safe area/pinch zoom nyata, serta manual accessibility dicatat terpisah dari emulasi browser. Firefox/WebKit dijalankan hanya jika runtime tersedia; tidak mengarang hasil.

Laporan: [verifikasi17](verification-adaptive-layout-2026-10-07.md). Riwayat keputusan lama tetap tersimpan.


Pembaruan DEC-055/[rencana21](21-font-size-plan.md) menambah skala tipografi tersentral di typography.css, geometry tetap adaptive.css. Ukuran font tetap/inline dan heading responsif memakai token rem. Header ResizeObserver, ringkasan/disclosure, modal Safari dan input16/control44 tetap menjadi penerimaan; draft tidak diremount oleh perubahan ukuran.
