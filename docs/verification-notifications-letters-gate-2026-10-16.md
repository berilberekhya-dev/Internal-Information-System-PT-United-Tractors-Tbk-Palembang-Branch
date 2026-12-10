# Verifikasi DEC-053 — 2026-10-15–16

Implementasi teknis [rencana20](20-notifications-letters-gate-plan.md) sudah tersedia pada prepilot. Email nyata masih nonaktif; pos belum dinyatakan operasional. Data fiktif prepilot, demo lama dan QA tetap terpisah. Tidak ada reset/seed/password ulang, deployment eksternal atau benchmark baru.

## Perilaku yang diterapkan

- NOTIF-004: dialog dan pusat memakai feed bersama dengan ikon kategori, kelompok waktu WIB, unread, wrap, loading/kosong/error dan toast tanpa mengambil fokus. Dibaca sesudah tujuan berhasil dibuka; kegagalan navigasi tetap dapat dipulihkan.
- NOTIF-005: email kanal terpisah dari outbox, hanya notifikasi baru akun IT Officer yang ditentukan setelah cutoff aktivasi. Template logo UT resmi inline, Cabang Palembang, aksen kuning/hitam, WIB/referensi/Prepilot/tombol portal dan teks biasa. Tidak mengirim bukti privat atau kode pos. Accepted hanya penerimaan SMTP; unknown tidak diulang otomatis. Superadmin dapat meninjau status/retry beralasan.
- NOTIF-006: tombol opt-in di Pengaturan, izin diminta setelah klik. Cursor ascending100 menguras lonjakan; IndexedDB mengklaim event atomik lintas tab. Baseline login/reload tidak memunculkan backlog; logout/pagehide menghentikan pemantauan. HTTP LAN memakai kanal web; notifikasi sistem memerlukan localhost/HTTPS dan portal terbuka.
- LETTER-002: register PostgreSQL manual dengan pencarian/tanggal/pagination, detail, koreksi dan pembatalan beralasan/berhistori. Secretary diberi manage_letters eksplisit, ADH/head membaca, hanya Superadmin mengubah capability. Nomor ternormalisasi unik dan revision terkunci. Konflik dua tab mempertahankan isian; memuat versi terbaru meminta pilihan/konfirmasi, tanpa overwrite diam-diam. Tidak mengimpor prototipe browser atau menerbitkan nomor otomatis.
- VEH-003 revisi: official/holder ditandai di luar layanan; tidak dikonversi menjadi shared. Pengajuan/draft/refresh/approval/proof baru ditolak, histori tetap sesuai akses. Daftar/angka operasional hanya shared aktif.
- VEH-014/015: pos memakai perangkat terdaftar dan shift PIN personal, bukan login portal. Pairing sekali, PIN hash/rate limit, batas12jam/inaktif15menit, reset/nonaktif/revoke mencabut shift. QR/kode90detik terikat izin/peminjam/versi; keluar memeriksa ulang kondisi/hari/akun/token/posisi dalam transaksi. Kendaraan outside tidak dialihkan kepada peminjam lain. Masuk mencatat posisi tanpa mengakhiri tanggung jawab; keluar berulang hari sama memerlukan kode baru. Idempotensi menjaga retry respons hilang; koreksi/revoke beralasan tidak menimpa approval. Tidak ada force-exit saat offline atau belum terverifikasi.

## Lingkungan dan hasil

| Pemeriksaan | Hasil aktual |
|---|---|
| TypeScript, frontend, build | Lulus;11tes frontend. Diulang sesudah perbaikan editor surat2026-10-16 |
| Pint | Lulus pemeriksaan akhir2026-10-16 |
| Backend PostgreSQL ut_portal_test |147tes/1657assertions lulus pada tahap verifikasi penuh; perubahan terakhir hanya frontend/editor dan dokumentasi/helper konfigurasi |
| Concurrency PostgreSQL dua proses |10tes/50assertions lulus; gate dua petugas, retry UUID sama, nomor surat bersamaan serta regresi transaksi lama |
| Chromium run akhir |7/7, tanpa skipped/flaky; fitur baru5, scroll wheel dan pemulihan kegagalan buka notifikasi |
| WebKit run akhir |6/6, tanpa skipped/flaky; fitur baru5 dan scroll wheel |
| Tambahan konflik surat dua tab |1/1 Chromium dan1/1 WebKit pada build akhir; isian tab kedua tetap, load latest eksplisit, ADH read-only, batal/duplikat |
| Layout |180kombinasi notifikasi/register/settings per engine:15lebar ×2tema ×2bahasa ×3halaman; tambahan gate5lebar landscape pendek |
| Visual akhir | Screenshot QA390px dialog notifikasi/gate dan1366px pusat notifikasi/register ditinjau; data sudah selesai dimuat, tidak ada password dalam screenshot |
| Preview localhost8000 | Login ADH, register read-only,35shared saja, pusat notifikasi/Settings lulus |
| LAN8002 | Health/login/gate-state publik HTTP200 dari laptop host; unpaired tidak membuka data kendaraan. Bukan bukti login dari perangkat lain |

