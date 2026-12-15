# Keputusan
Tanggal 2026-10-01, Asia/Jakarta. Dasar: jawaban pengguna dalam percakapan. Keputusan lama tidak dihapus; tandai digantikan.

| ID | Keputusan |
|---|---|
| DEC-001 | Seluruh proyek D:\cryo_unitedtractors\web-project |
| DEC-002 | Jangan gunakan existing skill |
| DEC-003 | Pilot operasional sampai 100 akun, uji 20 aktif |
| DEC-004 | Public = semua pegawai login, bukan internet |
| DEC-005 | Hosting belum dipilih; lokal dahulu |
| DEC-006 | Layanan bersama via beranda untuk seluruh dept |
| DEC-007 | Kendaraan+temuan dahulu; aset/tiket operasional bertahap; surat prototipe |
| DEC-008 | Tanpa brand, nama deskriptif Portal Operasional Internal UT Palembang |
| DEC-009 | Approver utama/pengganti per mobil |
| DEC-010 | Borrower/tanggung jawab berganti saat pengajuan berikut disetujui |
| DEC-011 | Holder saat auto-approved setelah validasi |
| DEC-012 | Temuan/tiket close saat pelapor menerima hasil clear/selesai/aman |
| DEC-013 | Temuan ditujukan tim, lalu PIC |
| DEC-014 | Konflik alokasi aset menunggu IT; alokasi lama tetap |
| DEC-015 | Laravel+React+PostgreSQL; UI/UX dimaksimalkan |
| DEC-016 | Admin membuat akun ID pegawai+password |
| DEC-017 | Quick bodi/panel/surat+foto |
| DEC-018 | Notifikasi in-app saja |
| DEC-019 | Training input manual terkelola |
| DEC-020 | Pengguna aset termasuk non-UT; PIC UT |
| DEC-021 | Derekk/perbaikan khusus ditunda, fokus wajib P2H |
| DEC-022 | Implementasikan rencana, dokumentasi pertama |

## Asumsi teknis yang eksplisit
A-001 K3 tim/fungsi; tidak menambah jabatan.
A-002 UTC+Asia/Jakarta; penggunaan kendaraan langsung/tanpa booking.
A-003 Snapshot versi/hari; pending tidak membuat P2H sah.
A-004 Queue/outbox DB dan polling; storage private; tanpa CDN eksternal.
A-005 Linux VM/Compose portable; runtime dev portable diperbolehkan.
A-006 Target backup harian/retensi 30 hari/RPO24h/RTO8h.
A-007 Admin teknis terpisah kewenangan bisnis.
A-008 Mitra tanpa akun; PIC UT mewakili stocktake/tiket.

## Catatan teknis implementasi 2026-10-02
A-009 Item issue pada P2H ditahan selama matriks AA/A belum disetujui. Sumber: asumsi konservatif implementasi, bukan keputusan pengecualian pengguna; Q-014 tetap gate. DEC-021 tetap menunda repair/towing.
A-010 Header odometer/service kilometer/keterangan mengikuti image4; tidak diisi dengan data asli rekaan.
A-011 Case finding/IT memakai entity internal yang sama dengan kind, penutupan tetap pelapor sesuai DEC-012.
A-012 Surat localStorage berlabelcontoh, bukan ledger resmi; aturan penomoran belum disetujui.
A-013 Pengujian lokal Windows tidak membuktikan capacity Linux atau deployment; retensi/RPO/RTO A-006 tetap target belum operationally activated.
Tidak ada keputusan pengguna baru yang menggantikan DEC-001..022 pada pesan continue.

## Catatan resume 2026-10-02

Sumber pengguna: permintaan jeda diikuti “lanjut”; pekerjaan dilanjutkan, tanpa perubahan aturan bisnis DEC-001..022. Catatan lingkungan lama bukan kondisi terkini.

A-014 Docker DNS/upstream dinamis dan readiness sesudah restart dipilih setelah reproduksi Nginx memakai IP app lama. Sumber: bukti teknis lokal; bukan perubahan izin kendaraan.
A-015 Image, browser, beban 20 sesi dan age restore pada Linux container lokal telah lulus. Batas A-013 diperjelas: bukti container tersedia, tetapi kapasitas VM tujuan/deployment/off-server/RPO-RTO produksi belum terbukti. A-006 tetap target.
A-016 Aksesibilitas dasar keyboard/modal/sampel kontras dan log JSON aktif diverifikasi; audit aksesibilitas penuh dan alert operator belum. Sumber: implementasi/tes, bukan persetujuan stakeholder.

A-017 Panduan CLAUDE.md bawaan vendor diganti dengan pointer konteks lintas agent. Instruksi vendor PHP8.5/Boost bertentangan dengan stack/larangan pengguna; bukan kebutuhan sumber. Sumber: inspeksi file dan DEC-002/015.
A-018 ID backlog lama tetap, tetapi ruang nama backlog dan kebutuhan ditegaskan serta diberi tabel hubungan; penomoran dan aturan bisnis tidak berubah. Sumber: pemeriksaan kontinuitas dokumentasi.

## Pengajuan layanan — 2026-10-02

DEC-023 Pengguna menyatakan Codex US$20 per bulan pasti akan diambil. Status: pilihan pengajuan tetap, bukan bukti transaksi pembelian. Sumber: pesan pengguna beserta proposal ADM/Instagram.
USUL-001 Rekomendasi Railway Pro untuk hosting dan Supabase Pro untuk PostgreSQL/foto; Manychat Essential bulanan jika Instagram ikut. Belum disetujui pengguna/IT; tidak mengganti DEC-005 atau Q-006..009. Lihat 08-budget-recommendation.md untuk harga, sumber, batas dan kebutuhan integrasi.


## Arah pengadaan development — 2026-10-02

DEC-024 Pengguna mengarahkan development dahulu dengan Codex US20 per bulan saja; langganan lain ditunda sampai evaluasi pilot pertama. Sumber: pertanyaan lanjutan pengguna tentang menunda database/hosting. USUL-001 tetap referensi calon pilihan, bukan otorisasi membeli sekarang. Development memakai runtime/database/storage lokal yang sudah tersedia; kebutuhan server pilot nyata dievaluasi bersama IT.


## Rencana UI/UX dan handoff akun — 2026-10-02

Sumber: permintaan pengguna mengenai tampilan, jawaban klarifikasi dalam
percakapan, dan permintaan menyimpan rencana/prompt untuk implementasi nanti.
Detail: [rencana UI/UX](09-ui-ux-implementation-plan.md).

DEC-025 Pengguna meminta tema terang/gelap, seluruh modal dan pop-up
notifikasi di tengah, serta logo UT asli dari internet; jangan generate ulang.
DEC-026 Non-head tidak melihat Ruang departemen. Klarifikasi pengguna:
departemen sendiri normal bagi head, departemen lain abu-abu tetapi tetap
bisa diklik untuk membaca; BM seluruh departemen normal. Policy tindakan
server tetap berlaku.
DEC-027 Beranda memprioritaskan pekerjaan sesuai peran, kemudian layanan
pribadi; jelaskan tujuan tindakan, bedakan pengelolaan IT dari layanan staf.
DEC-028 Nama tampilan fixture menjadi realistis; ID login tetap. Penanda
Lingkungan pengembangan pada login/pengaturan. Ini menggantikan kewajiban
label demo pada setiap tampilan operasional; data tetap fiktif dan guard
produksi tetap berlaku. Jangan mengubah data asli atau riwayat persetujuan.
DEC-029 Indonesia/English untuk antarmuka dan pesan sistem; pengguna memilih
antarmuka saja, sehingga tulisan pengguna/pengumuman tidak diterjemahkan
otomatis.
DEC-030 Pengguna meminta rencana Markdown dan prompt TXT disimpan dahulu
untuk pergantian akun; belum meminta implementasi perubahan UI pada sesi ini.

A-019 Default rencana: tema mengikuti perangkat, bahasa Indonesia; simpan
preferensi per akun dan gunakan preferensi perangkat sebelum login.
A-020 (riwayat perencanaan) Struktur tema/terjemahan, satu dialog notifikasi,
fixture aman/idempotent, dan pengujian awalnya belum dijalankan. Per 2026-10-02
pendekatan ini sudah diimplementasikan dan diuji; lihat laporan UI terbaru.
DEC-031 (2026-10-02) Pengguna meminta lanjut mengeksekusi rencana UI/UX dan
memperbarui rencana lengkap serta prompt akun baru seiring implementasi.
DEC-030 kini merupakan riwayat handoff sebelum implementasi, bukan penundaan
aktif. Tidak menambah otorisasi pembelian/deployment eksternal.

DEC-032 (2026-10-02) Pengguna meminta side task isian project charter dari
Usulan Awal dengan susunan contoh gambar. Draf bukan persetujuan KPI, jadwal,
pengadaan, penunjukan sponsor/owner atau tanda tangan. [Charter](project-charter-draft.md)
mempertahankan portal ADM + Instagram dalam sumber, keputusan development
lokal/Codex terbaru, dan hal yang masih perlu dikonfirmasi.

A-021 (2026-10-02) Isian charter memakai jadwal relatif B1–B6 karena sumber
6 bulan tetapi template Desember–April hanya 5 bulan. Target UAT/FAQ adalah
usulan penerimaan; angka peningkatan efisiensi tanpa baseline tidak dikarang.

DEC-033 (2026-10-02) Pengguna meminta project charter copy berbahasa Inggris. File docs/project-charter-copy.txt diterjemahkan; scope, KPI usulan, estimasi anggaran, durasi dan placeholder tidak diubah. Ini keputusan bahasa berkas copy, bukan persetujuan charter.

DEC-034 (2026-10-02) Pengguna meminta project charter copy sederhana dan singkat; TXT Inggris diringkas. Rincian/asumsi lengkap tetap pada MD charter.

DEC-035 (2026-10-02) Copy charter tetap Inggris dan singkat, tetapi background diperluas sesuai feedback pengguna untuk menjelaskan kebutuhan/proyek dengan cukup konteks.

DEC-036 (2026-10-02) Pengguna meminta KPI/Metric dipisahkan dari Target pada project charter copy. TXT memakai dua daftar bernomor yang berpasangan; target tetap usulan.

DEC-037 (2026-10-02) Pengguna meminta kembali melanjutkan rencana setelah side task charter. Penguatan/verifikasi container lokal dan paket persiapan pilot dilanjutkan dalam scope tahap4; tidak menambah otorisasi pembelian, akses Meta, data riil, atau deployment eksternal.

## DEC-038 — Upgrade kualitas UX, 2026-10-02
Sumber: pengguna meminta implementasi rencana UT Portal UI/UX Quality Upgrade. Rencana lengkap docs/11-ux-quality-plan.md. Ganti welcome blocking dengan ringkasan home dan buka notifikasi langsung, mark read sesudah navigation sukses; menggantikan keputusan UI terdahulu yang bertentangan. Theme binary switch, Follow device profil; draft privat server foto/revision/max10/7hari/atomic consumption. Rework layout/alur tanpa mengubah bisnis. Lokal, tanpa skill/delegasi/pembelian/deployment.

A-022 (2026-10-03), asumsi implementasi operasional: pada host Windows ini, build context root Docker sempat macet; helper source-only mempertahankan Dockerfile/stack/image app bersama tanpa secrets/storage host. Bukan perubahan hosting atau deployment. UX11 diperkuat dengan recovery entry/page module failures dan guard Back/Forward supaya gangguan yang ditemukan tidak menghilangkan konteks. Tidak mengubah aturan bisnis atau keputusan pengguna.

