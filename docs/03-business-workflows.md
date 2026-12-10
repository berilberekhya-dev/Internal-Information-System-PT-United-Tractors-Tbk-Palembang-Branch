# Workflow
## Kendaraan
VEH-001: Fakta awal 43 unit, 8 dinas/35 bersama, bukan hard limit. Plat/holder nyata belum tersedia.
VEH-002: Per kendaraan per tanggal WIB. Pemakaian sah pertama identitas+P2H lengkap+foto; berikutnya Quick bodi/panel/surat+foto.
VEH-003 (revisi DEC-053): Kendaraan dinas/holder di luar layanan portal; pengajuan, draft, refresh, approval dan bukti keluar baru ditolak. Histori tetap terbaca sesuai akses. Kendaraan bersama memerlukan approver per mobil, tanpa izin otomatis holder.
VEH-004: Snapshot identitas, pemeriksaan, fitness, foto, teks/versi consent, waktu dan versi kendaraan.
VEH-005: Approver melihat lengkap, konfirmasi approve/reject; perubahan borrower saat approval kendaraan bersama.
VEH-006: Tidak ada tindakan yang mengakhiri tanggung jawab melalui return/selesai pakai. Pencatatan masuk pos DEC-053 hanya mengubah posisi fisik; tanggung jawab tetap sampai approval berikutnya.
VEH-007: Kondisi kendaraan, keputusan izin, borrower terakhir adalah data berbeda.
VEH-008: Security lihat status terbaru per plat; gagal koneksi = belum dapat diverifikasi.
VEH-009: Pending/rejected/held belum membuat P2H sah; melewati 00.00 perlu pemeriksaan baru; borrower tidak reset.
VEH-010: Transaksi/row lock+snapshot versi; keputusan pertama membuat pengajuan lama stale, perlu diperbarui.
VEH-011: Tidak layak ditahan dan diberitahukan tim terkait; tidak menyediakan override perbaikan/derek khusus.
VEH-012: Pengajuan approved tidak ditimpa; refresh menyimpan revisi; boleh cancel sebelum keputusan.
VEH-013: Pemakaian langsung, bukan booking. Borrower terakhir bukan indikator tersedia.

Alur pilih unit → server tentukan P2H/Quick → form/foto/fitness → ringkasan+consent → validasi hari/versi → held/pending → approver → borrower/audit → Security.
19 item dari gambar; buggy whip/radio/4WD N/A sesuai kendaraan. Simpan kesimpulan layak/tidak.
Consent p2h-v1 mencakup kebenaran kondisi unit, kebugaran sesuai isian dan tanggung risiko kerusakan/kehilangan; teks tersimpan bersama submission.
Fitness sesuai sumber; tidur <5 jam/tidak bugar menghalangi kesimpulan siap. Kode/matriks rinci foto menunggu validasi Q-014.

## Temuan dan tiket
FIND-001: Foto+deskripsi+lokasi+tim tujuan.
FIND-002: Tim menetapkan PIC; reassign tim/PIC menjaga history. PIC yang sama merupakan no-op tanpa event/notifikasi baru; penggantian nyata mencatat PIC sebelumnya/baru (DEC-048).
FIND-003: Status open/close; stage assigned/in_progress/awaiting_verification/closed.
FIND-004: PIC kirim hasil/bukti → notif pelapor; tetap open.
FIND-005: Pelapor accept → close; reject dengan alasan → in_progress. Hasil lama tetap tersimpan.
FIND-006: Resolve hanya tim/PIC berwenang; verify hanya pelapor. Tidak auto-close.
IT-001: Tiket oleh pegawai untuk keluhan IT, tujuan tim IT. Jenis Perangkat wajib dipilih: PC, Notebook, Printer, PDT, UPS, Monitor, Smartphone, atau Lainnya dengan isian sendiri. Pilihan ini tidak memerlukan tautan ke master aset. Tiket lama tetap mempertahankan asset_id yang sudah tercatat (DEC-047).
IT-002: Penanganan/verifikasi sama dengan temuan; foto hasil pekerjaan opsional khusus tiket IT, keterangan wajib5–5.000karakter. Hasil tetap open/awaiting_verification sampai pelapor menerima. Bukti temuan GA/K3 tetap wajib (DEC-048).

