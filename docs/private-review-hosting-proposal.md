# Usulan uji coba privat — 2026-10-07

Status: bahan diskusi, belum keputusan vendor, pembelian atau izin deployment. Pengguna ingin ADH, IT Officer, AR Officer dan rekan ADH mencoba portal minggu depan serta memberi feedback. Jumlah peserta, jaringan akses, anggaran dan tanggal belum ditetapkan.

Untuk akses mandiri beberapa hari, rekomendasi teknis adalah staging terpisah dengan data sintetis dan akun peserta per orang sesuai policy. Railway kandidat karena mendukung Laravel, PostgreSQL, worker dan scheduler. Container dan penyimpanan lampiran privat masih perlu disesuaikan dan diuji; Compose lokal tidak dianggap langsung siap deploy. Server internal yang disediakan IT juga merupakan opsi.

Vercel menyediakan PHP melalui community runtime; monolit Laravel/Inertia dengan proses latar dan file persisten membutuhkan adaptasi tambahan. Untuk demo bersama yang terjadwal, jaringan kantor atau tunnel terlindungi bisa dipertimbangkan; komputer penyedia harus tetap menyala dan tersambung.

Akses dibatasi pada peserta yang diundang, misalnya gateway allowlist email/OTP, lalu login portal sesuai role. Endpoint asal juga harus terlindungi agar gateway tidak dapat dilewati. Jangan menyalin konfigurasi development atau kredensial bersama lokal ke hosting. AppServiceProvider melarang PORTAL_DEMO_MODE di luar local/testing; rancangan data sintetis staging perlu ditentukan tanpa melemahkan guard atau menjalankan hosting sebagai local/debug.

Usulan evaluasi 5–7 hari: tugas singkat per role, catatan feedback halaman/perangkat/langkah/hasil harapan/hasil aktual/screenshot. Sebelum membagikan akses, verifikasi HTTPS, isolasi data, policy, lampiran privat, worker/scheduler, backup/restore dan alur peserta pada target staging. Evaluasi data sintetis tidak menutup gate operasional riil Q-001–009/Q-014 yang relevan. Pertanyaan berikutnya: akses peserta hanya kantor atau juga rumah/jaringan seluler?