Lebar layout:320,360,375,390,412,430,600,759,760,768,820,1023,1024,1366,1920px; termasuk sebelum/sesudah breakpoint dan viewport pendek. Pemeriksaan overflow tidak menggantikan seluruh pengujian fisik keyboard/zoom/safe area.

Suite browser: `tests/browser/notifications-letters-gate.spec.ts`, regresi `scroll-wheel.spec.ts` dan kasus kegagalan baca pada `quality-drafts.spec.ts`. Backend: `tests/Feature/LettersGateNotificationsTest.php`, concurrency pada `tests/Concurrency`. Bukti lokal ignored tersimpan di `.runtime/prepilot-adm/dec053-evidence/`: chromium-final.json, webkit-final.json, chromium-letter-conflict.json, webkit-letter-conflict.json, preview-smoke.json dan empat screenshot. Jangan menyalin trace/session/cookie/katalog ke Git.

## Alur dan penolakan yang diperiksa

| Area | Bukti pengujian |
|---|---|
| Register | Capability/head read, nomor ganda termasuk race, koreksi/revision, void/history, filter until tanpa from, penolakan grant oleh admin biasa; browser create/correction/read-only/void/duplicate dan konflik dua tab |
| Holder | Semua jalur baru termasuk draft/refresh/approval/proof ditolak; histori dapat dibaca; pending lama tidak masuk angka operasional |
| Device/shift | Unpaired/locked privacy, pairing sekali, PIN limit/reset, secure-transport guard, revoke/idle dan pencabutan shift |
| Crossing | Expired/invalid/replay/version mismatch/unknown/account-condition changes, exit-entry-repeat, hari WIB berganti, outside transfer ditolak, peminjam sama boleh, revoke tidak menimpa approved, peminjam lama tidak mencabut izin terbaru |
| Retry/race | Dua petugas memperebutkan satu kendaraan menghasilkan satu exit; UUID retry hasil pertama tanpa event tambahan; browser sengaja menghilangkan respons setelah commit lalu memakai referensi sama |
| Browser bisnis | AR Officer isi P2H/foto/fitness/consent → ADH approve → Superadmin konfirmasi posisi fiktif/petugas/perangkat → kiosk shift → offline ditolak → bukti QR → cocokkan plat/identitas → exit/retry → entry → replay ditolak → borrower revoke → kunci shift |
| Email | New-only/mapping/no backlog, uniqueness/rollback, kredensial hilang tidak menggagalkan web, accepted sekali dengan Mail fake, unknown tidak retry, logo/teks privat disaring |
| Laptop | Burst15, dedupe dua tab/reload/logout, izin diterima/ditolak dan fallback insecure yang disimulasikan; constructor Notification dimock, bukan popup OS nyata |

Identitas pengemudi fisik harus dicocokkan petugas. Checkbox bukan sensor kendaraan atau bukti identitas otomatis. Tanpa palang/sensor sistem tidak menjamin pencegahan pelolosan fisik di luar prosedur.

## Data, backup dan aktivasi

Backup terenkripsi sebelum migrasi: `.runtime/prepilot-adm/backups/ut_portal_prepilot_adm-1792077581199`. Migrasi additive000010 dan rollout hanya pada prepilot/QA. Prepilot memiliki44vehicle fixture,9official dikeluarkan sehingga35shared. Secretary mendapat capability eksplisit dengan audit/pencabutan sesi; password/identitas akun tidak diubah. Snapshot16tabel legacy membandingkan jumlah/digest dengan pengecualian hanya kolom baru serta grant Secretary yang memang diotorisasi; seluruhnya cocok. Lampiran/transaksi/feedback lama tetap.

