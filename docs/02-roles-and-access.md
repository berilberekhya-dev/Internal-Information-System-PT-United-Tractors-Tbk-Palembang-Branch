# Organisasi dan akses

## Role sistem — DEC-049

Keputusan pengguna untuk prepilot menambahkan SUPERADMIN dan DEVELOPER di luar katalog 23 jabatan berikut. Superadmin mempunyai seluruh capability pengelolaan yang tersedia dan pengelolaan feedback. Developer mempunyai pengelolaan feedback serta layanan pengguna login, tanpa hak master. Server mengirim capability efektif dan `can_manage_feedback` kepada UI.

Keduanya bukan head. Approval kendaraan, pekerjaan PIC, verifikasi pelapor, dan broadcast tetap memerlukan penugasan/policy bisnis. Hanya Superadmin membuat, mengubah, reset, atau menonaktifkan akun role sistem. Perubahan hak mencabut sesi terkait; transaksi mengunci akun Superadmin dan melindungi Superadmin aktif terakhir. Admin biasa tetap mengelola akun jabatan biasa. Lihat [rencana19](19-adm-prepilot-plan.md).

Semua pengguna aktif login membaca laporan feedback aktif, komentar, serta screenshot peserta lain. Pelapor mengedit hanya saat Backlog. Pengelola status/arsip/ekspor hanya dua role sistem; arsip menutup akses peserta termasuk file langsung. Keterbukaan feedback tidak memperluas policy lampiran operasional lain.

AUTH-001: Admin membuat akun ID pegawai/password; tanpa registrasi mandiri.
AUTH-002: Role/departemen/capability ditetapkan admin; hak server sumber kebenaran.
AUTH-003: BM → head departemen → jabatan lain sejajar sampai ada struktur resmi.

## Seluruh 23 jabatan
| Kode | Jabatan | Departemen |
|---|---|---|
| BM | Branch Manager | Cabang |
| ADH | Administration Department Head | ADM |
| SECRETARY | Secretary | ADM |
| CASHIER | Cashier | ADM |
| GA_OFFICER | General Affairs Officer | ADM |
| GA_MAINTENANCE | General Affairs Maintenance | ADM |
| IT_OFFICER | IT Officer | ADM |
| AR_OFFICER | Account Receivable Officer | ADM |
| SECURITY | Security | ADM |
| PDH | Part Department Head | Sparepart |
| PTO | Part Transaction Officer | Sparepart |
| COP | Customer Order Processor | Sparepart |
| WAREHOUSE | Warehouse | Sparepart |
| ASC | After Sales Consultant | Sparepart |
| PSC | Parts Supply Chain | Sparepart |
| PART_ADMIN | Administration Part | Sparepart |
| SDH | Service Department Head | Service |
| SERVICE_ADMIN | Administration Service | Service |
| BOO | Branch Operation Officer | Service |
| SCHEDULER | Scheduler | Service |
| SUPERVISOR | Supervisor | Service |
| MECHANIC | Mechanic | Service |
| FACILITY_OFFICER | Facility Officer | Service |

## Hak
| Aktor | Baca | Tindakan |
|---|---|---|
| Semua pegawai | Info/profil/pengajuan sendiri | Mengajukan kendaraan, kasus, klaim; memverifikasi sebagai pelapor |
| Head/BM | Operasional lintas dept/cabang | Broadcast dept sendiri/cabang; write lain perlu kewenangan |
| Anggota tim/PIC | Kasus tim/penugasan | Assign/reassign/resolve sesuai tim |
| Approver mobil | Pengajuan mobil yang ditetapkan | Setuju/tolak |
| Security | Status kendaraan/izin/borrower | Tidak memberi izin |
| Pengelola kendaraan | Master/riwayat | Unit bersama/approver/kondisi administratif; holder historis di luar layanan |
| Pengelola IT | Aset/kampanye/tiket | Master, konflik alokasi, stock taking |
| Pengelola informasi | Konten | Buat/edit/publish |
| Admin akun | Akun/role/capability | Buat/nonaktif/reset/hak |

