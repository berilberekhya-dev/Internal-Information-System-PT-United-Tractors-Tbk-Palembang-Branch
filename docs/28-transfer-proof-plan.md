# Rencana 28 - Penyimpanan Bukti Transfer (AR Officer)

Permintaan pengguna, 15 Desember 2026, meneruskan pesan AR Officer. Cabang `bukti-transfer`, mulai dari `ux-plan` setelah redesign ground-zero (`2532395`). Keputusan: DEC-084. Lokal saja, tanpa push dan tanpa merge.

## Kebutuhan sumber

| ID | Permintaan AR Officer | Di portal |
| :- | :- | :- |
| BT-01 | Nama sales, salesnya siapa | Nama sales, wajib |
| BT-02 | Ke customer mana atau nama customer | Nama customer, wajib |
| BT-03 | Tanggal transfer; bisa memakai hari input, bisa berbeda dari tanggal input | Tanggal transfer, terisi hari ini (WIB) dan bisa diubah. Waktu simpan dicatat terpisah oleh server |
| BT-04 | Dana masuk ke rekening tujuan yang mana | Rekening tujuan, wajib |
| BT-05 | Tujuan pembayaran | Tujuan pembayaran, wajib |
| BT-06 | Attachment | 1 sampai 8 lampiran, PDF, JPG, PNG atau WebP, masing-masing paling besar 10 MB |
| BT-07 | Filter dan tombol search | Tombol Cari di semua kolom teks; filter sales, bank tujuan, dan rentang tanggal transfer |
| BT-08 | Hanya dia yang menginput | Hanya jabatan `AR_OFFICER` yang membuka, menyimpan, dan mengubah |

## Tafsiran tiga poin tambahan (belum dikonfirmasi AR Officer)

| Poin | Tafsiran | Di portal |
| :- | :- | :- |
| "dari yang ngasih" | Pihak yang mengirim dana, yang bisa berbeda dari nama customer | Nama pengirim dana, opsional |
| "bank tujuan" | Bank dari rekening tujuan | Bank tujuan, wajib, sekaligus filter |
| "bukti transfer rincian posting atau tujuan pembayaran" | Keterangan posting yang tertulis di bukti transfer | Rincian posting, opsional, di samping Tujuan pembayaran |

Ketiganya juga bisa dibaca sebagai kunci pencarian. Karena itu ketiganya ikut dicari oleh tombol Cari, sehingga kedua tafsiran terpenuhi.

## Asumsi teknis

- Tanggal transfer tidak boleh setelah hari ini (WIB), karena bukti ada setelah transfer terjadi.
- Nama sales, customer, bank dan rekening adalah teks bebas dengan saran dari isian sebelumnya. Daftar rekening resmi tidak dikarang; bila tersedia, kolom ini dapat menjadi pilihan tetap.
- Lampiran yang dihapus saat mengubah data tidak bisa dibuka lagi, tetapi berkasnya tetap ada di penyimpanan privat. Perubahan data mencatat nilai lama di `audit_events`.
- Kunci pengiriman mencegah data ganda saat koneksi putus; nomor revisi mencegah perubahan saling menimpa.

## Di luar lingkup

Nominal transfer, hapus data, ekspor, pencocokan dengan piutang dan akses baca untuk jabatan lain tidak diminta dan tidak dibuat.

## Langkah dan titik pulih

| Tag | Isi |
| :- | :- |
| `bt-base` | Sebelum fitur ini |
| `bt-selesai` | Migrasi `2026_12_15_000019` (dengan `down()`), aturan akses, simpan, cari, lampiran, layar, navigasi, Beranda, tes dan dokumen |

Rollback: `php scripts/artisan.php migrate:rollback --step=1` pada database yang sudah dimigrasi, lalu `git switch ux-plan` dan `npm run build`. Rollback menghapus tabel beserta datanya.