## Layout adaptif dan showcase — 2026-10-03
DEC-039 Pengguna menyetujui [rencana13](13-responsive-showcase-plan.md): desktop>=1024px sidebar disembunyikan penuh, pilihan disimpan per akun/browser; drawer di bawah1024px. Identitas header kanan atas dengan role bold, tanpa hover popup. Kartu berlabel eksplisit berdasarkan content-width<760px menggantikan heading tabel otomatis.
DEC-040 Showcase untuk seluruh akun login lintas departemen, preview3 di Home. Untuk saat ini petugas manage_information mengelola, bukan self-submit staff. Entitas terpisah dari pengumuman/jadwal; file optional PDF/image<=10MB privat; draft hanya editor, withdrawal mencabut akses reader. Training attendance tidak otomatis qualification.
DEC-041 Nama yang diminta pengguna: it_officer.demo=Irawan, adh.demo=Ega, ar_officer.demo=Kukuh. Gunakan AR yang sudah ada dengan hak staff; update terarah setelah backup, tanpa mengganti ID/password/role/permissions/histori. Nama ini keputusan pengguna, bukan penyalinan data pribadi DOCX.
A-023 Tiga contoh showcase pelatihan lintas departemen hanya di local+demo, detail menyatakan fiktif, tanpa mengarang sertifikat/kualifikasi asli. portal:showcase-examples additive/idempotent; data/petugas riil tetap Q-001/Q-005.

## DEC-042 — Header HP ringkas dan Settings, 2026-10-03

Pengguna menilai screenshot header HP terlalu ramai dan meminta rencana langsung diimplementasikan, kemudian menyetujui menu Settings termasuk Personalization. [Rencana14](14-mobile-simplicity-plan.md) menggantikan bagian header HP dua baris pada DEC-039. Di bawah760px gunakan satu baris dengan nama/avatar; ketuk akun membuka identitas lengkap (role bold), tema/bahasa cepat serta tautan Settings dan Profil. Notifikasi HP melalui navigasi bawah. Desktop tetap kontrol langsung dan identitas lengkap. /settings terautentikasi memuat Personalisasi, pilihan mengikuti perangkat dan akses profil/keamanan. Profil mempertahankan identitas/lokasi/password. Showcase memakai judul ringkas dan filter yang dibuka saat dibutuhkan; pencarian dan indikator filter aktif tetap terlihat. Tidak mengubah aturan bisnis, akses showcase atau data akun.

## DEC-043 — Peningkatan kualitas pilot, 2026-10-05

Sumber: pengguna menyetujui implementasi [rencana15](15-pilot-quality-plan.md), kemudian meminta continue. Fokus kualitas modul yang tersedia: umur pekerjaan tanpa SLA, form master dengan pemeriksa kesiapan, pencabutan sesi, serta penonaktifan langsung dengan alasan/dampak tanpa pemindahan tanggung jawab otomatis. Semua pengujian browser berikutnya memakai database dan lampiran terpisah dari akun demo pengguna. Tidak ada pembelian, deployment eksternal, seed ulang database aktif, atau perubahan aturan bisnis. Pelaksanaan usability/UAT manusia tetap menjadi bukti tersendiri.

A-024 — Implementasi teknis: koneksi PostgreSQL menggunakan UTC secara eksplisit, sesuai arsitektur; data histori tidak ditulis ulang. Diagnostic memakai heartbeat maksimal 180 detik, outbox tertunda maksimal 120 detik, disk bebas minimal 256 MB, dan backup berhasil maksimal 24 jam. Metadata backup yang selesai disimpan setelah arsip terenkripsi terbentuk; hasil restore dicatat terpisah. Port 8090/8091 khusus browser/load lokal dengan database `ut_portal_browser_*` dan storage terpisah.
## Resume terotorisasi — 2026-10-07

Pengguna membaca prompt lanjutan lalu menyatakan "yes, now you can continue". Ini mencabut jeda implementasi/verifikasi pada prompt2026-10-05; scope tetap DEC-043, lokal tanpa deployment/pembelian/delegasi. Bukan keputusan aturan bisnis baru.

A-025: folder aktif dari konteks pengguna sekarang `D:\cryo_unitedtractors\untr-web-project`; path absolut PHP ignored dikoreksi dari folder lama. Riwayat DEC-001 dan dokumen sumber tidak dihapus. Docker Desktop gagal pada socket runtime Windows; quarantine reversibel direktori socket memulihkan engine tanpa reset volume/data. Perbaikan lab boot fixed/input16px dan fixture navigasi mandiri adalah koreksi implementasi, bukan perubahan bisnis. [Laporan15](verification-pilot-quality-2026-10-07.md) memuat bukti/batas.

## DEC-044 — Logo mengikuti sidebar dan Personalisasi terpusat, 2026-10-07

Pengguna menyetujui implementasi [rencana16](16-header-branding-personalization-plan.md). Logo lengkap berada di sidebar/drawer ketika terbuka; saat tertutup, header memuat tombol menu di kiri logo (ikon UT bulat khusus HP<760px, logo lengkap pada tablet/desktop). Cabang Palembang dirapikan konsisten pada sidebar/login. Identitas header HP tetap lengkap: avatar/nama/departemen/jabatan; teks membungkus dan header dapat lebih tinggi dari64px. Notifikasi dan akun berkelompok gap12px. Tema dan bahasa hanya di Personalisasi /settings, termasuk mengikuti perangkat; kontrol pada login/header/dialog akun dihapus. Dialog Akun menghubungkan Personalisasi dan Profil. Ini menggantikan kontrol cepat serta pembatasan tinggi/nama header terkait DEC-042, bukan mengembalikan header dua baris kontrol. Endpoint preferensi/cookie/account dan aturan bisnis tetap.

## DEC-045 — Layout adaptif seluruh portal, 2026-10-07

Pengguna meminta rencana responsif untuk berbagai ukuran perangkat, memilih ringkasan+detail pada HP, kemudian meminta implementasi [rencana17](17-adaptive-layout-plan.md). Geometry mengikuti ruang konten, kartu<760contentpx/tabel>=760; headerHP<760/drawer<1024/sidebar>=1024 dan identitas/logo/Personalisasi DEC-044 tetap. Metadata sekunder dapat dibuka, informasi yang diperlukan untuk keputusan operasional tetap terlihat. Header diukur aktual/nonsticky tinggi<=500, safearea/dynamicviewport/fallback dan dialog/bottomnav saat mengetik. Ini memperluas RESP-001–004; tidak mengubah aturan bisnis/hak/endpoint/schema.

A-026: asumsi teknis ringkasan deskripsi editorial240karakter; primary default pada field metadata. Visual viewport dipakai saat input aktif dan skala1, geometry tidak diperbarui saat pinchzoom. Dukungan diuji mulai320CSSpx; pemeriksaan perangkat fisik/manual dan Firefox/WebKit tetap terpisah, tidak dianggap selesai lewat emulasi.

## DEC-046 — Penggantian kredensial fixture lokal, 2026-10-07

Pengguna secara eksplisit meminta penggantian password demo pada preview yang sedang dibuka di port8000. Perubahan berlaku pada23akun `.demo` Windows di database lokal `ut_portal`, tanpa seed/reset identitas/hak/data. Password hanya tersimpan pada konfigurasi/katalog lokal ignored, tidak dicantumkan dalam Markdown/Git. Sesi lama dicabut sesuai lifecycle. Permintaan ini mengatasi larangan perubahan password yang tidak diminta pada panduan kontinuitas sebelumnya; bukan izin mengulang penggantian pada sesi mendatang. Validasi password akun riil tetap, runtime QA/container tidak ikut diubah.

## DEC-047 — Jenis perangkat pada tiket IT, 2026-10-08

Feedback IT Officer dari pengguna mengganti pilihan “Perangkat terkait” berbasis master aset pada formulir tiket IT dengan Jenis Perangkat: PC, Notebook, Printer, PDT, UPS, Monitor, Smartphone, atau Lainnya (teks bebas maksimal100karakter). Jenis wajib untuk tiket IT baru; teks bebas wajib hanya pada Lainnya. Backend menolak asset_id pada pengajuan tiket IT baru. Dua kolom nullable additive mempertahankan tiket lama tanpa mengubah histori/aset; detail lama tetap menampilkan nomor aset bila tercatat. Draft tiket menyimpan pilihan/teks baru. IT-001 diperbarui sesuai keputusan terbaru pengguna; alur penanganan/verifikasi IT-002 tidak berubah.

## DEC-048 — Feedback iPhone: modal, HTTP LAN dan hasil/PIC tiket, 2026-10-08

Pengguna menyetujui [rencana18](18-phone-feedback-plan.md). Foto hasil pekerjaan opsional khusus tiket IT; keterangan wajib5–5.000karakter. Ini memperjelas IT-002 dan menggantikan kewajiban foto hasil IT, bukan kewajiban bukti temuan GA/K3 atau kendaraan. Hasil tetap open sampai verifikasi pelapor. Penetapan PIC sama tanpa perubahan/riwayat/notifikasi; penggantian PIC dibedakan dari penetapan awal dan menyimpan snapshot sebelumnya/baru. Modal Notifikasi/Akun/Alihkan tim mengikuti viewport dan dipindahkan ke body, mempertahankan DEC-044/045 serta Personalisasi hanyaSettings. UUID frontend mendukung HTTP tidak aman melalui getRandomValues; kunci kendaraan stabil saat render/resume. Guard hanya melewatkan POST formulir yang telah dipersiapkan; kegagalan kirim harus terlihat dan tombol dapat dipakai ulang. Endpoint/schema/akun/password/data aplikasi tidak direset.

A-027: diagnosis layar blank kendaraan didasarkan pada pemanggilan randomUUID saat render dan perbedaan secure context localhost/HTTP IP; browser iPhone asli tidak direkam dalam sesi implementasi. Pengujian otomatis HTTP tidak aman dilakukan melalui hostname QA yang dipetakan Chromium ke loopback. Peninjauan otomatis menolak listener QA tambahan pada Wi-Fi karena potensi paparan cookie/kredensial/data QA; pengujian memakai alternatif loopback tanpa membuka port baru. Ini bukan klaim uji iPhone/WebKit atau izin hosting/deployment eksternal.


### Penyempurnaan DEC-048 — tinggi intrinsik modal Safari, 2026-10-08