Capability terpisah: manage_users, manage_vehicles, manage_assets, manage_information, view_security, manage_letters (DEC-053; hanya Superadmin mengubah grant).
Approver utama/pengganti dikonfigurasi per mobil; tidak otomatis semua head.
K3 adalah tim/fungsi, bukan jabatan baru. Anggota tim dan pengelola ditetapkan admin.
Akun mitra tidak disediakan; pengguna aset non-UT dicatat dengan PIC UT.
Akun nonaktif ditolak login/tindakan; aktor sejarah tetap ada. Pemberian/pencabutan hak diaudit.
Admin akun tidak otomatis memiliki izin bisnis seluruh data.

## Akses showcase13 — 2026-10-03
Semua akun aktif login membaca pencapaian published lintas departemen, termasuk file. manage_information memberikan create/edit/publish/withdraw serta akses editorial drafts; subject employee dan head tanpa capability tetap tidak dapat membaca drafts/file. Admin manage_users dapat memberikan capability melalui editor akun. Role tidak otomatis memberi hak tulis. Fixture Irawan/IT, Ega/ADH, Kukuh/AR diperbarui terarah; Kukuh tidak diberi admin/timIT/approval.
## Penegasan akses rencana15

Reset password admin dan penonaktifan membutuhkan `manage_users`, bukan jabatan. Penonaktifan menyimpan alasan/dampak, mencabut semua sesi setelah audit berhasil, dan tidak memindahkan pekerjaan, aset atau tanggung jawab kendaraan. Ganti password sendiri mencabut sesi perangkat lain; pemeriksaan hash server berlaku pada sesi yang masih tersisa. Penghapusan anggota tim dengan PIC kasus open ditahan sampai tindak lanjut eksplisit.

Pemeriksa kesiapan data di `/admin/data-readiness` hanya menampilkan kategori sesuai capability; akses head lintas departemen tidak otomatis menjadi kewenangan admin/approval. Riwayat/notifikasi/pagination/denominator stock taking tetap dibatasi policy server.


## Register dan pos — DEC-053

Capability manage_letters diberikan eksplisit kepada Secretary pada prepilot, tidak otomatis karena jabatan. Pemegang capability mengelola register; head (termasuk ADH) membaca. Hanya Superadmin dapat memberikan/mencabut capability ini; perubahan diaudit dan mencabut sesi. Developer tidak mendapat akses master/register otomatis. Superadmin mengelola perangkat/petugas/posisi pos serta pemeriksaan antrean email, tanpa menjadi approver/peminjam otomatis.

/gate merupakan pengecualian login portal yang terbatas pada browser perangkat terdaftar dan shift petugas aktif. Tanpa pairing tidak ada data kendaraan; saat terkunci hanya identitas petugas untuk memulai shift. Cookie device/shift terpisah, terenkripsi, HttpOnly dan scope /gate; data pos tidak membuka file operasional privat. Surat, bukti izin dan seluruh informasi operasional lain tetap memerlukan login/policy server. Perangkat pos tidak dapat memberi approval.

## Pengecualian akses register surat keluar — DEC-057
Semua login aktif membuat dan membaca register milik akun submit sendiri. Secretary membaca seluruh serta koreksi/batal; ADH membaca seluruh tanpa mutasi. BM/PDH/SDH/Superadmin/Developer dan capability manage_letters tidak memperluas akses di modul ini. Ini menggantikan aturan head/capability surat DEC-053, tanpa memperluas perubahan ke modul lain. Nama pemohon bebas bukan otorisasi. [Rencana](23-outgoing-letter-register-plan.md).

## Penyimpanan Bukti Transfer - DEC-084
Hanya jabatan AR_OFFICER yang membuka, menyimpan, mengubah dan mengunduh lampiran. Head, Superadmin, Developer dan capability lain tidak memperluas akses di modul ini. [Rencana](28-transfer-proof-plan.md).
