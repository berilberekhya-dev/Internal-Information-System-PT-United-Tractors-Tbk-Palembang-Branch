# Kesiapan pilot pertama — Portal UT Palembang

Tanggal 2 Oktober 2026, Asia/Jakarta. Status: paket persiapan lokal; **belum izin menggunakan data/kendaraan riil atau aktivasi pilot**.
Lanjutan tahap 4 setelah UI selesai; tidak mengubah scope, stack, atau keputusan pengadaan. [Status](status.md), [keputusan](decisions.md), [pertanyaan](open-questions.md), [delivery](06-delivery-and-tests.md).

## Urutan berikutnya
1. Lengkapi data master dan tetapkan admin/pengelola/PIC menggunakan format di bawah.
2. GA mengesahkan P2H/Quick, foto, consent, dan aturan kondisi bermasalah (Q-014). ADH mengesahkan matriks izin.
3. IT menetapkan server/jaringan/HTTPS, operator dan backup off-server; fasilitas internal boleh dipilih. Development tetap lokal, tanpa langganan tambahan.
4. Siapkan lingkungan UAT terpisah dari fixture development. Masukkan master yang sudah diverifikasi melalui halaman admin; jangan seed/reset database yang memiliki transaksi.
5. Jalankan checklist per peran, catat bukti/masalah, perbaiki, lalu minta PIC mengulang skenario yang terdampak.
6. Uji kapasitas dan restore pada server tujuan, kemudian ajukan persetujuan pilot dengan hasil konkret.

## Data yang perlu disediakan
Template hanya header kosong, **bukan fitur impor CSV**. Isi salinan di .runtime/pilot-input atau lokasi internal yang disetujui; jangan masukkan data pegawai sebenarnya/password ke repository.
ID pegawai dipakai sebagai referensi antarfile, kemudian dipetakan ke akun di aplikasi. Buat akun terlebih dahulu, kemudian tim/kendaraan/aset. Jangan mengganti data contoh menjadi master riil dengan mass rename.

| File | PIC penyedia | Isi / gate |
|---|---|---|
| [Pegawai](pilot/templates/employees.csv) | Admin/HR/PIC departemen | Q-001; ID, nama, role_code, lokasi, aktif, kewenangan. |
| [Kendaraan](pilot/templates/vehicles.csv) | GA/ADH | Q-002; plat/nama, jenis, holder, approver utama/pengganti, kondisi, perlengkapan. Baseline 43 = 8 dinas + 35 bersama; konfirmasi jumlah nyata, bukan batas sistem. |
| [Tim dan anggota](pilot/templates/team-memberships.csv) | Admin/PIC fungsi | Q-003; tim GA/IT/K3 dan anggota pegawai aktif. K3 fungsi/tim, bukan jabatan baru. |
| [Aset](pilot/templates/assets.csv) | IT Officer | Q-004; nomor/SN, perangkat, kondisi/lokasi, pengguna UT atau mitra, PIC UT. |
| [Stock taking](pilot/templates/stocktake-targets.csv) | IT Officer | Periode dan daftar sasaran; satu baris per aset sasaran, jangan menduplikasi target. |
| [Informasi](pilot/templates/information.csv) | Pengelola informasi | Q-005; jadwal/pencapaian Palembang, konten manual yang disetujui. |

### Petunjuk pengisian
- employees: role_code dari [23 jabatan](02-roles-and-access.md); departemen diturunkan server, bukan kolom bebas. active true/false. capabilities pisahkan dengan titik koma: manage_users;manage_vehicles;manage_assets;manage_information;view_security. Kosong berarti tanpa kewenangan tambahan. Jabatan/tim tidak otomatis sama dengan capability. Tidak ada kolom password.
- vehicles: kind official/shared; holder wajib untuk official, kosong untuk shared. Primary dan backup harus akun aktif yang ditetapkan GA/ADH dan berbeda. Server saat ini boleh menyimpan backup kosong untuk master belum lengkap; sebelum pilot matriks pengganti harus diisi/disahkan. condition normal/problem/maintenance, active true/false. optional_equipment = buggy_whip;radio;four_wd yang benar-benar terpasang; kosong bila tidak terpasang.
- memberships: satu baris per anggota, team_code huruf besar/angka/underscore, sesuai tim nyata. Penetapan PIC kasus dilakukan saat penugasan, bukan berarti semua anggota otomatis PIC.
- assets: material pc/laptop; condition normal/suboptimal. user_employee_id untuk pegawai UT atau external_name/position/organization untuk mitra, bukan keduanya. pic_employee_id wajib pegawai UT aktif. Nomor aset dan serial masing-masing unik.
- stocktake: campaign_code hanya referensi lembar kerja, bukan nomor resmi aplikasi; tanggal YYYY-MM-DD menurut WIB, akhir tidak sebelum awal; asset_number harus ada pada master.
- information: kind training/achievement/announcement; judul/deskripsi/lokasi asli tidak diterjemahkan otomatis. published true/false; awali false (draft), true setelah persetujuan. Kolom waktu starts_at ISO8601 dengan offset +07:00 (atau kosong bila tidak relevan).
- CSV memakai koma; nilai berisi koma/baris baru dibungkus tanda kutip dan kutip di dalam digandakan. Contoh nilai pada penjelasan ini format, bukan identitas/data master rekaan.