Feedback gambar pengguna menunjukkan isi Alihkan tim masih terpotong meski lebar sudah benar. Modal body menggunakan basis auto (flex0 1 auto), bukan basis0% dari flex1, dengan shrink/scroll saat ruang terbatas. Pemicu klik dicatat untuk pengembalian fokus Safari. Tidak mengubah keputusan produk/API/aturan bisnis. A-028: baseline WebKit portable terbaru tidak mereproduksi collapse versi perangkat; perubahan basis merupakan mitigasi yang diuji lintas engine, bukan klaim verifikasi iPhone fisik. Hasil baru ada pada [koreksi verifikasi](verification-phone-feedback-2026-10-08.md#koreksi-tinggi-isi-modal-safari--2026-10-08-setelah-feedback-gambar).

## DEC-049 — Prepilot ADM, feedback bersama dan role sistem, 2026-10-12

Pengguna menyetujui [rencana19](19-adm-prepilot-plan.md): audit menyeluruh/panduan8ADM, data fiktif persisten terpisah, feedback dibaca/dikomentari semua login. Superadmin mengelola master+feedback; Developer feedback; keduanya tanpa bypass approval/PIC/verifikasi/broadcast. Hanya Superadmin mengelola akun role sistem, akses terakhir dilindungi. Status7sesuai referensi hanya pengelola; eksporMD/CSV. Foto5x10MB/JPEG/PNG/WebP; histori/audit/idempotensi/revision/arsip. Bug audit diperbaiki/diuji ulang; ide/bisnis Backlog. Folder .runtime/prepilot-adm/DBut_portal_prepilot_adm lokal, setelah verifikasi8000/8002 beralih, demo lama tetap. Bukan pengesahan data/SOP/produksi/hosting atau hasil UAT manusia.

### Penyempurnaan DEC-045/DEC-049 — klik HP selama perubahan fokus, 2026-10-14
Temuan PP-BUG-005 direproduksi pada WebKit390px: pointerdown pada tombol kirim di scroll701, blur mengembalikan bottomnavfixed, scroll menjadi616 dan pointerup mengenai figure. Geometry viewport kini ditunda selama pointer tindakan aktif, diterapkan setelah click/cancel atau fallback200ms setelah pointerup. Tidak mengubah keputusan posisi bottomnav saat mengetik, breakpoint, safearea, pinchzoom atau aturan bisnis. Bukti sebelum/sesudah dan regresi lintas engine dicatat pada laporan prepilot; hasil engine tetap terpisah dari iPhone fisik.

## DEC-050 — Hentikan fokus performa, 2026-10-14

Pengguna meminta "udah jangan fokus performa, udah mau limit ini". Benchmark dan optimasi tambahan dihentikan. Hasil yang sudah diukur dipertahankan; target yang belum terpenuhi tetap tercatat sebagai Backlog PP-PERF-001, tidak dinyatakan lulus. Lanjut performa hanya bila pengguna meminta kembali. Perapian dokumentasi/handoff hasil prepilot yang sudah tersedia tetap diselesaikan.

A-029: OPcache bawaan PHP portable diaktifkan pada proses HTTP dengan timestamp validation aktif/revalidate_freq0 setelah QA; bukan instalasi, penggantian stack, cache data bisnis, atau pengurangan kekuatan password. Worker/scheduler/DB tidak diubah saat aktivasi HTTP.

## DEC-051 — Password sederhana peserta prepilot lokal, 2026-10-14

Pengguna secara eksplisit meminta password bersama yang sederhana untuk mencoba prepilot. Perubahan hanya pada 24 akun peserta database lokal ut_portal_prepilot_adm: 23 akun `.demo` dan `it_pic.prepilot`. Nilai tersimpan hanya pada konfigurasi/katalog ignored. Sesi peserta lama dicabut; audit mencatat perubahan tanpa password/hash. Superadmin/Developer tetap memakai kredensial khusus dan wajib mengganti password awal. Demo lama, QA, hak akses dan data operasional tidak direset. Validasi perubahan password aplikasi tetap minimal12 karakter; ini pengecualian fixture lokal, bukan perubahan policy akun riil. Permintaan terbaru mengatasi larangan reset tanpa permintaan dalam kontinuitas, tetapi tidak mengizinkan pengulangan pada sesi berikutnya.

Backup terenkripsi dibuat sebelum perubahan. Verifikasi24hash dan nol sesi lama lulus; hash akun sistem serta jumlah record operasional/feedback tetap. Login ADH, beranda terautentikasi dan logout lulus pada localhost8000 dan Wi-Fi8002. Pemeriksaan HTTP dijalankan dari laptop ini, bukan klaim koneksi perangkat lain/UAT.

## DEC-052 — Feedback lebih ringkas dan responsif, 2026-10-14

Pengguna meminta perbaikan wrap/padding Feedback & Bug, menghapus pencarian dari antarmuka, dan warna yang berbeda untuk setiap status. Filter jenis/pelapor/halaman serta pagination dipertahankan. Formulir peserta berisi Jenis, Judul, dropdown Halaman/modul yang disediakan portal, Uraian, Hasil yang diharapkan dan screenshot opsional. Kode skenario, langkah reproduksi dan hasil aktual tidak lagi menjadi isian peserta. Harapan wajib untuk Bug; opsional untuk Ide/Lainnya dan tetap disimpan bila diisi. Ini menggantikan bagian formulir FB-002/DEC-049/rencana19 yang mewajibkan langkah/aktual.

Dropdown memakai katalog modul server termasuk Lainnya; validasi menolak modul baru di luar katalog. Modul lama tetap boleh dipertahankan saat mengedit laporan yang sudah ada. Kolom legacy/history/ekspor dan laporan audit tidak dihapus; metadata lama yang tersedia dapat dibaca melalui Informasi lainnya. API pencarian lama tetap kompatibel meskipun kontrolnya dihapus. Warna status berfungsi pada tab dan badge daftar/kartu/detail untuk kedua tema, dengan label teks serta penanda pilihan aktif. Geometry feedback terpusat adaptive.css, breakpoint kartu berdasarkan760contentpx tetap. Hak akses/idempotensi/revision/privasi bukti tidak berubah.

## DEC-053 — Notifikasi, register bersama dan pos, 2026-10-15

Pengguna menyetujui implementasi rencana notifikasi/kendaraan/register/pos. [Rencana20](20-notifications-letters-gate-plan.md) merupakan sumber keputusan terbaru, menggantikan izin otomatis holder dan prototipe surat pada bagian terkait keputusan lama. Kendaraan official/holder di luar layanan portal; histori tidak dihapus dan tidak dikonversi menjadi bersama. Secretary memperoleh capability manage_letters secara eksplisit, ADH/head membaca. Nomor manual dengan register PostgreSQL, koreksi/void berhistori; sinkronisasi belum ditetapkan.

Email baru hanya untuk akun IT Officer uji, Gmail sender/Outlook recipient yang disetujui; konfigurasi rahasia ignored, App Password wajib tersedia sebelum aktivasi. Per kanal ada antrean/accepted/failed/unknown; hasil SMTP tidak pasti tidak diulang otomatis. Native laptop opt-in per akun/browser pada konteks aman, portal tetap terbuka; HTTP LAN mendapat notifikasi web. Cursor tidak terbatas sepuluh, klaim lintas tab atomik.

Pos namespace gate memakai perangkat terdaftar dan shift PIN personal enam digit, bukan login portal. Maksimal12jam/inaktivitas15menit, pencabutan diaudit. QR/kode90detik sekali pakai memerlukan pemeriksaan server dan konfirmasi plat/pengemudi yang sama dengan peminjam. Approval boleh berulang keluar-masuk pada hari WIB yang sama; masuk hanya mengubah posisi fisik, bukan tanggung jawab. Posisi awal unknown; transfer borrower saat outside ditolak. Pembatalan/pencabutan izin mempertahankan approval asli. Operasional menunggu HTTPS tepercaya, posisi awal dan SOP; HTTP hanya simulasi. Perilaku fisik di luar pencatatan tidak dijamin tanpa palang/sensor.

A-030: QR menggunakan pustaka qrcode dan pemindai @zxing/browser dengan input kode manual. Ini dependency antarmuka dalam stack sekarang, bukan penggantian stack. Semua klaim verifikasi dicatat setelah tes; pengiriman Outlook/perangkat fisik/OS merupakan bukti terpisah.


### Hasil penerapan DEC-053 — 2026-10-16

Implementasi teknis/prepilot terverifikasi sebagaimana [laporan](verification-notifications-letters-gate-2026-10-16.md). Migrasi dan klasifikasi hanya prepilot/QA; peninjauan otomatis menolak perluasan ke demo lama dan tindakan itu tidak dijalankan. Demo tetap tersimpan dengan guard kompatibilitas runtime. Peninjauan juga menolak login otomatis HTTP LAN karena kredensial tanpa enkripsi; smoke autentikasi memakai localhost, LAN hanya endpoint publik. Email nyata menunggu App Password, tidak memakai password Gmail biasa. Konflik koreksi surat mempertahankan isian dengan pemuatan versi baru eksplisit. Tidak mengklaim TLS/posisi/petugas/OS/Outlook/UAT fisik selesai.


## DEC-054 — Password bersama seluruh fixture prepilot, 2026-10-16

Pengguna secara eksplisit meminta seluruh akun .demo dan .prepilot memakai password sederhana yang sama dan tidak dipaksa menggantinya. Lingkup adalah26akun fixture database prepilot aktif, termasuk Superadmin/Developer, menggantikan pengecualian akun sistem pada DEC-051 serta kewajiban ganti password awal fixture pada DEC-049. Nilai hanya disimpan di konfigurasi/katalog ignored, tidak pada MD/Git. must_change_password=false khusus akun fixture yang ditargetkan, sesi lama dan remember token dicabut, audit tanpa secret. Hak akses dan perlindungan Superadmin terakhir tidak berubah. Validasi minimal12 dan kewajiban password awal untuk akun riil/baru tetap; bukan perubahan policy produksi. Demo database lama dan QA tidak diubah.

Backup terenkripsi sebelum perubahan: .runtime/prepilot-adm/backups/ut_portal_prepilot_adm-1792107699994. Hash26akun diverifikasi, digest identitas/hak dan16tabel bisnis tetap, sesi lama nol sebelum smoke. Login/logout localhost ADH/IT Officer/Superadmin/Developer lulus tanpa redirect ganti password. Laporan lokal ignored password-unification-verification.json dan password-login-verification.json. Tidak mengulang seed/reset/password pada sesi berikutnya kecuali pengguna meminta lagi.


## DEC-055 — Ukuran teks per akun, 2026-10-19

Pengguna menyetujui [rencana21](21-font-size-plan.md): Personalisasi menyediakan Small90%, Medium ukuran sekarang/default, Large120%. Dalam klarifikasi pengguna memilih mengikuti akun dan Large20% lebih besar. Kontrol hanya Personalisasi dengan preview dan radio keyboard; seluruh tipografi portal mengikuti token rem, tanpa zoom/transform. Small mempertahankan ukuran dasar<=12 dan membatasi lainnya minimum12; input minimum16 dan kontrol utama44. Logo/gambar/ikon/QR/template email/ekspor tidak diubah skalanya.

font_size disimpan additive pada users/cookie, autentikasi membaca akun; login dan gate membaca browser cookie atau Medium. Gate tidak mengambil preferensi font dari akun portal yang kebetulan login pada browser tersebut. PATCH /preferences tetap kompatibel klien lama dengan field opsional yang tidak menghapus pilihan; respons memuat nilai lengkap. Simpan berurutan, rollback gagal dan isolasi respons/pergantian akun. Verifikasi dan backup wajib sebelum migrasi prepilot; tidak reset/seed/password/data atau memperluas demo lama.


### Verifikasi/aktivasi DEC-055 — 2026-10-19

Implementasi dan prepilot terverifikasi sebagaimana [laporan](verification-font-size-2026-10-19.md).150backend/1720assertions,11frontend/TS/build/Pint, Chromium8+final3, WebKit7skenario berlaku+1Safari melalui rerun dan1Chrome-onlyskip;2910layout tiapengine. Backuprestore31tablecounts/15hash sebelum migrasi;17legacydigests tetap. Font aktifMediumdefault, akun/password tidak reset. Preview8000/Wi-Fi136:8002 final. NativeChromezoom200 diuji, text enlargementWebKit dicatat terpisah; physical/UAT belum.

## DEC-056 — Penyempurnaan UX seluruh portal, 2026-10-21

Pengguna menyetujui [rencana22](22-portal-ux-enhancement-plan.md): korporat bersih, beranda berorientasi pekerjaan, menu kelompok, form sesuai panjang. UX-013..018 memperluas RESP-001..004 dan keputusan DEC-044/045/048/052/053/055 tanpa mengubah policy bisnis. Medium memakai hierarki semantik baru, faktor90/100/120 tetap. Konfirmasi aplikasi memakai dialog bersama; reload/tutup tab tetap native. Konteks kembali internal per tab/akun; peran tidak menambah kewenangan. Tanpa migrasi/reset/password/benchmark atau integrasi baru. Verifikasi implementasi dicatat setelah pengujian.


### Verifikasi dan aktivasi DEC-056 — 2026-10-21

UX-013–018 terimplementasi sesuai rencana22. Backend152/1771, concurrency10/50, subset view/preferensi12/195, frontend11/TS/Pint/build+graph lulus. Chromium43 unik dan WebKit41 berlaku lulus melalui run/rerun, dua Chromium-only skip WebKit; final13/13 dan6/6. Matriks2910+540 per engine lulus. Preview8000/Wi-Fi192.168.100.50:8002 current; auth localhost/public LAN terpisah lulus. Tanpa migrasi/reset/seed/password/benchmark; physical/UAT/Firefox/Outlook/OS nyata belum. [Verifikasi](verification-portal-ux-2026-10-21.md) Perbaikan recovery memakai retry manual terikat manifest/import map dan shared module graph agar bootstrap/context tidak ganda; ini correctness, bukan optimasi performa. DEC-044/045/048/052/053/055 tetap berlaku.

## DEC-057 — Register nomor surat keluar, 2026-10-22

Pengguna menyetujui [rencana23](23-outgoing-letter-register-plan.md). Form portal mandiri, semua login membuat/membaca milik sendiri, Secretary seluruh data+koreksi/batal, ADH seluruh data baca. Head lain dan Superadmin tidak mempunyai bypass khusus surat; capability manage_letters legacy bukan penentu akses modul ini. Nama pemohon tidak menentukan owner.
Nomor JENIS/URUT/1300-A/TAHUN, global lintas jenis/departemen, tahun dari tanggal surat, penghitung tahunan0 menghasilkan pertama1. Jenis LUT/MEMO/SK/SP/SD; departemen ADM/PARTS/SERVICE/OTHERS. Nomor/jenis/tahun terbit tetap; salah dibatalkan lalu baru, nomor batal tidak dipakai ulang. Legacy/histori dipertahankan, tanpa Google Form/integrasi/impor.
[Verifikasi](verification-outgoing-letter-register-2026-10-22.md): backend157/1965+subset7/258, concurrency11/55, frontend11/TS/Pint/buildgraph, Chromium6+finalmatrix1 dan WebKit6,336layout/engine, smoke localhost3role dan publikLAN lulus. Backuprestore31counts/15files sebelum migrasi000012,10fingerprint tabel tetap.8000/Wi-Fi50:8002 aktif; fisik/UAT belum. Menggantikan bagian surat DEC-053; aturan modul lain tetap.

## DEC-058 — Jarak portal, tabel adaptif dan daftar surat ADH, 2026-10-22

Pengguna menyetujui [rencana24](24-spacing-dashboard-plan.md). Perapian inset16/24px, pemisah panel24px/label8px/history16px dan kelompok tombol gap12px berlaku melalui geometry bersama. Tabel surat tidak lagi1580px/kolom tetap; kategori kolom membatasi pembungkus isi tanpa menyembunyikan data. Dashboard ADH mendapat5surat terbaru termasuk batal, minimum props baca; head lain tidak menerima daftar lintas akun. Secretary prepilot secretary.demo diubah terarah menjadi Amanda Regita Fatris, tanpa perubahan password/hak/ID/snapshot atau demo lama. DEC-057 dan aturan transaksi tetap. Hasil/batas pada laporan verifikasi setelah pemeriksaan.

### Verifikasi DEC-058 — 2026-10-23

Implementasi/aktivasi lulus dengan [hasil dan batas](verification-spacing-dashboard-2026-10-22.md). Backend47/609,frontend11/TS/Pint/buildgraph,Chromium2+3+1rerun/WebKit6. Backuprestore31counts/15hash sebelum rename,13tabeldata dan akunlain tetap. UAT/perangkat fisik belum; tidak migrasi/reset/password/benchmark.

## DEC-059 — Halaman depan dan empat layanan tanpa akun, 2026-11-20

Pengguna memilih kartu geser, verifikasi melalui kode ke Gmail atau email kantor, nama dan NRP sebagai isian universal, serta Wi-Fi kantor untuk prepilot. Pegawai dapat mengajukan tanpa akun. Pencocokan kartu pegawai dan NRP kendaraan dilakukan di pos saat keluar. Kepemilikan pengajuan publik berasal dari email yang telah diverifikasi dan identitas yang disimpan pada transaksi. Email dan NRP tidak memberikan akses akun internal.

PUB-001 mencakup halaman depan dan pencarian. PUB-002 mencakup verifikasi, daftar milik pemohon, draft, lampiran, dan penanganan lintas peran. PUB-003 mencakup kendaraan bersama dan pos bagi pemohon tanpa akun serta tindak lanjut email. Empat layanan memakai antrean yang sudah tersedia. Feedback publik hanya terlihat bagi pemohon dan pengelola. Layanan lain tetap mengikuti akses portal. [Alur dan operasional](25-public-services.md).

Penyempurnaan PUB-001 mengikuti komposisi referensi pengguna. Kartu tetap tampil selama animasi dan berpindah seperti pilihan karakter. Klik kartu kanan atau panah kanan menggeser kartu tengah ke kiri dan kartu kanan ke tengah. Sapuan dan keyboard tersedia. Reduce Motion menerapkan pergantian langsung. [Verifikasi](verification-public-services-2026-11-20.md).

Revisi visual PUB-001 memperbesar kartu aktif dan menghilangkan bayangan kartu belakang. Kontrol bawah berisi titik terpusat dan tautan cek pengajuan. Panah keyboard berlaku pada halaman depan di luar kolom isian. Form publik dan detail memakai tema yang sama. Login yang berhasil membuka intro bermerek UT selama sekitar 3,65 detik sebelum menampilkan halaman yang dituju. [Perilaku](25-public-services.md).

Arahan terbaru PUB-001/PUB-002. Desktop memakai delapan posisi dengan kartu solid, dan HP memakai kisi heksagonal yang dapat digeser. Halaman publik mengikuti tinggi layar dengan area gulir di panel formulir yang panjang. Intro sekitar 3,65 detik berlaku pada muat atau muat ulang publik dan pemilihan Sign In. Login berhasil langsung menuju halaman semula. Emblem UT, wordmark United Tractors dan member of ASTRA disusun vertikal. Gunakan jargon pengguna, efek acak cincin konsentris atau ripple, serta bar tanpa persentase yang menunggu halaman masuk siap. Tombol simulasi mengisi NRP fiktif berawalan nol dan email `@example.test`. Syarat HTTPS serta pengirim sah untuk email nyata tetap berlaku. [Perilaku](25-public-services.md).

## DEC-060 — Adopsi standar UI/UX Beril, 2026-11-23

Pengguna memilih standar proyek yang portabel, audit yang mendahului perubahan antarmuka, dan snapshot lokal sebagai titik pemulihan karena repo belum mempunyai commit. `AGENTS.md` menunjuk standar Beril di panduan produk. Persetujuan tahap ini mencakup audit dan dokumentasi. Pengguna memilih temuan yang akan diterapkan pada tahap berikutnya. Untuk tiap kelompok perubahan yang disetujui, siapkan snapshot berkas sasaran dan salinan build sebelum peralihan preview. Keputusan modul dan ID kebutuhan yang sudah berlaku tetap menjadi acuan. [Standar](01-product-and-ux.md#standar-uiux-beril) · [Audit](verification-beril-ui-ux-2026-11-23.md).

## DEC-061 — Palet Family Gathering dan pemilih layanan publik, 2026-11-23

Pengguna memilih palet navy Family Gathering untuk seluruh alur publik, simbol sederhana pada HP, dan ilustrasi yang disediakan pengguna pada desktop. PUB-001 memakai gugus tujuh ikon bulat dengan empat layanan yang langsung tersedia. Geser mengubah pilihan pusat dan ketuk membuka layanan. Carousel desktop mempertahankan delapan posisi, tombol panah keyboard, titik indikator, dan tautan pelacakan. Muka kartu dipilih dari sudutnya agar judul tetap terbaca di WebKit. Palet yang sama berlaku pada intro, login, identitas, formulir, bukti, dan pelacakan. PUB-002 dan PUB-003 memakai sesi dan pemeriksaan server dari DEC-059. [Panduan](25-public-services.md) · [Verifikasi](verification-public-redesign-2026-11-23.md).


## DEC-062 - Pengajuan Surat Tugas V4, 2026-11-25
ST-001 mengikuti spesifikasi V4. Grant OTP untuk ST terikat master dan cakupan layanan. Hierarki tersimpan per pengajuan. Cashier memantau cabang dan mengonfirmasi pemrosesan eksternal sebelum kas keluar. Satu jadwal pengingat aktif mewarisi usia asli dan menggunakan frekuensi tercepat dari usia serta kedekatan keberangkatan. Gerbang sampai 72 jam menggunakan kalender kerja, lalu 07.00–21.00 WIB. PDF berukuran A6 mengikuti MediaBox scan sumber. [Panduan](26-pengajuan-surat-tugas.md)

Pembaruan 26 November 2026. Pengguna memilih satu portal prepilot pada port 8000 untuk pengajuan publik, persetujuan, dan Cashier. Master simulasi ditautkan ke ID pengguna `.demo` yang sudah ada. Rute mekanik memakai Supervisor Service yang tersedia di prepilot, lalu SDH dan ADH. Cashier masuk dengan akun portal yang sama seperti modul lain. Kode pemohon menggunakan simulasi `@example.test` pada uji lokal. Data dan persyaratan aktivasi resmi mengikuti Q-019. [Panduan uji](st-local-runbook.md).


## DEC-063 - Nama petugas Surat Tugas di prepilot, 2026-12-08
Atas permintaan eksplisit pengguna untuk demo kepada Cashier, nama tampil tiga akun prepilot diganti: `supervisor.demo` Eko Purnomo menjadi Waston, `sdh.demo` Aditya Wibowo menjadi Abdul Muid, dan `cashier.demo` Siska Amelia menjadi Ocha. ADH tetap Ega. Perubahan berlaku pada `users.name` dan `st_people.name`; ID login, password, hak, rute, dan transaksi lain tetap. Cadangan baris sebelum perubahan tersimpan di `.runtime/prepilot-adm/backup-before-rename-20261208.sql` dan katalog ignored diperbarui. Mengikuti preseden DEC-058, `FixtureCatalog` dan fixture lab ST tidak diubah, sehingga `portal:refresh-fixtures --apply` akan mengembalikan nama awal. Jangan mengulang rename tanpa permintaan baru.

Koreksi 8 Desember 2026. Pengguna mengoreksi nama SDH: `sdh.demo` menjadi Edy, menggantikan Abdul Muid. Belum ada snapshot `st_steps` yang memuat nama Abdul Muid, sehingga hanya `users.name`, `st_people.name`, dan katalog ignored yang diubah.

## DEC-064 - Sesi pemohon terpisah dari logout petugas dan batas kode simulasi, 2026-12-08
Atas laporan pengguna saat demo dua tab (pemohon Wahyu di satu tab, SPV/SDH/ADH bergantian di tab lain), sesi pemohon tidak lagi berakhir karena logout petugas: `AuthController::logout` tetap meng-invalidate sesi, lalu mengembalikan `public_grant`, `st_grant`, `public_challenge`, dan `public_return`. Pemohon mengakhiri sesinya sendiri lewat **Akhiri sesi**; sebaliknya **Akhiri sesi** pemohon sejak awal tidak mengeluarkan petugas. Satu verifikasi email membuka kedua pelacak: verifikasi umum juga memberi `st_grant` lacak (profile=false) bila email cocok dengan `st_people` aktif, dan verifikasi Surat Tugas juga memberi `public_grant`. Pengajuan Surat Tugas baru tetap mewajibkan verifikasi nama, NRP, dan email. Beranda `/` hanya mengalihkan petugas ke `/home` bila tidak ada sesi pemohon aktif dan pengunjung tidak datang dari halaman `/public/*`.

Atas permintaan eksplisit pengguna untuk pengujian dan prepilot, batas kode (`public-email` 3/10 menit, jeda Surat Tugas 60 detik, throttle rute `public-code` 12/10 menit dan `public-verify` 30/10 menit) tidak berlaku untuk email fiktif `@example.test` selama `APP_ENV` local/testing dan `PORTAL_PUBLIC_SIMULATION=true`. Email nyata dan staging/production tetap memakai batas yang sama. Pengalihan server yang sebelumnya senyap kini membawa flash `notice` yang ditampilkan sebagai modal satu kali (`FlashNotice`), saat ini untuk sesi pemohon berakhir dan sesi lacak yang dipakai untuk mengajukan.

## DEC-065 - Tema dasbor Venus dan Dashdark, 2026-12-08
Atas permintaan pengguna, tampilan setelah login dan formulir publik tanpa login mengadopsi gaya dua file Figma Community: "Venus Dashboard Builder 2021" untuk tema terang dan "Free Dark Admin Dashboards" (Dashdark X) untuk tema gelap. Kuning UT tetap aksen merek pada tombol utama, menu aktif, dan kartu sorotan; ungu/indigo referensi hanya dipakai sebagai warna data grafik. Font tetap Segoe UI karena font web referensi memerlukan dependensi baru. Lapisan visual berada di `resources/css/theme.css` (warna, permukaan, radius kartu 18px, kontrol 10px, bayangan); geometri tetap di `adaptive.css` dan ukuran teks di `typography.css`. Palet publik DEC-061 diselaraskan dengan nilai Dashdark. Beranda mendapat baris KPI dari data yang sudah ada (menunggu Anda, belum dibaca, pengajuan kendaraan, laporan terbuka) menggantikan baris tombol progres; dashboard ADM memakai cincin kondisi kendaraan dari jumlah unit nyata. Keputusan ini menggantikan nilai warna dan radius DEC-060 pada [standar](01-product-and-ux.md#standar-uiux-beril); aturan aksesibilitas, kontras, dan bukti tetap berlaku.

## DEC-066 - Intro singkat, skeleton, dan hierarki data, 2026-12-08
Atas permintaan pengguna untuk mengaudit seluruh portal ([Rencana27](27-ux-audit-plan.md)), intro merek menjadi momen singkat: logo, cincin kuning yang tergambar sekali, wordmark, dan jargon tampil sekitar 0,9 detik lalu memudar 0,32 detik. Intro paling banyak sekali per 12 jam per browser pada halaman publik dan login, dapat dilewati dengan klik, sentuhan, atau tombol apa pun, tidak diputar saat memilih **Sign In**, dan tidak tampil dengan *reduced motion*. Bar progres dan efek acak dihapus. Ketentuan intro 3,65 detik pada [standar](01-product-and-ux.md#standar-uiux-beril) dan [layanan publik](25-public-services.md) diganti. Layar boot server sudah berbentuk halaman yang dimuat: komposisi merek statis untuk halaman publik, kerangka sidebar dan skeleton konten untuk halaman setelah login. Navigasi di dalam aplikasi langsung memindahkan menu aktif dan menampilkan skeleton sesuai bentuk halaman (kartu, daftar, detail, formulir) bila halaman belum datang dalam 300 ms; halaman lama tetap ter-mount dan reload parsial tidak memicu skeleton. Hierarki data mengikuti urutan pertanyaan pengguna: yang menunggu sekarang, yang sedang berjalan, lalu rujukan. Beranda menampilkan pintasan sebagai chip dan layanan sebagai daftar ringkas; dashboard ADM memakai daftar ringkas untuk pengajuan kendaraan dan laporan berjalan. Eyebrow memakai huruf kalimat, antrean petugas `/st/tasks` bernama **Antrean Surat Tugas**, dan login desktop memakai satu kanvas dengan tautan kembali ke layanan. Fase 2 dan 3 Rencana27 menunggu keputusan pengguna.

Lanjutan 9 Desember 2026. Atas arahan pengguna agar jarak konsisten dan masuk akal serta tidak terlalu banyak garis pemisah, skala jarak 4/8/12/16/24/32 px dipakai di atas token DEC-058. Garis hanya dipertahankan untuk baris yang dibaca lintas kolom (tabel, checklist, baris admin) atau tepi tempat isi bergulir di bawah area tetap (kepala/kaki modal, navigasi bawah). Daftar dashboard, riwayat (kini jarak 24 px), notifikasi, bagian formulir, identitas akun, sidebar, dan footer dipisahkan dengan ruang; notifikasi belum dibaca memakai latar lembut dan titik, bukan bingkai dan garis samping. Celah kontrol header kembali 12 px sesuai DEC-058. Skeleton navigasi tidak lagi menggulir ke atas: tinggi konten ditahan dan skeleton digambar pada posisi baca, sehingga Back tetap memulihkan posisi daftar. Carousel desktop tetap delapan posisi, tetapi layanan dipetakan dari jarak ke pilihan sehingga lima posisi yang terlihat selalu menampilkan lima layanan berbeda dalam urutan tetap. Sebelumnya, dengan lima layanan, Feedback dan Temuan tampil ganda sementara Pinjam Kendaraan dan Surat Tugas tersembunyi. Intro kini hanya diputar pada halaman depan layanan (`/`): membuka `/login` atau tautan langsung ke formulir dan pelacakan publik menampilkan halaman tujuan tanpa intro, karena intro yang menutup formulir membuat isian pertama hilang. Sidebar didesain ulang atas permintaan pengguna: permukaan sendiri tanpa garis tepi, navigasi kerja di atas dan utilitas (Feedback & Bug, Notifikasi, Akun, Keluar) di bawah, item 44 px dengan jarak 4 px, judul grup 12 px, serta menu aktif berupa latar lembut dan ikon aksen tanpa garis samping. Teks merek berulang dihapus: footer "United Tractors · Cabang Palembang / Portal Operasional Internal" di setiap halaman, eyebrow "UT Palembang" di Beranda, dan eyebrow login; identitas cabang cukup sekali di bawah logo.

## DEC-067 - Identitas UT dan portal berbasis tugas (Rencana UI/UX P1), 2026-12-10
Atas permintaan pengguna ("make a plan to enhance the flow and the ui/ux", lalu "can you execute the plan?"), rencana P1 dijalankan di cabang `ux-plan` dengan titik pulih `pre-ux-plan` (lihat [status](status.md#rollback)).

**P1.1 Tema identitas UT** (menggantikan tampilan template Venus/Dashdark DEC-065; warna DEC-060/065 pada [standar](01-product-and-ux.md#standar-uiux-beril) diganti). Terang: kanvas abu hangat netral `#F4F4F2`, panel putih, teks hampir hitam `#1A1A19`, teks sekunder `#5B5A56`, garis `#E3E2DE`. Gelap: arang pekat `#141413`, panel `#1C1C1A`, teks `#F2F1ED`, teks sekunder `#B3B1AA`; tidak ada navy. Kuning UT `#F4C400` satu-satunya warna merek dan dipakai hemat: tombol utama, penanda menu aktif, satu KPI sorotan; tanpa gradien atau glow. Warna data dari kuning UT + abu netral (`--data-1..3`), merah hanya untuk peringatan (`--data-alert`); tidak ada indigo `#4318FF`. Bayangan minimal (gelap tanpa bayangan kartu), radius kartu 8 px dan kontrol 6 px. Palet publik/login/intro (`public-palette.css`) memakai nilai arang yang sama sehingga navy dari DEC-061/065 tidak tersisa; tata letak landing DEC-061 tidak berubah. Kontras AA terverifikasi: teks 15,8/16,3:1, sekunder 6,3/8,6:1 di kanvas, batas isian 3,7/4,1:1, status baik/buruk/peringatan 5,7–9,5:1.

**P1.5 Navigasi dan P1.2 Beranda.** Sidebar: Beranda, Layanan, grup **Pekerjaan saya** (antrean), **Pengajuan saya**, Informasi, Pengelolaan; Feedback & Bug, Akun, dan Keluar di bawah. Setiap tujuan tampil sekali per peran (tes `tests/frontend/navigation.test.mjs`); Master kendaraan hanya di Pengelolaan. Jumlah antrean di sidebar tidak ditambahkan karena belum tersedia di shared props (tanpa kueri tambahan). Notifikasi belum dibaca hanya di lonceng header (desktop) dan navigasi bawah (HP); tautan Notifikasi di sidebar dan KPI Beranda dihapus. Beranda: **Perlu tindakan** berisi rekaman nyata paling lama dahulu (maks. 8; sumber dibatasi 5 per jenis: persetujuan kendaraan, verifikasi hasil, tugas PIC, temuan/tiket tim menunggu PIC, alokasi aset) dengan tautan antrean bila masih ada sisa; **Pengajuan saya yang berjalan** (kendaraan dan laporan dengan tahap dan pihak yang ditunggu); draft bila ada; lalu strip ringkas pelatihan, informasi, dan ruang departemen. Pintasan pekerjaan, kisi layanan, dan baris KPI dihapus; satu tombol **Ajukan layanan** ke `/services`. Menggantikan urutan Beranda DEC-065/066.

**P1.3 Daftar dan P1.4 detail.** Daftar memakai satu kontrol segmen cakupan + filter jenis, **Panduan singkat** terbuka pada kunjungan pertama lalu menjadi toggle kecil (diingat per halaman di browser), seluruh baris/kartu membuka rekaman (tombol "Buka detail"/"Lihat detail" per baris dihapus; aksi lain tetap), urutan kolom apa → siapa yang memegang → status + waktu tunggu → tanggal. Waktu tunggu rekaman terbuka lebih dari 3 hari disorot sebagai **isyarat visual, bukan SLA** (`WAIT_CUE_DAYS`). Antrean (laporan tim/cabang, persetujuan kendaraan) default paling lama dahulu; daftar milik sendiri tetap terbaru dahulu. Status English "Close" tampil "Closed" (istilah Indonesia tetap "Close"). Detail kendaraan, laporan, Surat Tugas, dan feedback memakai satu blok ringkasan: status, tahap, **Menunggu: siapa**, umur, dan satu tindakan utama yang melompat ke panel keputusan; badge status ganda di judul dihapus; keputusan kendaraan kini di atas kolom kanan bersama foto kondisi. Di HP (<760 px) tindakan utama disematkan di atas navigasi bawah (safe area) dan kembali statis saat mengetik.


## DEC-068 - Rencana UI/UX P2: keputusan, formulir, perjalanan publik, notifikasi, bahasa, 2026-12-10

Atas "start priority 2" (rencana UI/UX yang disetujui pengguna), P2 dijalankan bertahap di cabang `ux-plan`, satu commit dan tag per langkah. Kerja performa (DEC-050) tetap di luar cakupan.

**P2.1 Dashboard kepala.** Bagian pertama "Perlu keputusan": daftar pendek (maksimal 6) pengajuan kendaraan yang menunggu izin dan hasil pekerjaan yang menunggu verifikasi seluruh cabang, terlama dulu, dengan siapa yang ditunggu dan umur; tautan `#next` langsung ke panel keputusan (aksi utama ringkasan). Lalu "Kesehatan cabang" (KPI yang sudah ada). Broadcast menjadi tombol sekunder. Tren hanya dari data nyata: jumlah temuan baru 7 hari terakhir dibanding 7 hari sebelumnya; tidak ada angka karangan. Panel pratinjau pengajuan kendaraan dihapus karena isinya kini ada di "Perlu keputusan".

**P2.2 Formulir.** Pemeriksaan kendaraan (P2H/Quick Checklist) menampilkan kemajuan item ("19 dari 19 item terisi") dengan bilah, dan setelah semua item terisi tanpa foto muncul tombol utama "Lanjut: ambil foto kondisi" yang membuka kamera (input `capture`). Validasi inline: setiap isian menampilkan kesalahannya sendiri saat ditinggalkan (blur), tanpa memindahkan fokus; ringkasan kesalahan di atas tetap muncul saat Lanjut/Kirim. Draf otomatis tidak berubah. Setelah kirim (kendaraan, temuan, tiket IT), halaman detail menampilkan konfirmasi di blok ringkasan: terkirim, berikutnya menunggu siapa, notifikasi saat ada perubahan, dan tautan pantau ke daftar milik pengguna (flash `submitted`). Formulir temuan/tiket IT memakai validasi per isian yang sama. Detail surat keluar memakai aksi utama di blok ringkasan ("Koreksi surat"); "Batalkan surat" tetap tombol sekunder di judul. Formulir ST sudah punya langkah tinjau dan ringkasan kesalahan; formulir surat memakai validasi bawaan browser dan konfirmasi nomor, sehingga validasi blur tidak ditambahkan di keduanya.

**P2.3 Perjalanan publik (mengubah DEC-061).** Halaman depan publik kini punya judul satu baris "Layanan UT Palembang" dan kalimat tujuan, serta daftar polos kelima layanan sebagai alternatif carousel/honeycomb. DEC-061 menetapkan halaman depan selalu satu layar tanpa gulir; ketentuan itu kini hanya berlaku pada lebar 760px ke atas. Di HP halaman boleh digulir agar daftar polos terjangkau, dan honeycomb diberi tinggi tetap. Ubin pengisi honeycomb di HP tidak lagi mengulang ikon mobil/chat; ikonnya hanya tampil saat ubin itu berada di tengah. Pelacakan pengajuan publik menampilkan garis kemajuan Terkirim / Ditinjau / Selesai dari status nyata. Gambar tidak dikonversi ke WebP.

**P2.4 Notifikasi.** Baris notifikasi lebih rapat (ikon 32px), judul tebal dan titik untuk yang belum dibaca, isi dua baris. Pengelompokan menjadi Hari ini / Sebelumnya. Membuka notifikasi untuk pengajuan kendaraan, laporan/tiket, Surat Tugas atau feedback menuju `#next` pada detailnya, dan blok ringkasan langsung menggulir ke panel keputusannya. Daftar "Perlu keputusan" di dasbor memakai tautan yang sama.

**P2.5 Bahasa.** Seluruh teks halaman Surat Tugas (daftar, detail, formulir, pendaftaran, label status dan format tanggal/uang) melalui `t()` dengan terjemahan Inggris. Satu istilah per objek: "pengajuan" untuk permintaan ST, "Riwayat persetujuan" untuk jejak keputusan. Judul memakai huruf kapital hanya di awal kalimat (mis. "Riwayat pengajuan saya", "Cetak formulir ST"). Keadaan kosong di 14 halaman kini menyebut langkah berikutnya. Selektor tes lama diperbarui: tombol tiket IT "Kirim tiket IT", dropdown "Halaman / modul" memakai `selectOption`, isian "Kode skenario" yang sudah dihapus tidak lagi diisi.

## DEC-069 - Rencana UI/UX P3: CSS, aksesibilitas, kecepatan, 2026-12-10

Pengguna menyetujui P3 termasuk pekerjaan kecepatan. Keputusan ini mencabut pembekuan performa DEC-050 untuk lingkup P3.3 saja (pengukuran, perbaikan server yang jelas, gambar landing, pemecahan chunk JS, prefetch Inertia); DEC-050 tetap berlaku untuk pekerjaan lain. Database prepilot dan konfigurasi produksi tidak diubah.

**P3.1 Konsolidasi CSS.** `app.css`, `typography.css`, `adaptive.css`, `public-palette.css`, `entry-intro.css` dan `theme.css` digabung menjadi `resources/css/tokens.css` (semua aturan `:root` token, urutannya dipertahankan dan diperiksa skrip) dan `resources/css/app.css` (gaya komponen dalam urutan kaskade lama). CSS halaman publik (`Public/landing.css`, `public.css`, `scene.css`) tetap terpisah per rute. 145 selektor mati (kelas yang tidak dipakai di sumber mana pun) dihapus; semua `!important` dihapus kecuali satu blok reduced motion yang memang harus mengalahkan transisi komponen dan gaya inline, dan presedensi yang tadinya bergantung pada `!important` dipulihkan dengan spesifisitas. Skala tipe tunggal 12/14/16/20/24/32 (`--text-*`): judul halaman 32px desktop/24px HP, judul bagian 20px, isi 16px, kontrol 14px, metadata 12px. Angka KPI, tabel dan daftar detail memakai `tabular-nums`. Durasi transisi 150–200 ms. Penggabungan saja menghasilkan tangkapan identik piksel kecuali tinggi halaman kendaraan (aturan `!important` armada, sudah dipulihkan); perbedaan yang tersisa berasal dari skala tipe yang disengaja.

**P3.2 Aksesibilitas.** axe-core tidak terpasang, jadi `scripts/ux-a11y.mjs` memeriksa keluarga aturan serius/kritis yang sama di 13 halaman × 1440/390 × terang/gelap: nama tombol/tautan/isian/gambar, kontras teks, target sentuh 44 px di HP, cincin fokus dan urutan Tab. Sebelum: 42 temuan (kontras 10, target 28, fokus 4); sesudah: 4 tersisa yang sudah diperiksa manual dan bukan cacat. Perbaikan: angka lencana notifikasi tema gelap memakai teks gelap di atas merah (2,79 → di atas 4,5:1); fokus baris daftar memakai cincin 3 px `--focus` (kuning 2 px di atas putih di bawah 3:1); target 44 px di HP untuk tombol kecil, tab segmen, tautan departemen, tombol grup navigasi, bantuan konteks, kembali di login/publik, logo publik dan judul kampanye. Tidak ada tombol ikon tanpa nama. Urutan Tab di panel keputusan: kembali → aksi ringkasan "Periksa dan putuskan" → Izinkan/Tolak → bukti → navigasi bawah; tautan lewati ke konten sudah ada. Reduced motion tetap satu blok global. Yang tersisa: kotak cari landing (cincin ada di pembungkus via `:focus-within`) dan judul baris daftar 27 px (seluruh baris ≥44 px dapat diklik).

**P3.3 Kecepatan.** Diukur dengan `scripts/ux-speed.mjs` di QA 8090 (server PHP bawaan, satu utas, APP_DEBUG aktif; angka bukan angka produksi), median 5 putaran, skenario docs/27. Perubahan: (1) ilustrasi layanan landing dikodekan ke WebP (PNG 343–411 KB → WebP 37–59 KB) dan disajikan lewat `<picture>` dengan PNG sebagai cadangan; AVIF tidak dibuat karena encoder Chrome tidak mendukung AVIF dan memasang encoder baru berarti mengunduh dependensi. (2) Chunk bersama 530 KB dipecah: `vendor` (React/Inertia, 347 KB), `messages` (terjemahan, 86 KB), `portal-shared` (lib, 43 KB), `portal-ui` (komponen, 55 KB); halaman tetap per rute dan pemeriksaan graf build tetap lulus. Bagian yang jarang berubah kini tetap di cache saat kode aplikasi berubah. (3) Tautan navigasi samping melakukan prefetch Inertia saat hover/tekan dan navigasi bawah HP saat tekan; setiap kunjungan non-GET yang selesai dan setiap `postJson` mengosongkan cache prefetch sehingga tidak ada halaman basi. (4) `/health` tidak lagi melewati grup middleware web (sesi, cookie, props Inertia); hanya satu kueri `select 1`. (5) Beranda memakai ulang daftar tim yang sudah diambil dan pengecekan tabel `st_people` diingat setelah positif. OPcache sudah aktif di runtime lokal. `Model::preventLazyLoading()` di `QueryCountTest` tidak menemukan N+1 pada Beranda, dasbor, daftar dan detail; anggaran 35 kueri per halaman dijaga tes. Database prepilot dan konfigurasi produksi tidak diubah.

## DEC-070 - Tumpukan teknologi redesign ground-zero, 2026-12-11
Atas permintaan pengguna (Cryo meminta keputusan yang menjadi haknya diambil menurut rekomendasi rencana, lalu rencana dijalankan), [rencana ground-zero](specs/00-ground-zero-plan.md) dijalankan di cabang `ux-plan`. Titik pulih awal adalah tag `gz-base` (`39580c1`, sama dengan `ux-p3-speed`); setiap langkah punya tag sendiri (`gz-step0`, `gz-tokens`, `gz-shell`, `gz-home`, `gz-st`, `gz-cashier`, `gz-public`, `gz-pos`, `gz-kelola`). Tidak ada push dan tidak ada merge ke `master` tanpa izin Cryo.

**Tetap:** Laravel 13, PHP 8.4, Inertia 3, React 19, TypeScript, Vite 8, PostgreSQL, scheduler dan job yang ada, `Workflow`, `GateService`, `CaseService`, PDF Surat Tugas lewat `scripts/st-pdf.py` (ReportLab), PHPUnit 12, Playwright, dan polling 15 detik saat tab terlihat. Aturan bisnis, kebijakan server, rantai persetujuan dan validasi tidak berubah oleh langkah UI; perubahan aturan yang disebut spesifikasi (nomor tampilan pendek, kunci idempotensi keputusan, sisa percobaan kode email, tiga alasan gerbang, bukti gerbang 30 menit, email Cashier terkelompok) masing-masing punya commit, migrasi dengan `down()` yang berfungsi, tes dan entri DEC sendiri.

**Diadopsi:** Tailwind 4 dengan token di `@theme` (sudah terpasang); `design/tokens/tokens.json` dari artifact design system dibangun menjadi `resources/css/tokens.css` dan `resources/js/lib/tokens.ts` oleh `design/tokens/build.mjs`; skrip kontras dan lint token; font Plus Jakarta Sans swa-host dari dua berkas woff2 design system; 14 komponen portal dan tiga layout; `@axe-core/playwright` untuk tes aksesibilitas.

**Penyimpangan dari rencana 12.2, dicatat jujur:** (1) `style-dictionary` tidak dipasang. Berkas token memakai bentuk daftar `{name,value,usage}` milik design system, bukan format style-dictionary, sehingga parser sendiri tetap diperlukan dan satu dependensi tidak menghemat apa pun; skrip tanpa dependensi dengan pemeriksaan "berkas hasil sama dengan commit" memberi jaminan yang sama. (2) Paket `@fontsource-variable/plus-jakarta-sans` tidak dipasang karena dua berkas woff2 design system adalah berkas Fontsource yang sama; lisensi OFL ikut disalin. (3) shadcn/radix tidak dipasang. Dialog dan sheet memakai infrastruktur yang sudah ada (`ActionDialogs`, `dialog-activation`, panduan DEC-048 dan DEC-056) agar perbaikan Safari tidak diulang; komponen baru dibuat di atasnya. (4) `@tanstack/react-table`, `recharts`, `date-fns`, `sonner` dan `lucide-react` 1.x tidak ditambahkan pada langkah gz: tabel Cashier dan daftar kerja mendapat filter, urutan dan halaman dari server; format WIB dan rupiah cukup dengan `Intl`; ikon yang dipakai sudah ada di `lucide-react` 0.468 (diperiksa skrip). Dasbor menunggu setelah pra-pilot (rencana 15.4). Bila langkah berikutnya benar-benar membutuhkan salah satunya, dependensi ditambahkan di langkah itu dan bagian ini diperbarui.

Tes dan lingkungan: PHPUnit memakai `ut_portal_test`, tes browser memakai runtime QA terisolasi di `127.0.0.1:8090`; tidak ada yang menyentuh `ut_portal_prepilot_adm`, runtime 8000/8002, atau kata sandi. Python lingkungan ini diberi ReportLab agar tes PDF Surat Tugas bisa berjalan (utang tes langkah 0).

## DEC-071 - Pembekuan performa DEC-050 dicabut untuk langkah gz, 2026-12-11
Pembekuan DEC-050 dicabut hanya untuk langkah redesign gz. Anggaran per rute (rencana 14.1) dipakai sebagai syarat selesai: LCP di bawah 2,5 dtk, INP di bawah 200 ms, CLS di bawah 0,1 pada Android kelas menengah lewat 4G, dan JavaScript tiap rute tidak lebih dari ukuran build `gz-shell` ditambah 10 persen. Pengukuran memakai skrip yang sudah ada (`scripts/ux-speed.mjs`, jejak Playwright) di QA 8090; angka bukan angka produksi. Hasil pengukuran ditulis di [status](status.md); DEC-050 tetap berlaku untuk pekerjaan lain, dan database prepilot serta konfigurasi produksi tidak disentuh.

## DEC-072 - Keputusan redesign ground-zero (Checkpoint A dan rencana 17.2), 2026-12-11
Cryo menyetujui rekomendasi rencana untuk setiap keputusan di bagian 17.2 dan mengesahkan pilihan Checkpoint A (10 Desember 2026). Yang dicatat di sini mengikat langkah gz, dan bila bertentangan dengan catatan lama, entri ini yang menang:

| Keputusan | Pilihan |
| :- | :- |
| Cabang dasar | `ux-plan` pada `39580c1`, tag `gz-base`; `gz-step0` ditandai setelah langkah 0 selesai |
| Palet | Abu hangat dan kuning, tanpa navy atau biru kerja. Kuning UT `#FFD500` (diambil dari logo resmi; menggantikan `#F4C400` DEC-067) berarti "bertindak di sini" saja: satu tombol utama, penanda Giliran kamu, menu aktif dan lencana hitungan |
| Suara | "kamu" di antarmuka dan email; tidak ada "Anda", "Yth. Bapak/Ibu", atau "Pak"/"Bu" sebelum nama. Kata server tidak diubah selain sapaan |
| Bukti gerbang | 30 menit, sekali pakai. Kode saat ini memberi 90 detik (`GateService` baris 121); perubahannya adalah commit sendiri di `gz-pos` dengan migrasi, tes (29:59 sah, 30:00 tidak) dan DEC, dan menggantikan angka 90 detik DEC-053 |
| Email Cashier terkelompok | Ya, di `gz-cashier`; setiap pengajuan tetap punya catatan kirimnya sendiri |
| Kolom jumlah di kas keluar | Tidak ditambahkan sampai SOP kas keluar memintanya |
| Opsi bahasa Inggris | Dipertahankan; Indonesia sumber dan bawaan; string Inggris berubah di commit yang sama |
| PIN petugas di Pos | Dipertahankan, dengan opsi menampilkan angka saat mengetik; dicatat sebagai celah WCAG 3.3.8 yang diketahui |
| Pelacak persetujuan Surat Tugas | Permintaan Cashier (11 Desember 2026): kemajuan persetujuan tampil seperti pelacak paket belanja daring, yaitu titik-titik tersambung satu garis yang menunjukkan tahap yang sudah lewat, tahap yang sedang menunggu, dan yang belum. Dibangun di `gz-st` sebagai komponen `ApprovalRoute`; status tahap tetap dari server |
| Aturan kerja | Satu tag per langkah, tes dijalankan setelah tiap langkah, tidak ada push atau merge ke `master` tanpa izin Cryo; kabar kemajuan sekitar 70, 80 dan 90 persen |

Yang di luar kendali kode (permintaan ke pemilik data di rencana 15.3, mis. Q-001, Q-019, Q-006, Q-007) dicatat di [daftar permintaan](pilot/ground-zero-requests.md); nama pemilik dan tenggat ditetapkan Cryo.

## DEC-073 - Bingkai ruang kerja baru menggantikan aturan UI lama (gz-shell), 2026-12-11
[Spesifikasi 01](specs/spec-01-tokens-and-app-shell.md) mengganti bingkai ruang kerja. Entri ini menyebut aturan lama yang digantikan, supaya AGENTS.md, decisions.md dan kode tidak saling bertentangan. Yang tidak disebut di sini tetap berlaku.

| Aturan lama | Digantikan oleh |
| :- | :- |
| DEC-044: logo lengkap di sidebar terbuka dan pindah ke header saat sidebar tertutup; header HP dengan ikon bulat dan identitas lengkap; sidebar dapat disembunyikan | Rel `bingkai` selebar 88 px dengan ikon UT mulai 1024 px; di bawahnya header 64 px berisi ikon, nama portal dan tombol akun, ditambah bilah bawah. Identitas lengkap (nama, departemen, jabatan) ada di menu akun. Tidak ada sidebar yang dapat disembunyikan. **Tetap:** tema dan bahasa hanya di Pengaturan, tanpa kontrol cepat di header |
| DEC-045 dan [rencana17](17-adaptive-layout-plan.md): geometri sidebar 252 px dengan tinggi header diukur | Geometri bingkai dan token ukuran (`lebar-rel`, `tinggi-bilah`, `lebar-panel-aksi`). **Tetap:** area aman, `dvh`, perilaku bilah bawah saat input teks (`data-text-entry`), tampilan HP berupa ringkasan dengan metadata, dan container `portal` untuk isi halaman lama |
| DEC-056 dan DEC-067: katalog navigasi bersama dengan grup per akun/browser, lonceng notifikasi dengan pratinjau modal, "Pekerjaan saya/Pengajuan saya" di sidebar | Paling banyak lima tujuan per orang, dipilih server dari kapabilitas dan penugasan (`App\Support\PortalNav`, tabel rencana bagian 4), sisanya di lembar Lainnya atau menu akun. Dua hitungan saja: Beranda (pekerjaan yang menunggu kamu) dan Kotak masuk (belum dibaca), dimuat ulang tiap 15 detik. Notifikasi dibaca di halaman Kotak masuk; toast kedatangan dan notifikasi laptop tetap. **Tetap:** dialog konfirmasi dan guard navigasi terpusat, konteks kembali per tab, skeleton navigasi DEC-066 |
| DEC-058: jarak bersama 16/24 px, panel 24 px | Token `space-1` sampai `space-12`, memuai bersama ukuran teks. Halaman lama tetap memakai jarak lamanya sampai pindah |
| DEC-065 dan DEC-067: palet Venus/Dashdark, kuning `#F4C400` hemat | Token design system (`resources/css/tokens.css`, dihasilkan dari `design/tokens/tokens.json`), kuning `#FFD500` hanya berarti "bertindak di sini" (DEC-072). Warna lama tinggal di `legacy-tokens.css` untuk halaman yang belum pindah |
| DEC-069: dua berkas CSS global | Ditambah `portal.css` (komponen dan bingkai, hanya token). `legacy-tokens.css` dan CSS halaman lama dihapus setelah halaman terakhir pindah |
| Judul dokumen "{halaman} · UT Palembang" | "{Judul halaman}, Portal UT Palembang" |

Jalur halaman berganti ke bahasa Indonesia dan jalur lama menjawab 301 selama satu rilis ([peta di `routes/legacy.php`](../routes/legacy.php)): `/home` ke `/beranda`, `/services` ke `/layanan`, `/notification-center` ke `/kotak-masuk`, `/settings` ke `/pengaturan`, `/adm/dashboard` ke `/dasbor`, `/letters` ke `/surat`, `/assets` ke `/aset`, `/stocktakes` ke `/aset/stock-opname`, `/admin/users`, `/admin/vehicles`, `/admin/gate`, `/admin/data-readiness` dan `/admin/email-deliveries` ke `/kelola/...`, `/login` ke `/masuk`. Endpoint POST, PATCH dan PUT memakai jalur lama sebagai alias (301 mengubah POST menjadi GET dan formulir yang terbuka tidak boleh kehilangan kirimannya). Halaman baru: `/pekerjaan` (sementara mengarah ke antrean pertama yang berlaku sampai model baca gz-home) dan `/bantuan`. Pengenal modul di formulir Feedback tetap memakai jalur lama karena tersimpan di database.

## DEC-074 - Model baca Pekerjaan, nomor referensi pendek dan Beranda baru (gz-home), 2026-12-11
[Spesifikasi 02](specs/spec-02-workspace-home.md) menambah model baca di atas tabel modul tanpa mengubah tabel bisnis, kebijakan atau riwayat migrasi yang ada.

- **Nomor referensi pendek** (satu-satunya penambahan backend di langkah ini): format `TK-2612-0318`, yaitu jenis, tahun dan bulan WIB, nomor urut yang mulai dari 1 tiap bulan per jenis. Awalan: TK tiket IT, TM temuan, KD pinjam kendaraan, ST surat tugas, NS nomor surat, AS klaim aset, FB feedback. Diterbitkan sekali saat rekaman dibuat, di dalam transaksi pembuatnya, dengan kunci baris yang sama seperti nomor surat (`work_ref_counters`, `work_refs`, `App\Services\WorkReference`); rekaman lama diberi nomor menurut urutan pembuatannya oleh migrasi. Referensi ST lama (`ST-YYYYMM-ULID`) tidak berubah dan tetap dipakai surel dan PDF.
- **Tampilan `work_items_v`**: `UNION ALL` atas enam tabel modul (tiket dan temuan, pinjam kendaraan, klaim aset, feedback, nomor surat, surat tugas) dengan delapan status, kode tahap, pemegang, jam dan hari berangkat. Hanya membaca; migrasi punya `down()` yang bekerja. Keadaan modul yang dipetakan: lihat bagian 4 rencana; yang belum ada di data (misalnya "Di luar sejak 08.12 WIB" untuk kendaraan) menunggu langkah Pos. Draf tidak masuk tampilan; Beranda menampilkannya di bawah Sedang berjalan.
- **Giliran kamu** dihitung server. Kolom pemegang hanya memilih kandidat; `WorkItems::policyAllows` mengulang satu kali aturan tiap modul (pagar yang sama dengan layanan atau pengontrolnya) dan kebijakan menang: baris yang ditolak kebijakan tidak pernah masuk Perlu tindakan. `tests/Feature/WorkItemsTest` menjalankan 26 keadaan modul untuk 10 orang dan menuntut keduanya sama. Hitungan navigasi adalah satu kueri atas tampilan yang sama.
- **Feedback** hanya menjadi giliran pelapor pada "Siap diuji"; pengelola sistem melihat antreannya di blok peran, bukan di Perlu tindakan (tafsiran: rencana tidak menyebut pemegang feedback).
- **Beranda** (`/beranda`): Perlu tindakan (paling banyak 20, urut: lewat target, berangkat terdekat, paling lama), Sedang berjalan (5), Lanjutkan draf, dan satu blok peran. Daftar menyegarkan diri tiap 15 detik lewat `GET /beranda/data` (JSON biasa, supaya satu jajak gagal tidak menjadi toast kunjungan gagal); tiga kegagalan berturut-turut menampilkan "Koneksi terputus". Strip Pelatihan dan Informasi serta statistik lama dihapus dari Beranda; keduanya tetap ada lewat Lainnya.
- **Kotak masuk** (`/kotak-masuk?tab=tindakan|info`): Perlu tindakan memuat pemberitahuan yang pekerjaannya masih giliran kamu dan keluar saat pekerjaan selesai, bukan saat dibaca; sisanya Info. Dikelompokkan Hari ini, Kemarin, Minggu ini, Sebelumnya (WIB). "Tandai semua dibaca" hanya di Info.
- **Alamat kanonik** `/pekerjaan/{nomor}` menjawab dengan pengalihan ke halaman modul sampai templat Detail mencapai modul itu (surat tugas di gz-st).
- Anggaran kueri halaman utama tetap 35: staf Surat Tugas dan tim dibaca sekali per permintaan.

## DEC-075 - Sudut konsentris untuk elemen bulat yang bersarang, 2026-12-11
Atas aturan desain dari Cryo (radius konsentris). Elemen bersudut bulat di dalam wadah bersudut bulat yang berpadding memakai **radius dalam = radius luar - tebal garis - padding**, karena sudut yang berpusat sama membuat jarak di sudut sama dengan jarak di sisi. Dua batas: (1) tidak pernah di bawah **setengah radius luar**; (2) makin besar jarak (garis + padding), radius itu kembali dengan halus (smoothstep) ke **radius elemen sendiri** dan penuh pada jarak **dua kali radius luar**. Tanpa pengurangan ini dua sudut punya pusat berbeda, dan garis 1 px saja sudah menggesernya, jadi garis selalu dihitung.

- Satu pembantu CSS, `.ut-konsentris` di `resources/css/portal.css`, memakai `calc()` dengan `tan(atan2())` untuk pembagian panjang, dari tiga variabel yang diisi wadah: `--konsentris-luar`, `--konsentris-garis`, `--konsentris-isi`; radius sendiri anak `--radius-sendiri` (bawaan `radius-kontrol`). Karena hanya variabel, hasilnya ikut berubah saat token radius, garis atau padding berubah.
- `design/tokens/concentric.mjs` adalah acuan murni; `tests/frontend/concentric.test.mjs` menjaga angka aturannya (12 dikurangi 4 = 8; dengan garis 1 px 7; lantai 6; penuh kembali pada padding 24) dan `tests/browser/design-system.spec.ts` membandingkan CSS dengan acuan itu di empat padding dan pada tombol ActionBar.
- Diterapkan di komponen baru: tombol di ActionBar (bentuk panel dan bentuk bawah). Halaman lama memakai CSS lama dan mengikuti saat pindah; komponen baru yang menyarangkan elemen bulat wajib memakai pembantu ini. Aturan yang sama ditambahkan ke skill `ui-ux-pro-max` (panduan 142) supaya pekerjaan antarmuka berikutnya memakainya.

## DEC-076 - Kunci idempotensi pada keputusan persetujuan Surat Tugas (gz-st), 2026-12-11
Rencana 8.1 meminta kunci pada permintaan keputusan. Kolom `st_steps.decision_key` (uuid, nullable, unik; migrasi `2026_12_11_000017` dengan `down()` yang bekerja) menyimpan kunci keputusan. Halaman mengirim satu kunci per maksud; bila jawaban tidak pernah sampai dan keputusan dikirim lagi dengan kunci yang sama pada tahap yang sudah diputuskan dengan keputusan yang sama, server menjawab seolah baru dicatat (satu peristiwa saja) alih-alih 409 "Tahap ini sudah diputuskan". Kunci lain pada tahap yang sudah diputuskan tetap 409; tanpa kunci perilaku lama tetap. Siapa yang boleh memutuskan dan akibat keputusan tidak berubah. Tes: `StWorkflowTest::test_a_decision_sent_twice_with_the_same_key_counts_once_and_another_key_still_conflicts`.

Setujui dan Tolak kini membuka lembar (`ReasonDialog`): kalimat akibat lebih dulu, lalu catatan opsional (Setujui, sampai 500 karakter) atau alasan tertulis 30 sampai 500 karakter (Tolak, tombol bahaya). Rute persetujuan digambar sebagai pelacak paket (titik tersambung satu garis) dari Pengajuan diterima sampai Administrasi selesai.

## DEC-077 - Sisa percobaan pada kode verifikasi email (gz-cashier), 2026-12-11
Rencana 15.1 langkah 3 dan spesifikasi 03 meminta sisa percobaan pada jawaban kode email yang dipakai bersama layanan publik. Kode tetap punya lima percobaan per kode (aturan lama, tidak berubah); jawaban "Kode tidak cocok." kini menambahkan "Sisa n kali percobaan." dan setelah percobaan kelima "Tidak ada percobaan tersisa, minta kode baru."; percobaan keenam tetap "Kode berakhir. Minta kode baru." Tidak ada kolom atau migrasi baru karena hitungannya sudah ada di sesi (`public_challenge.attempts`). Tes: `StWorkflowTest::test_a_wrong_email_code_says_how_many_tries_are_left_and_the_sixth_is_refused`.

## DEC-078 - Surel Cashier berkelompok (gz-cashier), 2026-12-11
Keputusan Cryo (rencana 17.2): ya. Pengingat Surat Tugas untuk satu Cashier yang jatuh tempo bersamaan keluar sebagai satu email yang mendaftar tiap pengajuan: nomor pendek, pemohon, tanggal berangkat dengan H-n atau "lewat target n hari", dan tindakan yang masih terbuka, dengan yang lewat target di urutan pertama, lalu keberangkatan terdekat. Pengelompokan terjadi saat pengiriman (`Notices::tick`, `batches` dan `send`): hanya pengiriman bertahap `execution` ke alamat yang sama dalam satu putaran yang digabung; sisanya tetap satu email per pengiriman dengan kata-kata semula. Setiap pengajuan tetap punya baris `st_deliveries`, baris `st_mail_attempts` dan item Kotak masuk sendiri, sehingga jejak audit tidak berubah dan tidak ada migrasi. Keputusan tiap baris (usang, email belum aktif, di luar jam kerja, jeda) tetap dinilai satu per satu lewat `hold`; baris yang tertahan tidak ikut terkirim. Satu email yang ditolak sementara mencatat satu percobaan untuk tiap baris di dalamnya, dan tiap baris mengulang menurut aturan batas percobaan semula. Sebuah putaran memproses paling banyak 50 pengiriman jatuh tempo sekaligus, jadi lebih dari 50 baris untuk satu Cashier dapat terbagi menjadi dua email. Tes: `StWorkflowTest::test_requests_due_for_one_cashier_leave_as_one_email_and_each_keeps_its_own_records` dan `test_one_request_due_for_a_cashier_still_gets_its_own_email_with_the_ordinary_words`.

## DEC-079 - Bukti gerbang 30 menit dan empat alasan penolakan (gz-pos), 2026-12-11
Keputusan Cryo di Checkpoint A: bukti keluar kendaraan berlaku 30 menit dan tetap sekali pakai; ini menggantikan angka 90 detik di DEC-053 (`GateService::issue`, dulu `addSeconds(90)`). Nilainya pindah ke konfigurasi `portal.gate_proof_seconds` (bawaan 1800, env `GATE_PROOF_SECONDS`) sehingga cabang dapat menyetelnya tanpa mengubah kode. Penolakan kode kini menyebut alasannya, bukan satu kalimat gabungan: "Kode tidak dikenal.", "Kode sudah dipakai.", "Kode sudah diganti kode baru." dan "Kode lewat 30 menit." (angka diambil dari konfigurasi; terjemahan Inggris hanya untuk nilai bawaan). Untuk membedakan "diganti" dari "lewat waktu", migrasi `2026_12_11_000018_add_superseded_at_to_gate_tokens` menambah kolom `gate_tokens.superseded_at` (kosong untuk bukti lama; `down()` menghapusnya). `issue` hanya menandai bukti yang masih berlaku dan belum terpakai saat kode baru dibuat. Yang tidak berubah: sekali pakai, pencocokan plat dan identitas oleh petugas, kunci pengiriman `submission_key` pada Catat keluar dan Catat masuk (sudah ada dan sudah dites: pengulangan dengan kunci sama mengembalikan hasil pertama, sehingga item "idempotency key" rencana 13.3 sudah terpenuhi), gagal tertutup tanpa menyimpan izin di perangkat. Pengemudi melihat hitung mundur menit:detik, bukan detik. Tes: `LettersGateNotificationsTest::test_a_gate_proof_lasts_thirty_minutes_once_and_every_refusal_says_why` (29:59 sah, 30:00 tidak) dan `test_the_superseded_column_migration_can_be_rolled_back_and_applied_again`. Pemeriksaan di luar ruangan pada ponsel gerbang nyata (rencana 14.3) belum dilakukan.

## DEC-080 - Halaman depan interaktif sebagai varian, carousel tetap bawaan (gz-public), 2026-12-12
Jawaban Cryo atas dua pertanyaan spesifikasi 04: carousel tetap menjadi halaman depan bawaan, dan halaman depan boleh dibuat kreatif, ada yang bisa dimainkan dan ada animasinya; warna diserahkan kepada saya. Keputusan: `/` tetap menampilkan carousel dan honeycomb (DEC-061, DEC-068); `/?tampilan=main` membuka varian `Public/LandingPlay` dengan kelima layanan yang sama, tanpa perubahan aturan atau data. Varian itu punya tampilan sendiri (pasir hangat, arang dan kuning UT dari token yang sama, bukan navy) dan satu permainan kecil yang berguna: lima pilihan "Apa yang ada di pikiranmu?", lalu truk mengemudi ke layanan yang cocok dan ubinnya melompat, dengan tombol "Buka layanan" sebagai satu-satunya tombol utama. Ubin condong mengikuti penunjuk pada mouse. Gerak berhenti seluruhnya pada preferensi gerak dikurangi (satu-satunya `!important`). Tautan "Coba tampilan interaktif" ada di kaki carousel dan "Kembali ke tampilan biasa" di kaki varian. Rencana 6.3 layar 9 (daftar polos tanpa carousel) tidak diterapkan karena Cryo memilih mempertahankan carousel; pintu publik selebihnya (formulir bertahap, Periksa jawaban, `/terkirim`, `/lacak`) tetap belum dikerjakan.

## DEC-081 - Pintu publik: Periksa jawaban, Lacak pengajuan dan alamat publik (gz-public), 2026-12-12
Rencana 6.3 dan 8.3 meminta formulir bertahap dengan halaman periksa jawaban, konfirmasi bernomor dan pelacakan lewat email yang sama. Diputuskan sekecil yang memenuhi itu tanpa mengubah aturan: formulir Tiket IT, Temuan dan Feedback di pintu publik kini dua tahap (isi, lalu "Periksa jawaban" dengan "Ubah jawaban" dan satu tombol kirim); Pinjam Kendaraan sudah bertahap dan punya dialog konfirmasi, Surat Tugas sudah punya Periksa jawaban. Formulir pendek tidak dipecah satu topik per langkah. Konfirmasi tetap di halaman rincian pengajuan dengan "Pengajuan tercatat." dan nomor yang sama dengan email ("IT-12"), jadi tidak ada halaman `/terkirim` terpisah. Alamat rencana `/ajukan/{jenis}` dan `/lacak` mengarahkan ke halaman yang ada (302), tanpa peta 301 karena alamat lama tetap berlaku. Kepala halaman publik menyebut "Lacak pengajuan" dan kaki setiap halaman publik punya "Bantuan" (WCAG 3.2.6). Kalimat publik dan catatan draf memakai "kamu". Tidak berubah: siapa boleh mengirim apa, aturan kode email, rute Surat Tugas.

## DEC-082 - Kelola di bingkai baru, suara kamu di seluruh aplikasi dan gaya kode (gz-kelola), 2026-12-12
Halaman Kelola sudah memakai bingkai dan token baru sejak `gz-shell`, jadi `gz-kelola` adalah perapian, bukan perancangan ulang: label kecil di atas judul tidak lagi huruf besar berjarak, pemeriksaan kesiapan data yang lolos menjadi satu baris bercentang (bukan kotak kosong besar), ikon keadaan kosong menjadi kotak masuk (bukan gambar yang tampak rusak), tombol aktivasi pos berukuran wajar di samping kolomnya, daftar petugas yang kosong menyebut langkah berikutnya, dan daftar responsif punya `role="group"`. Kata "Anda" yang tersisa di antarmuka, pesan server dan email diganti "kamu" (keputusan suara di Checkpoint A), terjemahan Inggris tetap lengkap. Pint dijalankan untuk pertama kalinya sejak redesign dan 20 file dirapikan (hanya format dan impor, tanpa perubahan perilaku); tag sebelumnya dibuat tanpa pemeriksaan ini.

## DEC-083 - Alternatif desain di samping layar sekarang (setelah gz-kelola), 2026-12-15
Cryo menilai layar masuk, halaman depan tanpa masuk dan Surat Tugas hanya "dipoles" dari yang lama dan meminta alternatif yang benar-benar berbeda. Keputusan: alternatif hidup berdampingan, tidak menggantikan apa pun, dan diaktifkan dengan `?tampilan=`: `/masuk?tampilan=kartu` (kartu pegawai yang ditempelkan ke pembaca), `/?tampilan=loket` (loket layanan dengan tombol bernomor yang mencetak tiket panduan), `?tampilan=surat` pada Surat Tugas (surat itu sendiri adalah formulir; kemajuan berupa stempel dan tanda tangan; penyetuju membubuhkan persetujuan di surat) dan halaman daftar `/alternatif` (hanya lingkungan lokal). Semua memakai endpoint, validasi dan otorisasi yang sama (termasuk kunci keputusan DEC-076); tidak ada aturan bisnis atau data baru. Varian truk (DEC-080) tetap ada di `/?tampilan=main`. Pilihan desain menunggu Cryo; bila salah satu dipilih, ia menjadi bawaan dan yang lama dihapus dalam keputusan tersendiri.

## DEC-084 - Penyimpanan Bukti Transfer untuk AR Officer, 2026-12-15
Cryo meneruskan permintaan AR Officer: tempat menyimpan bukti transfer yang hanya diisi olehnya. Keputusan: modul baru `/bukti-transfer` (daftar, simpan, rincian, ubah) yang hanya bisa dibuka jabatan `AR_OFFICER`; head, Superadmin dan Developer tidak mendapat akses otomatis, termasuk ke lampirannya. Kolom wajib: nama sales, nama customer, tanggal transfer (terisi hari ini dalam WIB, bisa diubah, tidak boleh setelah hari ini), bank tujuan, rekening tujuan, tujuan pembayaran, dan 1 sampai 8 lampiran. Opsional: nama pengirim dana dan rincian posting. Pencarian lewat tombol Cari di semua kolom teks, filter sales, bank dan rentang tanggal. Tiga poin tambahan dari AR Officer ditafsirkan sebagai pengirim dana, bank tujuan dan rincian posting; tafsiran ini belum dikonfirmasi (Q-020). Larangan tanggal mendatang dan batas lampiran adalah asumsi teknis. Nominal, hapus data, ekspor dan akses baca jabatan lain tidak diminta dan tidak dibuat. [Rencana 28](28-transfer-proof-plan.md).
