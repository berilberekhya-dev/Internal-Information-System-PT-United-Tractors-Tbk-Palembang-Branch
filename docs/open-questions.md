# Pertanyaan terbuka
| ID | Kebutuhan | Gate |
|---|---|---|
| Q-001 | Daftar pegawai/ID/role/lokasi/admin akun | Pilot |
| Q-002 | Plat 43 unit/holder/approver/pengganti | Izin riil |
| Q-003 | Tim GA/IT/K3, PIC dan pengelola master | Kasus riil |
| Q-004 | Master aset/mitra/PIC/periode stocktake | IT riil |
| Q-005 | Petugas/materi training Palembang | Publikasi riil |
| Q-006 | Hosting/domain/HTTPS/LAN-VPN/lokasi data | Aktivasi pilot |
| Q-007 | Operator deploy/restore dan target recovery | Aktivasi pilot |
| Q-008 | Off-server backup dan encryption secret | Recovery produksi |
| Q-009 | Repository/runner organisasi | CI hosted |
| Q-010 | Format/reset/void/otorisasi nomor surat | Surat resmi |
| Q-011 | Kebutuhan Sparepart/Service | Modul lanjut |
| Q-012 | SSO/identitas perusahaan | Integrasi |
| Q-013 | SOP perbaikan khusus | Ditunda DEC-021 |
| Q-014 | Validasi transkripsi/matriks kode bahaya P2H foto | Stakeholder sebelum pilot |

Tidak menghambat implementasi lokal. Data contoh jelas demo; belum tersedia ditampilkan sebagai kondisi kosong, bukan fakta rekaan.

Q-006..009 tetap terbuka. [Rekomendasi pengajuan](08-budget-recommendation.md) memberi opsi vendor, tetapi lokasi data, operator, off-server, domain dan pembelian belum disetujui. Instagram perlu volume DM/FAQ/sales/akses Meta; Essential yang diusulkan untuk FAQ/keyword belum mencakup AI percakapan.


## Charter dan Instagram — 2026-10-02
Q-015: konfirmasi nama lengkap/penunjukan sponsor dan owner/mentor, tanggal mulai–akhir (sumber 6 bulan vs template Desember–April 5 bulan), target KPI dan prioritas modul. Gate: charter disahkan; tidak menghalangi draf.
Q-016: FAQ/jawaban terverifikasi, kontak sales, volume DM, izin pemilik akun/akses Meta dan operator Instagram. Gate: implementasi/integrasi Instagram, belum dikerjakan.
Lihat [draf charter](project-charter-draft.md). Nama realistis fixture pada UI bukan data master asli; gate Q-001..005 tetap.


## Integrasi DEC-053 — 2026-10-16

Q-017: App Password Gmail belum disiapkan pemilik akun; password Gmail biasa tidak digunakan. Template/antrean selesai diuji dengan Mail fake; kirim nyata dan penerimaan Outlook belum. Tidak menghambat kanal web/register/simulasi pos.
Q-018: Domain/HTTPS tepercaya, perangkat/petugas/PIN, pemeriksaan posisi fisik awal dan SOP pos harus disetujui sebelum operasional. Kamera, OS notifications dan iPhone/Android memerlukan tes nyata; emulasi bukan sign-off.
Q-010 diperbarui: register manual bersama sudah tersedia; sumber sinkronisasi Excel/SharePoint dan aturan penerbitan nomor otomatis belum ditentukan. Tidak mengimpor prototipe browser secara otomatis.

Demo lama tetap pada schema sebelumnya; penyesuaian/migrasinya memerlukan otorisasi terpisah. Performa tetap Backlog sesuai DEC-050.

## Pembaruan Q-010 — DEC-057, 2026-10-22
Format, reset, pembatalan, dan akses surat ditetapkan dalam [rencana23](23-outgoing-letter-register-plan.md): penomoran otomatis berdasarkan tahun tanggal surat, global lintas jenis, pertama1. Form portal mandiri; sinkronisasi/impor Google bukan bagian kebutuhan ini. Yang masih menjadi gate penggunaan resmi adalah penetapan nomor awal/kelanjutan seri resmi dan validasi operasional, bukan implementasi form atau integrasi Google. Prepilot memakai data fiktif.


## Q-019 - Aktivasi ST-001
Data sah kedua SPV Service, penugasan mekanik, SDH, PDH, BM, ADH, Cashier serta cabang dan email pemohon diperlukan sebelum pengisian master. Jam kerja aktual, hari libur, target H-2 dan H-1 pukul 16.00, SOP pemrosesan dan kas keluar, pengirim HTTPS, penerimaan email nyata dan UAT/cetak fisik perlu konfirmasi pemilik proses. [Panduan ST](26-pengajuan-surat-tugas.md)

## Q-020 - Penyimpanan Bukti Transfer (DEC-084), 2026-12-15
Perlu jawaban AR Officer: (1) apakah "dari yang ngasih" berarti pengirim dana, "bank tujuan" berarti bank rekening penerima, dan "rincian posting" berarti keterangan posting di bukti transfer; (2) daftar resmi bank dan rekening tujuan, agar kolom itu bisa menjadi pilihan tetap; (3) siapa yang boleh membaca saat AR Officer berhalangan. Sampai dijawab, portal memakai tafsiran di [rencana 28](28-transfer-proof-plan.md).