Backup pascamigrasi `.runtime/prepilot-adm/backups/ut_portal_prepilot_adm-1792081927548` direstore ke database `ut_portal_restore_1792081927548` dan folder terpisah.31jumlah tabel cocok dan15hash file privat terverifikasi. Snapshot:26users,44vehicles,5vehicle_requests,6cases/17events,12assets,1stocktake/12targets,14attachment rows/15private files,8feedback/1comment/24events,10drafts,112audit,58outboxes/58notifications. Tabel baru register/pos/delivery kosong pada backup prepilot ini; jangan menyebutnya sebagai restore transaksi pos berisi. QA browser berisi simulasi register/pos terpisah dan dipertahankan antar-run.

8000 dan8002 tetap memakai prepilot. Pemeriksaan2026-10-16:8000,8090 dan PostgreSQL55432 loopback;8002 terikat Ethernet192.168.100.186. Wi-Fi saat inspeksi tidak terhubung. URL peserta `http://192.168.100.186:8002/login`; IP dapat berubah. Build baru terbaca setelah reload. Tidak mengubah firewall, database binding, ExecutionPolicy atau membuka QA ke LAN.

Demo lama tidak dimigrasi atau diklasifikasi ulang. Backup read-only demo tetap tersimpan; runtime menolak pemilihan demo yang belum memiliki schema DEC-053 sebelum menghentikan prepilot. Jangan memperluas migrasi demo tanpa otorisasi baru.

## Temuan selama verifikasi dan batas

Konflik editor surat awalnya mengubah React key sesuai revision sehingga isian di tab kalah bisa hilang. Key tersebut dihapus, versi server dan draft form dipisahkan, pemuatan terbaru eksplisit ditambahkan; regresi dua engine lulus. Percobaan awal tes berjalan pada build lama karena typecheck menemukan API useForm bernama setDefaults, bukan defaults; diperbaiki dan build/rerun lulus. Tidak dihitung sebagai hasil lulus awal.

Percobaan browser sebelumnya mengungkap selector sidebar tersembunyi, interaksi sebelum modal selesai ditutup dan canceled fetch saat navigasi cepat. Selector/sinkronisasi tes diperbaiki, watcher membersihkan pemantauan saat pagehide; suite akhir lulus. Screenshot awal diambil saat loading; pengambilan ulang menunggu data dan ditinjau kembali.

Peninjauan otomatis menolak perluasan klasifikasi/capability ke demo lama karena di luar cakupan prepilot terisolasi; perintah itu tidak dijalankan. Peninjauan juga menolak smoke login melalui HTTP LAN karena mengirim password tanpa enkripsi; autentikasi diuji melalui localhost, LAN hanya endpoint publik. Percobaan patch akhir pada sesi sebelumnya sempat tidak dieksekusi karena peninjauan mencapai usage limit; sesudah pengguna meminta continue2026-10-16, patch normal dan tes yang relevan selesai, tanpa bypass.

Status berikut tetap **not_run/pending**, bukan pass:

- App Password Gmail belum tersedia; tidak ada email nyata dikirim ke Outlook. Pemilik akun harus mengotorisasi pengirim melalui prompt lokal, bukan memberikan password Gmail biasa/chat. Rendering Outlook, penerimaan inbox dan klik dari perangkat penerima belum diperiksa.
- Popup notifikasi OS nyata, browser latar belakang pada perangkat fisik dan izin OS belum diperiksa. Mock API tidak membuktikan OS delivery; browser ditutup/Web Push di luar tahap.
- Firefox tidak dijalankan; WebKit portable bukan iPhone fisik. Kamera nyata, Android/iPhone, pinch zoom/keyboard/safe area fisik dan UAT peserta belum.
- Prepilot belum memiliki perangkat/petugas/posisi awal yang dikonfirmasi. Aktivasi pos operasional menunggu TLS tepercaya/SOP/pemeriksaan fisik; HTTP LAN hanya simulasi. Tidak mengklaim pencegahan kolusi fisik mutlak.
- Sinkronisasi surat/aturan nomor otomatis belum diputuskan. Data asli, off-server backup, operator dan gate pilot lama tetap terbuka. Performa tidak diuji ulang sesuai DEC-050.

Panduan berikutnya: [runbook email/pos](notification-email-gate-runbook.md), [panduan role](prepilot-adm-simulation-guide.md), [akses](02-roles-and-access.md), [workflow](03-business-workflows.md). Hasil manusia tetap dicatat hanya setelah peserta menjalankan tugas.

Matriks tambahan: [13kelompok verifikasi teknis dan pending](pilot/dec053-verification-matrix.csv). Matriks prepilot lama tetap419baris (260otomatis/159manusia); delapan tugas holder diperbarui ekspektasinya sesuai keputusan terbaru tanpa mengisi hasil manusia.