## Aset/stock taking
ASSET-001: No aset/SN/material PC-laptop/merek/kondisi/lokasi/pengguna UT-mitra/PIC UT.
ASSET-002: Pegawai memasukkan no aset+SN; unallocated dapat klaim; milik orang lain menunggu IT.
ASSET-003: Tidak dikenal/tidak cocok masuk pemeriksaan IT, bukan membuat master sembarang.
ASSET-004: Konflik mempertahankan alokasi lama sampai approved; simpan history.
ASSET-005: Mitra tanpa akun, proses diwakili PIC UT.
STOCK-001: Kampanye periode+daftar aset sasaran. Progres confirmed/total targets.
STOCK-002: Konfirmasi terikat kampanye, aktor/kondisi/lokasi/waktu; tidak ganda.

## Lain
DASH-001: Agregat memakai transaksi yang sama; kondisi unit terpisah dari izin.
INFO-001: Input training/pencapaian manual dengan publication.
LETTER-001: Prototipe contoh lama tidak menerbitkan nomor resmi; penyimpanan browser digantikan LETTER-002/DEC-053 tanpa impor otomatis.


## Notifikasi, register dan pos — DEC-053

NOTIF-004: Feed dialog/pusat bersama, kategori dan kelompok waktu WIB; dibaca setelah tujuan berhasil dibuka. Toast tidak mengambil fokus.
NOTIF-005: Kanal email baru IT Officer uji saja, tidak mengirim backlog; accepted/failed/unknown terpisah dari transaksi dan kanal web. Unknown perlu pemeriksaan sebelum retry manual beralasan.
NOTIF-006: Laptop opt-in per akun/browser setelah klik, localhost/HTTPS, portal tetap terbuka. Cursor menguras lonjakan, klaim atomik lintas tab, logout menghentikan pemantauan.
LETTER-002: Register PostgreSQL manual bersama; manage_letters eksplisit untuk Secretary, ADH/head membaca. Nomor lengkap ternormalisasi unik, revisi/koreksi/batal dengan alasan dan histori. Konflik mempertahankan isian; memuat versi terbaru memerlukan pilihan pengguna. Sinkronisasi dan penomoran resmi otomatis belum tersedia.
VEH-014: Perangkat pos dipasangkan Superadmin sekali, shift PIN personal hash/rate limit, maksimal12jam/inaktif15menit. Reset/nonaktif/revoke mencabut shift; akses terpisah dari akun portal.
VEH-015: Posisi unknown/inside/outside, QR/kode90detik sekali pakai, snapshot versi dan transaksi row lock/idempotensi. Pengemudi sama dengan peminjam; petugas mencocokkan fisik. Token/izin/kondisi/akun/hari WIB diperiksa kembali saat keluar. Outside tidak dapat dialihkan kepada peminjam lain. Masuk setelah midnight boleh, keluar berikutnya memerlukan izin hari baru. Same-day repeat memerlukan kode baru. Pembatalan/revoke tidak menimpa approval; koreksi posisi append-only. Offline/stale gagal tertutup. Operasional memerlukan TLS tepercaya dan SOP.

[Verifikasi aktual](verification-notifications-letters-gate-2026-10-16.md); riwayat kebutuhan sumber tetap pada keputusan dan dokumen sumber.

## Register surat keluar — DEC-057
Daftar → Tambah register → enam field wajib → validasi → konfirmasi → transaksi menerbitkan nomor → kembali ke tabel/nomor/salin/detail. Urutan per tahun tanggal surat lintas semua jenis/departemen, pertama1, selalu1300-A. Tidak ada approval. Secretary mengoreksi field nonnomor dengan alasan/revision; jenis/tahun salah dibatalkan lalu dibuat baru; nomor batal tetap dicadangkan. Konflik mempertahankan editor meski record keluar dari filter. [Rencana23](23-outgoing-letter-register-plan.md).