## Checklist UAT
[Checklist terisi skenario](pilot/uat-checklist.csv) memiliki 24 kasus dan status awal not_run, tanpa klaim lulus pegawai.
Isi actual_result, status, tester, tested_at_wib, evidence_ref dan issue_id. Status allowed: not_run/pass/fail/blocked. Evidence berupa referensi internal screenshot/foto/rekaman audit; hindari password atau foto sensitif di dokumen publik.
Kondisi blocked memerlukan alasan; jangan dihitung sebagai pass. Temuan masalah dicatat pada [register](pilot/issue-register.csv).

| Kelompok | Skenario |
|---|---|
| Akun dan akses | UAT-001..003: login/pw awal, 23 jabatan, URL/API/foto privat. |
| Kendaraan | UAT-004..011: holder/shared, full/quick, penolakan, midnight/stale, race/idempotency, Security/koneksi, consent immutable. |
| Temuan dan IT | UAT-012..015: assign/reassign, resolve/verify/reject, tiket dan data scope. |
| Aset | UAT-016..018: konflik alokasi, mitra/PIC UT, target stock taking. |
| Informasi/notifikasi | UAT-019..020: data dashboard dan broadcast/unread/retry. |
| UI/perangkat | UAT-021..022: bahasa/tema/keyboard/modal/HP dan kewenangan beranda. |
| Operasional | UAT-023..024: 20 aktif serta restore DB/foto pada server tujuan. |

Skenario kritis harus seluruhnya pass, 0 masalah kritis terbuka. ≥95% seluruh skenario UAT adalah **target usulan charter**, belum disahkan; gunakan kriteria penerimaan yang disepakati sebelum mulai. Penyebut seluruh kasus dalam cakupan disepakati, bukan hanya kasus yang sudah dijalankan. Lulus tes otomatis development tidak menggantikan pengujian pegawai atau pembuktian server tujuan.

## SOP yang menunggu pengesahan
GA menetapkan item P2H resmi/fitness, penggunaan N/A, standar sudut/kualitas/jumlah foto, teks consent, matriks bahaya/penahanan, retensi foto serta approver cadangan. Implementasi sementara item issue → held bersifat konservatif, bukan SOP perbaikan/derek.
Persetujuan sah memindahkan tanggung jawab; tidak ada return/selesai pakai. Pending/rejected bukan P2H sah hari itu. Jam operasional WIB, penyimpanan UTC. Temuan/tiket close hanya setelah pelapor menerima; alokasi konflik menunggu IT.

## Gate operasional dan pengesahan
- Server/lokasi data/jaringan dan URL HTTPS: [belum ditetapkan].
- Operator deploy/monitoring dan penerima sistem: [belum ditetapkan].
- Backup off-server/key terpisah/retensi harian: [belum ditetapkan]; target RPO 24 jam/RTO 8 jam harus dibuktikan.
- Hasil restore server tujuan dan kapasitas 20 aktif: [belum tersedia].
- P2H/approval/master asli dan hasil UAT: [belum disahkan].
- Sponsor/owner dan tanggal aktivasi: [belum ditetapkan].

## Batas pekerjaan
Container lokal dapat digunakan untuk verifikasi; bukan staging organisasi. Instagram menunggu Q-016 dan tidak termasuk pelaksanaan UAT portal ini; buat daftar FAQ dan sales resmi dahulu sebelum integrasi. Surat resmi, Sparepart/Service, SSO dan perbaikan khusus tetap menunggu kebutuhan lanjutan. Tidak ada pembelian atau deployment eksternal dari paket ini.

## Tambahan usability UX11 — 2026-10-03

[Implementasi dan verifikasi teknis UX11](verification-ux-quality-2026-10-03.md) selesai lokal. [Panduan sesi](12-usability-validation.md) serta [CSV12tugas enam peran](pilot/usability-sessions.csv) tersedia; semua not_run. Checklist24UAT di atas tetap not_run. Tes otomatis tidak mengisi signoff pegawai atau persetujuan pilot.