Sumber diperiksa 2026-10-07: [arsitektur](04-architecture.md), [operasional](07-operations.md), [pertanyaan terbuka](open-questions.md), kode guard, dokumentasi resmi [Vercel runtimes](https://vercel.com/docs/functions/runtimes), [Railway Laravel](https://docs.railway.com/guides/laravel), [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/) dan [OTP](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/). Harga tidak diestimasi/disetujui. Tidak ada provisioning, perubahan aplikasi/akun/runtime atau tes hosting/peserta. Suite kode/build tidak diulang karena sesi konsultasi dan dokumentasi saja.

## Batas anggaran terbaru — 2026-10-07

Pengguna menegaskan peserta perlu dapat mencoba kapan saja, tetapi anggaran bulan ini hanya Codex; hosting berbayar menunggu bulan depan. Rekomendasi Railway di atas ditunda, bukan persetujuan berlangganan. Railway saat diperiksa menawarkan trial kredit USD5 maksimal30hari dan Free kredit USD1/bulan; durasi cukup untuk stack ini belum diukur dan tidak dijanjikan.

Opsi sementara adalah komputer yang tersedia dan boleh menyala terus dengan akses jarak jauh terbatas. Cloudflare Tunnel/Access dapat dipertimbangkan; Free Zero Trust sampai50pengguna, jalur published hostname memerlukan domain aktif pada Cloudflare. Ketersediaan komputer, domain/akses IT belum diketahui. Jika komputer tidur/mati atau koneksi putus, portal tidak tersedia. Jangan menjanjikan akses selalu tersedia tanpa host yang selalu aktif. Tidak melakukan pemasangan, pembukaan jaringan, perubahan akun, pembelian atau deployment.

Sumber harga: https://docs.railway.com/pricing/free-trial dan https://www.cloudflare.com/plans/zero-trust-services/ ; prasyarat: https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/ . Hanya verifikasi dokumentasi, belum tes layanan; kode/build tidak berubah.

## Pembatasan PC kantor — 2026-10-07

Pengguna menjelaskan PC kantor dikelola HO dan tidak boleh dipasangi aplikasi tambahan. Opsi menjalankan server/tunnel pada PC kantor gugur. Urutan yang layak tanpa belanja bulan ini: (1) minta IT/HO menyediakan infrastruktur yang sudah ada dan mereka kelola, jika tersedia; (2) untuk evaluasi singkat minggu depan, pertimbangkan trial Railway hanya bila penggunaan layanan dan kebijakan kantor mengizinkan, dengan risiko kredit habis sebelum periode review selesai; (3) laptop pribadi sebagai host sementara bila boleh menyala dan online terus, dengan akses terbatas serta data sintetis. Browser peserta tidak perlu instalasi. Tidak ada opsi gratis yang dijanjikan menyediakan 24/7 sebulan penuh tanpa host aktif atau batas kredit. Trial bukan keputusan deployment. Jangan gunakan data asli sebelum gate pilot terpenuhi.

## Keputusan ruang dan waktu uji coba — 2026-10-07

Pengguna memilih laptop pribadinya sebagai host **pada hari uji coba**, di kantor selama jam kerja, dengan peserta pada Wi-Fi kantor. Ini menggantikan kebutuhan akses mandiri dari luar kantor/24 jam pada usulan sebelumnya. Tidak perlu Railway, domain, tunnel, atau instalasi di PC kantor untuk skenario ini.

Kondisi teknis saat ini: `scripts/dev.ps1` menyalakan PHP HTTP hanya pada `127.0.0.1:8000`, sehingga peserta belum bisa mengaksesnya. Pada hari uji coba, web harus bind pada alamat IPv4 Wi-Fi laptop atau semua interface, sementara PostgreSQL tetap `127.0.0.1:55432`; jangan membuka port database. Windows Firewall mungkin perlu izin hanya untuk profil jaringan yang sesuai. Wi-Fi kantor mungkin menerapkan isolasi antarklien; lakukan tes dari HP lain pada SSID yang sama sebelum sesi. Jika isolasi aktif, perlu jalur jaringan yang diizinkan IT atau hotspot pribadi yang disetujui, bukan memaksa pembukaan jaringan kantor.

Runbook hari-H: pastikan laptop tersambung daya, matikan sleep selama sesi, nyalakan portal/worker/scheduler, periksa IP Wi-Fi dan URL peserta, tes login serta alur dari HP kedua, batasi peserta dan pakai data sintetis, catat feedback. Setelah selesai, hentikan listener LAN dan kembalikan laptop ke pengaturan biasa. Saat ini tidak ada listener LAN/firewall baru yang diaktifkan; langkah jaringan hanya dijalankan pada hari uji coba setelah pemeriksaan lokasi dan perangkat.

## Percobaan koneksi HP — 2026-10-08

Atas permintaan pengguna, portal lokal dan listener web Wi-Fi sementara dinyalakan sekarang. `scripts/office-review.ps1 -Start` mendeteksi IPv4 Wi-Fi laptop dan membuka web pada port8002, sementara preview loopback8000 tetap. `-Stop` menghentikan listener Wi-Fi saja. Browser peserta tidak perlu instalasi. Pada jaringan saat pemeriksaan, alamat laptop `192.168.100.50`, URL `http://192.168.100.50:8002/login`; ini alamat sementara yang berubah mengikuti Wi-Fi. Login HTML dan empat aset JS/CSS merespons HTTP200 melalui IP tersebut, tanpa URL loopback di HTML. PostgreSQL tetap hanya mendengarkan pada `127.0.0.1:55432`.

Profil Wi-Fi Windows saat ini Public. Upaya membuat aturan Windows Firewall yang dibatasi pada web8002/IP laptop/subnet Wi-Fi gagal `Access is denied` karena proses tidak memiliki hak administrator. Konektivitas dari HP pada jaringan yang sama dan isolasi antarklien belum diverifikasi; jangan mencatat uji HP lulus sebelum respons pengguna. Bila akses HP ditolak, perlu aturan inbound sementara dengan hak admin atau bantuan pemilik pengaturan jaringan. Port database tidak boleh dibuka. Setelah selesai, hentikan listener dan hapus aturan firewall sementara jika nantinya dibuat.

Pengguna lalu meminta port ditutup pada 2026-10-08. scripts/office-review.ps1 -Stop telah dijalankan: socket8002 tidak listening, port lokal8000 tetap listening dan health HTTP200. Aturan firewall tidak pernah berhasil dibuat. Percobaan HP belum menghasilkan bukti koneksi lintas perangkat.

Port Wi-Fi dibuka kembali atas permintaan pengguna pada 2026-10-08. Listener 192.168.100.50:8002 aktif dan health ok; DB tetap loopback. Koneksi dari HP masih harus diuji karena firewall rule tetap belum dibuat.


### Sesi port dibuka kembali — 2026-10-09

Atas permintaan pengguna, web Wi-Fi di192.168.100.50:8002 kembali aktif melalui office-review.ps1 -Start; health/login200 dari host. Preview8000aktif, DB55432 tetap127.0.0.1. Tidak ada perubahan firewall; akses HP fisik sesi ini belum dikonfirmasi. Menutup hanya listener Wi-Fi memakai office-review.ps1 -Stop.


### Sesi Wi-Fi dibuka kembali — 2026-10-12

Pengguna meminta akses Wi-Fi; listener192.168.100.50:8002 diaktifkan melalui office-review.ps1 -Start. Health/login200 darihost, preview8000aktif, DB55432loopback. Tidak ada perubahan firewall atau QA listener; akses HP sesi ini menunggu pengguna. Penutupan mengikuti office-review.ps1 -Stop.
