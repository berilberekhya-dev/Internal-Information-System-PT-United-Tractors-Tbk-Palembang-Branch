## Penyimpanan Bukti Transfer (cabang `bukti-transfer`) - 15 Desember 2026

Modul untuk AR Officer sesuai [rencana 28](28-transfer-proof-plan.md) dan DEC-084. Titik pulih `bt-base`, selesai di `bt-selesai`. Lokal saja, belum digabung ke `ux-plan`.

- Tes: PHPUnit 246/246, Concurrency 16/16, Pint, `npm run check`, `tokens:check`, Chromium 28/28 untuk berkas yang terdampak, axe tanpa temuan serius.
- Belum diuji: WebKit, HP fisik, regresi browser penuh.
- Menunggu: konfirmasi AR Officer atas tiga poin (Q-020).
- Sebelum dipakai dengan data nyata: `scripts/prepilot-backup.mjs` memakai daftar tabel tetap yang belum memuat `transfer_proofs`.

## Redesign ground-zero (cabang `ux-plan`) - mulai 11 Desember 2026

Atas permintaan pengguna, [rencana ground-zero](specs/00-ground-zero-plan.md) dijalankan langkah demi langkah di cabang `ux-plan` (DEC-070, DEC-071, DEC-072). Spesifikasi tiap langkah ada di `docs/specs/`; aturan untuk asisten AI ada di [CLAUDE.md](../CLAUDE.md). Tidak ada push, tidak ada merge ke `master`, dan tidak ada deploy.

### Rollback ground-zero

Setiap langkah punya tag sendiri dan setiap tag adalah portal yang berjalan. Titik pulih awal: `gz-base` (`39580c1`, sama dengan `ux-p3-speed`).

| Tag | Isi | Status |
| :- | :- | :- |
| `gz-base` | `ux-plan` apa adanya sebelum redesign | Ditandai |
| `gz-step0` | Spesifikasi dan keputusan masuk repositori, utang tes dilunasi | Ditandai |
| `gz-tokens` | Token, kontras, font, 14 komponen | Ditandai |
| `gz-shell` | Bingkai ruang kerja, navigasi dan hitungan, peta 301, Bantuan | Ditandai |
| `gz-home` | Model baca Pekerjaan, Beranda, Kotak masuk | Ditandai |
| `gz-st` | Formulir Surat Tugas, Detail, Setujui dan Tolak, pelacak | Ditandai |
| `gz-cashier` | Tampilan Cashier dan dua konfirmasi | Ditandai |
| `gz-public` | Pintu publik dan Lacak pengajuan | Ditandai (DEC-080 halaman depan interaktif, DEC-081 periksa jawaban, Lacak dan Bantuan) |
| `gz-pos` | Pos, bukti 30 menit, kunci idempotensi, tiga alasan | Ditandai |
| `gz-kelola` | Kelola di shell baru | Ditandai (perapian DEC-082, `pint` lulus) |

- Catatan `gz-home`: pada tag itu strip tab Kotak masuk melebar 6 px di layar 320 px; diperbaiki di commit `db48b55` setelah tag (tag tidak dipindah). Commit sesudah `gz-home` (sudut konsentris, tiga bagian `gz-st`, perbaikan tab) belum bertag; `gz-st` baru ditandai setelah bagian yang tersisa selesai.
- Melihat keadaan sebelum redesign: `git checkout gz-base`. Kembali ke satu langkah: `git checkout gz-home` dan seterusnya. Kembali ke pekerjaan terbaru: `git switch ux-plan`.
- Repo dimiliki pengguna Windows lain; bila git menolak dengan "dubious ownership", jalankan dengan `git -c safe.directory=D:/cryo_unitedtractors/untr-web-project ...`.
- Setelah berpindah tag, jalankan `npm run build` agar `public/build` (diabaikan Git) cocok dengan kode.
- Tes: PHPUnit hanya di `ut_portal_test`; tes browser hanya di runtime QA `127.0.0.1:8090`. Jangan pernah memuat `.runtime/prepilot-adm/environment.json` sebelum menjalankan tes (APP_CONFIG_CACHE akan mengalahkan `phpunit.xml`).

### Alternatif desain (DEC-083) - 15 Des 2026

- Tiga alternatif yang berbeda bentuk dan cara pakainya, berdampingan dengan layar sekarang: kartu pegawai (masuk), loket layanan (halaman depan), surat hidup (Surat Tugas: ajukan, lacak, setujui dengan stempel). Daftar di `/alternatif`.
- Tes: `alternatives.spec.ts` (kartu dan loket, axe bersih), halaman depan dan publik lulus (14); surat hidup ditelusuri manual di runtime uji (isi, periksa, kirim, stempel, setujui; axe bersih, tanpa luapan) karena data Surat Tugas tidak ada di benih QA.
- Perbaikan yang ditemukan: akun `ar_officer.demo` di data tinjauan tidak terhubung ke direktori Surat Tugas (NRP harus sama dengan ID masuk), sudah diperbaiki di salinan tinjauan.

### Langkah 7 (`gz-kelola`) - perapian Kelola, suara kamu, gaya kode

- Selesai: perapian lima halaman Kelola (DEC-082), "Anda" tidak ada lagi di antarmuka, pesan server dan email, `pint --test` lulus.
- Tes: PHPUnit 238/238, Concurrency 16/16, `npm run check`; lima halaman Kelola di 1440 dan 390 px tanpa luapan dan tanpa temuan axe serius.

### Langkah 6 (`gz-public`) - pintu publik

- Selesai: halaman depan carousel tetap bawaan dengan varian interaktif `/?tampilan=main` (DEC-080); Tiket IT, Temuan dan Feedback publik punya langkah "Periksa jawaban" sebelum kirim; "Lacak pengajuan" di kepala dan "Bantuan" di kaki setiap halaman publik; `/ajukan/{jenis}` dan `/lacak`; kalimat publik memakai "kamu" (DEC-081).
- Tes: PHPUnit 238/238, Concurrency 16/16, `npm run check`; `public-services.spec.ts` (11 lulus, termasuk ketiga langkah periksa) dan `public-play.spec.ts`; axe dan luapan bersih pada halaman periksa jawaban di 390 px.
- Penyimpangan jujur: tidak ada halaman `/terkirim` terpisah (konfirmasi di rincian pengajuan), nomor publik tetap format lama seperti di email, formulir pendek tidak dipecah per topik, daftar lima layanan polos dari rencana diganti keputusan Cryo (carousel tetap).

### Regresi browser penuh setelah `gz-pos` (12 Des 2026) - hasil jujur

- Satu putaran penuh Chromium atas seluruh `tests/browser` (2,2 jam di mesin yang sedang sibuk): 118 lulus, 1 dilewati, 16 gagal. Dijalankan ulang sendirian: 6 lulus (`it-device-type`, `phone-feedback`, `portal` temuan, `prepilot-adm` konflik, dan dua tes `responsive-showcase`). Dijalankan ulang dengan batas waktu 15 menit: `portal` P2H, `quality-drafts` revisi, `ui-preferences` (rencana staf dan tema/bahasa) lulus; `ui-preferences` P2H tersimpan lulus setelah polling draf dilebarkan ke 30 detik.
- Diselesaikan setelahnya (12 Des): `ux-visual` mengikuti Kotak masuk baru; `spacing-dashboard` memakai alamat surat baru dan jendela pendek agar roda mouse punya yang digulir (halaman satu baris muat penuh di 844 px, bukan cacat); `adaptive-layout` dan `prepilot-responsive` diberi batas waktu 30 menit dan lulus (16 dari 17, lalu 17 dari 17). `prepilot-adm.spec.ts:27` tetap goyah: gagal setelah tes lain, lulus sendirian dalam 1,5 menit.
- WebKit (mesin Playwright, bukan iPhone fisik, DEC-048) dijalankan untuk halaman depan interaktif, Beranda dan Kotak masuk (`workspace-home`) dan alur gerbang (`notifications-letters-gate`): 11 dari 12 lulus pada putaran pertama dan alur gerbang lulus sendirian (1,7 menit) setelah satu kegagalan waktu 5 detik pada dialog QR.
- Tidak dijalankan: spesifikasi lain di WebKit, ponsel gerbang nyata di luar ruangan, kamera sungguhan, `npm audit` (temuan vite dibiarkan), pembaruan artefak design system (ApprovalStep, ReasonDialog, aturan sudut konsentris, ScanResult dengan slot kecocokan).

### Langkah 5 (`gz-pos`) - bukti 30 menit, empat alasan dan layar Pos baru

- Selesai: bukti keluar berlaku 30 menit dan sekali pakai dari konfigurasi `portal.gate_proof_seconds` (DEC-079, tes 29:59 sah dan 30:00 tidak); penolakan kode menyebut alasannya (tidak dikenal, sudah dipakai, sudah diganti kode baru, lewat 30 menit) lewat migrasi `gate_tokens.superseded_at` dengan `down()` yang dites; hitung mundur pengemudi dalam menit:detik. Kunci idempotensi Catat keluar dan Catat masuk ternyata sudah ada (`submission_key`, dites pada percobaan ulang dengan kunci sama), jadi tidak ada kode baru untuk butir itu. Layar Pos baru (`PosLayout`, `Gate.tsx`): kamera terbuka langsung, "Ketik kode" selalu ada, satu pita vonis (Bukti sah, Tidak sah dengan alasannya, Tidak dapat diverifikasi dengan Coba lagi dan SOP), kecocokan plat dan kartu pegawai dikonfirmasi sebelum Catat keluar, Data tidak cocok memilih plat atau identitas, Tercatat lalu kembali ke pindai dalam 3 detik (sentuhan menjeda), Catat masuk dengan daftar kendaraan di luar, dan percobaan ulang dengan kunci yang sama setelah balasan hilang.
- Tes: PHPUnit 236/236 di `ut_portal_test`, Concurrency 16/16, `npm run check`; `notifications-letters-gate.spec.ts` (Chromium, empat tes) lulus termasuk pairing, PIN, offline, vonis, balasan hilang, Catat masuk dan kode terpakai ditolak; pindaian axe bersih pada aktivasi, shift, pindai dan vonis tidak sah di 390 px, terang dan gelap, tanpa luapan.
- Belum diuji: pemeriksaan di luar ruangan siang dan malam pada ponsel gerbang nyata (rencana 14.3), kamera sungguhan (probe berjalan tanpa kamera), WebKit, dan layar vonis Bukti sah di ponsel (tercakup spesifikasi fungsional, tangkapan layarnya hanya lewat galeri komponen). Terjemahan Inggris "Kode lewat 30 menit." hanya untuk nilai bawaan.

### Langkah 4 (`gz-cashier`) - antrean, dua konfirmasi, surel berkelompok dan sisa percobaan

- Selesai: daftar Surat Tugas di bingkai baru untuk tiga pembaca; untuk Cashier tombol hitungan sekaligus filter (Menunggu persetujuan, Siap diproses, Menunggu kas keluar, Lewat target, Selesai 7 hari terakhir, Ditolak), pencarian nama, NRP atau nomor pendek, tabel mulai 1024 px dengan kolom spesifikasi (Nomor, Pemohon, Tujuan, Berangkat dengan H-n atau bendera Lewat target, Tahap, Belum selesai, Umur, Proses) dan baris bertumpuk di bawahnya, urutan bawaan lewat target dulu lalu keberangkatan terdekat (yang selesai dan ditolak di akhir); panel Cashier dengan dua langkah berurutan memakai kata-kata spesifikasi (garis konfirmasi di atas tombol menggantikan dialog, kas keluar terkunci sampai ST diproses); surel Cashier berkelompok (DEC-078); sisa percobaan pada kode email (DEC-077).
- Tes: PHPUnit 234/234 di `ut_portal_test`, Concurrency 16/16, `npm run check`; spesifikasi Surat Tugas terpisah lulus dengan daftar dan panel baru; pindaian axe pada daftar Cashier di 1440 dan 390 px bersih tanpa luapan.
- Penyimpangan jujur: daftar Cashier tinggal di `/st/tasks` (menu Surat Tugas dan Pekerjaan sudah menuju ke sana) dan barisnya membuka `/pekerjaan/{nomor}`; tampilan tersimpan dan alamat `/pekerjaan?jenis=surat-tugas&tampilan=siap-diproses` belum ada karena Pekerjaan lintas jenis memakai Beranda dan Kotak masuk; templat Detail untuk jenis lain dan halaman PDF/cetak tetap seperti sebelumnya.

### Langkah 3 (`gz-st`) - pelacak, keputusan, formulir pegawai dan detail di alamat kanonik

- Pelacak paket pada halaman detail Surat Tugas (dipakai bersama oleh ruang kerja, pemohon dan pintu publik): Pengajuan diterima, tiap tahap persetujuan, ST diproses, Kas keluar, Administrasi selesai; titik tersambung satu garis, titik berlingkar "Di sini" atau "Giliran kamu" di tahap sekarang, putus-putus di depan, "Tidak dilanjutkan" setelah penolakan. Bukti: `docs/evidence/ground-zero/st-tracker-*.png`.
- Kunci idempotensi keputusan (DEC-076, migrasi 000017, tes) dan lembar Setujui dan Tolak (`ReasonDialog`: akibat lebih dulu, catatan opsional atau alasan 30 sampai 500 karakter). Suara kamu pada empat teks server Surat Tugas yang masih memakai Anda.
- Formulir pegawai baru (`StForm.tsx`, dipakai juga oleh pintu publik): satu halaman dengan Perjalanan dan Biaya, peringatan dari tabel teks, lalu Periksa jawaban dengan rute persetujuan dan kalimat ke mana pengajuan masuk; satu tombol utama. Alamat kerja `/layanan/surat-tugas/baru`, `/st/new` menjawab 301 dan menjaga `?previous`.
- Detail terbuka di tempat pada `/pekerjaan/{nomor}` (`StTaskController::open`: pemohon melihat miliknya, staf melihat sesuai perannya, selain itu 404); keputusan dan konfirmasi Cashier mendarat di alamat itu.
- Tes: PHPUnit 229/229, Concurrency 16/16, `npm run check`. Runtime Surat Tugas terpisah (`node scripts/st-local.mjs --browser --rebuild`, lalu `node scripts/st-local-browser.mjs chromium`): `st-local.spec.ts` lulus, yaitu empat rute sampai Administrasi selesai, otorisasi, PDF, pelacakan publik dan penolakan (1,8 menit); spesifikasinya diadaptasi ke bingkai, pelacak dan lembar keputusan. Pindaian axe pada halaman detail staf menemukan satu pelanggaran nyata, yaitu nama tombol akun tidak memuat teks yang terlihat (WCAG 2.5.3, untuk nama dengan dua inisial); inisial kini digambar lewat konten buatan CSS.
- Peluncur `scripts/st-local.mjs` memakai Windows PowerShell untuk dua kueri proses (host ini tanpa pwsh) dan setup global Playwright membiarkan runtime itu. Kode verifikasi email dibatasi per alamat: jangan menjalankan ulang spesifikasi ini berturut-turut kurang dari sekitar 10 menit.
- Sengaja belum di langkah ini: URL pintu publik `/ajukan/...`, `/terkirim`, `/lacak` (gz-public), surel Cashier berkelompok dan sisa percobaan kode (gz-cashier), templat Detail untuk jenis selain Surat Tugas, pembaruan artefak design system (perubahan nama ApprovalStep, props ReasonDialog, aturan sudut konsentris).

### Langkah 2 (`gz-home`) - model baca Pekerjaan, Beranda dan Kotak masuk

- Backend (DEC-074): nomor referensi pendek `TK-2612-0318` (migrasi `2026_12_11_000015`, `WorkReference`, sifat `HasWorkReference` di enam model), tampilan `work_items_v` (migrasi `2026_12_11_000016`, `down()` bekerja), `WorkItems` (daftar, hitungan, `policyAllows`), `RoleBlock`, `WorkController` (`/beranda`, `/beranda/data`, `/kotak-masuk`, `/pekerjaan/{nomor}`). Hitungan navigasi kini satu kueri atas tampilan yang sama.
- Frontend: `Home.tsx` (Perlu tindakan, Sedang berjalan, Lanjutkan draf, blok peran, keadaan koneksi), `Notifications.tsx` (dua tab dengan pola tab, kelompok hari WIB), `lib/status.ts` (satu-satunya tempat kode tahap menjadi kalimat), `lib/live.ts` (jajak 15 detik tanpa toast), gaya di `portal.css`.
- Tes: `WorkItemsTest` (kesepakatan tampilan dan kebijakan untuk 26 keadaan dan 10 orang, urutan, Sedang berjalan, nomor, alamat kanonik, Kotak masuk keluar saat pekerjaan selesai), `WorkReferenceConcurrencyTest` (enam pengajuan serentak, enam nomor berbeda; bulan WIB), tes lama yang membaca properti Beranda lama diadaptasi, `workspace-home.spec.ts` (axe nol temuan serius di 390 dan 1440 px, terang dan gelap, tiga ukuran teks).
- Runtime QA baru `ut_portal_browser_1796975292352` (runtime lama masih ada dan tidak dipakai lagi); fixture feedback "Demo E2E" kini ada di benih sehingga matriks halaman feedback punya rekaman.

### Langkah 1b (`gz-shell`) - bingkai ruang kerja, navigasi per peran, peta 301

- Bingkai baru `resources/js/layouts/WorkspaceLayout.tsx` menggantikan `Layout.tsx` dan `NavigationGroup.tsx`: rel 88 px mulai 1024 px, bilah bawah di bawahnya, bilah atas hanya di ponsel, menu Akun dan lembar Lainnya memakai `Modal` yang sama. Fokus pindah ke judul halaman setelah kunjungan, tautan lewati ke konten, jajak 15 detik untuk notifikasi dan hitungan, kerangka muat DEC-066, ulang saat jaringan putus.
- Navigasi dipilih server (`app/Support/PortalNav.php`): paling banyak lima tujuan per orang menurut tabel rencana, sisanya di Lainnya. Hitungan Beranda dan Kotak masuk dari `app/Services/WorkCounts.php`. Kode peran hanya memilih baris tabel; kebijakan server tetap memutuskan setiap tindakan.
- Alamat baru dan peta 301 (`routes/web.php`, `routes/legacy.php`, DEC-073): `/masuk`, `/beranda`, `/pekerjaan`, `/layanan`, `/kotak-masuk`, `/pengaturan`, `/bantuan`, `/dasbor`, `/surat`, `/aset`, `/aset/stock-opname`, `/kelola/...`. Alamat lama menjawab 301 dengan string kueri utuh; endpoint tulis (POST, PATCH, PUT) tetap di alamat lama sebagai alias karena 301 mengubah POST menjadi GET. Notifikasi lama yang menyimpan alamat lama tetap ditandai terbaca lewat `resources/js/lib/legacy-paths.ts`.
- Tes: PHPUnit 217/217 dan `tests/Concurrency` 12/12 (`NavigationTest` 6 dan `LegacyPathsTest` 4 baru), `npm run check` lulus. Chromium: semua berkas browser diadaptasi ke bingkai baru lewat pembantu `tests/browser/helpers/portal-actions.ts` dan dijalankan; sisa temuan nyata diperbaiki di kode: alamat lama di notifikasi tersimpan (`lib/legacy-paths.ts`), kueri ganda per permintaan (staf Surat Tugas dan tim kini dicari sekali di bingkai; `QueryCountTest` kini mengukur halaman sebenarnya dan lulus di anggaran 35), dan properti bersama `notification_count` yang tidak dipakai dihapus. Sisanya perbaikan spesifikasi: alamat lama, pemilih lonceng dan sidebar lama, pembacaan warna `oklch()` pada probe kontras.
- Dua matriks panjang dijalankan setelah gz-home di runtime QA baru dan lulus: `font-size.spec.ts` "all page families reflow" (23 halaman, tiga ukuran teks, dua tema, dua bahasa, sepuluh lebar; 13,4 menit) dan `responsive-showcase.spec.ts` delapan lebar (14,1 menit). Matriks pertama menemukan strip tab Kotak masuk melebar 6 px di 320 px; diperbaiki. `st-local.spec.ts` berjalan di runtime ST terpisah dan tidak terpengaruh. Dua tes browser goyah di mesin yang sedang lambat (CPU 65% dari aplikasi lain; `/health` 0,1 sampai 0,8 detik): `prepilot-adm` siklus feedback (lulus sendiri 51 detik) dan `quality-drafts` pilihan tema cepat (jendela tunggu dilebarkan ke 30 detik).

### Langkah 1a (`gz-tokens`) - token, kontras, font dan 14 komponen

- `design/tokens/tokens.json` (dari artifact design system, tidak diubah) dibangun oleh `design/tokens/build.mjs` menjadi `resources/css/tokens.css` dan `resources/js/lib/tokens.ts`; `npm run tokens` menulis, `npm run tokens:check` membandingkan, kontras 62 pasangan (terang dan gelap) dan lint (tanpa warna mentah, tanpa ukuran font px, tanpa `!important` di luar reduced motion) hanya untuk berkas yang sudah pindah (`design/tokens/lint-scope.json`). CSS lama dipertahankan di `legacy-tokens.css` sampai halaman terakhir pindah; ukuran teks baru memakai `rem` dikali `--font-scale` yang sama dengan DEC-055, sehingga tidak ada penskalaan ganda.
- Font Plus Jakarta Sans swa-host (`public/fonts`, dua berkas woff2 dan OFL) dengan cadangan Arial yang disesuaikan metriknya.
- 14 komponen di `resources/js/components/portal/` dengan gaya di `resources/css/portal.css` (dipindah dari `bundle.css` design system, hanya token). `ApprovalRoute` adalah pelacak: titik tersambung satu garis, hijau di belakang tahap yang sudah lewat, putus-putus di depan, titik besar bercincin dengan "Di sini" (atau kuning dengan Giliran kamu bagi pemegang). Status tahapnya memakai nama baru `approved`, `active`, `upcoming`, `rejected`, `not-reached`.
- Galeri `/dev/komponen` hanya ada di lingkungan lokal dan tes. Tes: `tests/frontend/tokens.test.mjs` (6), `tests/browser/design-system.spec.ts` (6: 390 dan 1440 px, terang dan gelap, nol temuan axe serius, tanpa gulir samping, token sampai ke layar) dan `DesignGalleryTest`. Tangkapan galeri ada di `docs/evidence/ground-zero/`.
- Ditambahkan `@axe-core/playwright` 4.14.1 (DEC-070). `npm audit` melaporkan satu temuan tinggi pada `vite` 8.3.0 sampai 8.3.2 (server pengembangan); itu sudah ada sebelum redesign dan tidak diperbaiki di sini.

### Langkah 0 - keputusan, spesifikasi dan utang tes

- Spesifikasi masuk ke `docs/specs/` (templat, spesifikasi 01 sampai 03, ekspor rencana revisi 58) dan `CLAUDE.md` diganti dengan versi yang menambah aturan redesign dengan teks lama tetap utuh (path diperbaiki). DEC-070 sampai DEC-072 ditulis. Daftar [permintaan ke pemilik data](pilot/ground-zero-requests.md) dibuat; pemilik dan tenggat menunggu Cryo.
- Utang tes: ReportLab dipasang di Python 3.12 lingkungan ini, sehingga 4 tes PDF `StWorkflowTest` yang gagal sejak sebelum rencana kini lulus. WebKit portable `webkit-2359` ternyata sudah ada di `.runtime/playwright` dan cocok dengan Playwright 1.63.0; jalankan dengan `PLAYWRIGHT_BROWSERS_PATH=.runtime/playwright PORTAL_BROWSER_ENGINE=webkit`.

## Rencana UI/UX P1 (cabang `ux-plan`) - 10 Desember 2026

Atas permintaan pengguna, rencana peningkatan alur dan UI/UX dijalankan bertahap (Step 0, P1.1 tema, P1.2+P1.5 navigasi/Beranda, P1.3+P1.4 daftar/detail). Bukti tangkapan layar sebelum/sesudah: `docs/evidence/ux-plan-2026-12/` (1440×900 dan 390×844, terang/gelap, akun ADH QA).

### Rollback

Seluruh pekerjaan sebelum rencana ini di-commit sebagai baseline `d55c057` ("Baseline before UI/UX plan (prior uncommitted work)") dengan tag `pre-ux-plan` pada cabang `master`. Pekerjaan rencana ada di cabang `ux-plan`; setiap langkah punya commit dan tag sendiri (`ux-step0`, `ux-p1-theme`, `ux-p1-nav-home`, `ux-p1-lists-detail`). Tidak ada push.

- Melihat keadaan lama: `git checkout pre-ux-plan` (atau tag langkah, misalnya `git checkout ux-p1-theme`).
- Kembali ke cabang sebelum rencana: `git switch master`.
- Kembali ke pekerjaan rencana: `git switch ux-plan`.
- Repo dimiliki pengguna Windows lain; bila git menolak dengan "dubious ownership", jalankan dengan `git -c safe.directory=D:/cryo_unitedtractors/untr-web-project ...`.
- Setelah berpindah cabang/tag, jalankan `npm run build` agar `public/build` (diabaikan Git) cocok dengan kode.

### P1.1 - tema identitas UT (DEC-067)

Token `theme.css`/`public-palette.css` diganti ke abu hangat/arang, kuning UT hemat, radius 8/6 px, bayangan minimal, `--radius` dan sisa radius 12 px di `app.css`/`adaptive.css` mengikuti `--card-radius`. Tidak ada `#4318FF`/navy tersisa di `resources/`. Tangkapan: `docs/evidence/ux-plan-2026-12/after-p1-theme/`. Tes: `npm run check` lulus; Chromium `public-services`, `portal`, `ui-preferences`, `ux-visual`: 23 lulus, 4 gagal yang bukan dari tema (teks layanan Beranda kedaluwarsa "Butuh kendaraan untuk tugas?", grup Akun tertutup, satu batas waktu sesi browser, dan `ux-visual` yang bergantung pada notifikasi kasus hasil penumpukan data, kini memakai notifikasi rekaman apa pun). Spec `public-services` menyesuaikan warna latar publik `rgb(20, 20, 19)`.

### P3.3 - kecepatan (DEC-069, mencabut DEC-050 untuk lingkup ini)

| Skenario (median ms) | Sebelum | Sesudah | Sesudah, putaran 2 |
|---|---|---|---|
| Buka `/` sampai dapat dipakai | 1784 | 1781 | 1779 |
| Sign In sampai formulir dapat diisi | 385 | 883 | 393 |
| Login sampai Beranda | 1032 | 901 | 974 |
| `GET /health` | 266 | 66 | 79 |
| Byte unduhan landing | 2.29 MB | 1.01 MB | 1.01 MB |
| Navigasi 13 rute, median (rentang) | 376 (336–970) | 400 (338–934) | 400 (328–832) |
| Navigasi setelah 300 ms hover (prefetch) | tidak diukur (sebelum prefetch, hover tidak memuat apa pun) | 124 (87–536) | |

Perubahan: WebP landing dengan cadangan PNG, pemecahan chunk (`vendor`/`messages`/`portal-shared`/`portal-ui`), prefetch Inertia pada navigasi dengan pengosongan cache setelah perubahan, `/health` tanpa middleware web, kueri ganda Beranda dihapus. Tes: `npm run check` lulus; PHPUnit 204/208 (4 kegagalan `StWorkflowTest` PDF: Python di mesin ini tidak punya `reportlab`, sudah ada sebelum rencana, berkas ST tidak diubah); `QueryCountTest` baru lulus; Chromium `public-services`, `portal`, `quality-drafts`, `phone-feedback` 41/41 setelah tes placeholder ikut menahan WebP. Bukti `docs/evidence/ux-plan-2026-12/p3-speed-before/`, `after-p3-speed*/`. Commit `ux-p3-speed`.

### P3.2 - aksesibilitas (DEC-069)

Pemindaian `scripts/ux-a11y.mjs` (pengganti axe yang tidak terpasang): 42 → 4 temuan, keempatnya diperiksa dan bukan cacat (lihat DEC-069). Perbaikan kontras lencana gelap, cincin fokus baris 3 px, target 44 px di HP. Tes: `npm run check` lulus; Chromium `ui-preferences`, `mobile-actions`, `spacing-dashboard`, `public-services` (landing), `header-branding` 14/14 (satu batas waktu 45 s saat PHPUnit berjalan bersamaan lulus saat diulang sendiri). Bukti `docs/evidence/ux-plan-2026-12/p3-a11y-before/a11y.json`, `after-p3-a11y/`. Commit `ux-p3-a11y`.

### P3.1 - konsolidasi CSS (DEC-069)

Enam CSS global digabung menjadi `resources/css/tokens.css` + `resources/css/app.css`; 145 selektor mati dan semua `!important` (kecuali reduced motion) dihapus; skala tipe 12/14/16/20/24/32, tabular-nums, transisi 150–200 ms. Penggabungan saja identik piksel di 68 dari 72 tangkapan (halaman kendaraan bergeser karena presedensi armada, sudah dipulihkan); sisa perbedaan berasal dari skala tipe (`after-p3-css/diff-*.txt`, `after-p3-css/diff/`). Tes: `npm run check` lulus; Chromium `ux-visual`, `header-branding`, `spacing-dashboard`, `responsive-showcase`, `ui-preferences`, `public-services` 38/38 setelah dua harapan ukuran caption 13→12px diperbarui dan satu kegagalan arsip trace diulang. Pembanding `docs/evidence/ux-plan-2026-12/p3-css-base/`. Commit `ux-p3-css`.

### P2.5 - bahasa (DEC-068)

Halaman Surat Tugas sepenuhnya melalui `t()` dengan 121 terjemahan Inggris baru; istilah dan huruf kapital diseragamkan; keadaan kosong menyebut langkah berikutnya; selektor `it-device-type`, `mobile-actions`, `st-local` diperbarui. Chromium `it-device-type` dan `mobile-actions` lulus. `st-local` tidak dapat dijalankan di QA (tanpa master ST) dan halaman ST mengembalikan 403 untuk akun tangkapan layar, sehingga tangkapan ST tidak dibuat. Tangkapan `docs/evidence/ux-plan-2026-12/after-p2-copy/`. Commit `ux-p2-copy`.

### P2.4 - notifikasi (DEC-068)

Baris rapat, titik belum dibaca, judul tebal, kelompok Hari ini/Sebelumnya, tautan langsung ke panel keputusan (`#next`). Tes: `PortalTest::test_dashboard_totals` lulus; Chromium `ux-visual`, `portal`, `quality-drafts` notifikasi, `header-branding` lulus. Tangkapan `docs/evidence/ux-plan-2026-12/after-p2-notifications/`. Commit `ux-p2-notifications`.

### P2.3 - perjalanan publik (DEC-068, mengubah DEC-061)

Judul dan tujuan satu baris, daftar polos lima layanan, ikon pengisi honeycomb tidak duplikat, garis kemajuan Terkirim/Ditinjau/Selesai di pelacakan. HP boleh menggulir halaman depan; spes `public-services` disesuaikan untuk lebar <760px. Chromium `public-services` lulus. Tangkapan `docs/evidence/ux-plan-2026-12/after-p2-public/`. Commit `ux-p2-public`.

### P2.2 - formulir (DEC-068)

Kendaraan: kemajuan item pemeriksaan dengan bilah dan tombol "Lanjut: ambil foto kondisi" setelah semua item terisi; validasi blur per isian; ringkasan kesalahan tetap saat Lanjut. Temuan/tiket IT: validasi per isian dan ringkasan saat kirim. Setelah kirim, ringkasan detail menampilkan konfirmasi (siapa berikutnya, notifikasi, tautan pantau). Detail surat: "Koreksi surat" menjadi aksi utama ringkasan. Tes: `npm run check` lulus; Chromium `portal`, `quality-drafts`, `phone-feedback`, `outgoing-letters`, `ux-enhancement` 37/37. Tangkapan `docs/evidence/ux-plan-2026-12/after-p2-forms/` (termasuk `vehicle-form-390-step-blur.png` dan `-progress.png`). Commit `ux-p2-forms`.

### P2.1 - dashboard kepala (DEC-068)

"Perlu keputusan" kini di atas: pengajuan kendaraan menunggu izin dan hasil menunggu verifikasi seluruh cabang, terlama dulu, dengan siapa yang ditunggu ("Anda" bila diri sendiri) dan umur; tautan ke panel keputusan. Lalu "Kesehatan cabang"; kartu temuan memakai tren nyata 7 hari dibanding 7 hari sebelumnya. Broadcast tombol sekunder. Tes: `npm run check` lulus; `PortalTest` dashboard + `PilotQualityTest` home lulus; Chromium `spacing-dashboard` (ADH dashboard, final spacing) 2/2 setelah tes surat membuat surat sendiri (DB QA yang di-reseed tidak punya surat). Tangkapan `docs/evidence/ux-plan-2026-12/after-p2-dashboard/`. Commit `ux-p2-dashboard`.

### P1.2+P1.5 navigasi dan Beranda, P1.3+P1.4 daftar dan detail (DEC-067)

Navigasi: grup Beranda, Layanan, Pekerjaan saya, Pengajuan saya, Informasi, Pengelolaan; Akun/Keluar di bawah; tiap href sekali per peran (`tests/frontend/navigation.test.mjs`, 14 tes). Jumlah belum dibaca hanya di lonceng header (desktop) dan bottom nav (HP); hitungan antrean di sidebar tidak ditambahkan karena belum tersedia di data navigasi. Beranda: "Perlu tindakan" berisi item nyata (persetujuan kendaraan, verifikasi, tugas PIC, penetapan PIC tim, klaim aset) terlama dulu, lalu pengajuan saya yang berjalan dan draf; satu tombol "Ajukan layanan"; pencapaian, informasi dan departemen di strip ringkas bawah. Tinggi Beranda HP 3619 → 844 px (aksi pertama di atas lipatan), desktop 1934 → 900 px. Commit `ux-p1-nav-home`.

Daftar: satu kontrol cakupan bersegmen + filter jenis; panduan singkat terbuka pada kunjungan pertama, lalu tertutup (status buka tetap sama selama sesi browser agar posisi gulir kembali tepat); seluruh baris membuka rekaman ("Buka detail" dihapus); kolom apa → siapa → status + menunggu (lebih dari 3 hari ditandai) → tanggal; antrean default terlama dulu; "Close" Inggris → "Closed". Detail: satu blok ringkasan (status, tahap, menunggu siapa, umur, satu aksi utama yang menggulir ke panel keputusan); badge ganda di judul dihapus; keputusan di samping bukti; di HP aksi utama disematkan di atas bottom nav. Tombol ringkasan Cashier ST memakai label sendiri "Ke tindakan Cashier". Ringkasan `LetterDetail` belum diubah. Commit `ux-p1-lists-detail`.

Tes 10 Desember 2026: `npm run check` lulus; backend `PilotQualityTest`+`PortalTest` 40/40; Feature penuh 178 dengan 4 gagal PDF ST (503, Python PDF lingkungan). Chromium penuh 22 berkas (120 tes, tanpa `st-local` karena QA tanpa master ST): 92 lulus, 28 gagal; 11 akibat perubahan ini dan diperbaiki (tombol "Tetapkan PIC" ganda di ringkasan dan panel x7, strip pencapaian x2, gulir kembali ke daftar, jumlah sampel kontras Beranda). Run ulang 12 berkas: 50 lulus, 7 gagal, semuanya pada jalur kode yang identik dengan `pre-ux-plan`: `it-device-type` (tombol IT kini "Kirim tiket IT"), `mobile-actions` ("Halaman / modul" kini select), `modal-content-height` (Escape membuka dialog "Tinggalkan perubahan?"), `notifications-letters-gate` (butuh fixture `scripts/prepare-dec053-browser.mjs`), `prepilot-adm` lifecycle (teks uraian juga muncul di grup revisi), `font-size` x2 (radio Besar; matriks butuh feedback dari spec lain). `prepilot-adm` peran x6 dan `public-services` x3 gagal di run penuh lalu lulus saat diulang (beban). WebKit tidak dapat dijalankan: browser WebKit Playwright (`webkit-2359`) tidak terpasang di laptop ini dan pengunduhan menunggu izin pengguna. Tangkapan sesudah: `docs/evidence/ux-plan-2026-12/after-p1-nav-lists/` (ST 403 karena QA tanpa master ST).

### Step 0 - keandalan tes dan baseline

- Playwright `globalSetup` (`tests/browser/global-setup.ts`) memulihkan database QA `ut_portal_browser_*` dari salinan beku `<db>_seed` (dibuat `scripts/browser-runtime.mjs` setelah fixture) beserta berkas privat sebelum setiap run, sehingga jumlah notifikasi tidak bergeser antar run. Hanya port 8090; `PORTAL_RESEED=false` melewatinya. Runtime QA lama tanpa `_seed` tetap jalan dengan peringatan.
- `responsive-showcase` matriks reflow: retry sekali dengan jeda 30 detik untuk `ERR_NO_BUFFER_SPACE` (port Windows habis karena server PHP menutup setiap koneksi).
- `scripts/windows-process.mjs`: bila `pwsh` tidak ada, skrip `start-hidden-process.ps1` dijalankan inline di Windows PowerShell 5.1 (ExecutionPolicy tidak diubah).
- Tangkapan sebelum: `docs/evidence/ux-plan-2026-12/before/` + `heights.json` (`scripts/ux-screenshots.mjs`). Daftar Surat Tugas `/st/tasks` 403 untuk ADH di QA (DB QA tanpa master Surat Tugas), sehingga daftar/detail ST tidak tertangkap.
- Bukti: `npm run check` lulus; `pilot-quality` "notification history" lulus dua kali berturut-turut setelah reseed; reflow 1366 lulus.

## Sidebar baru, teks merek, jarak dan garis, serta verifikasi browser - 9 Desember 2026

Sesuai DEC-066 (lanjutan): sidebar memakai permukaan sendiri tanpa garis tepi, navigasi kerja di atas dan utilitas (Feedback & Bug, Notifikasi, Akun, Keluar) di bawah, item 44 px berjarak 4 px, menu aktif = latar lembut + ikon aksen. Footer merek di setiap halaman, eyebrow "UT Palembang" di Beranda, dan eyebrow login dihapus; nama cabang tampil sekali di bawah logo. Jarak 4/8/12/16/24/32 px dan garis pemisah hanya untuk baris tabel/checklist serta tepi area gulir. Intro hanya di `/`; carousel desktop menampilkan lima layanan berbeda; skeleton navigasi tidak menggulir dan "Kembali ke daftar" memulihkan posisi gulir (regresi skeleton diperbaiki: tinggi `main` dilepas setelah frame pemulihan gulir).

Bukti tes di QA 8090: `npm run check` lulus (typecheck, 11 tes frontend, build). Chromium: 11 berkas spec + gate; semua kegagalan ditelusuri dan berkas terdampak dijalankan ulang lulus, kecuali dua yang bergantung lingkungan: `pilot-quality` jumlah notifikasi halaman 3 (23 vs 11, notifikasi bertambah dari run gate berulang di DB yang sama) dan satu lebar `responsive-showcase` 1366 (`ERR_NO_BUFFER_SPACE`, soket Windows habis). WebKit: 6 berkas, 39 lulus + 2 diperbaiki lalu lulus sendiri. Perubahan tes: batas waktu matriks dinaikkan sesuai waktu muat ±2 detik/halaman di server lokal, id feedback dari daftar (bukan `/feedback/1`), selektor Konfirmasi dan status temuan dipersempit, label kios gate yang diganti, grup Informasi dibuka sebelum klik, Escape pada dialog berisi perubahan menjawab konfirmasi buang, dan tangkapan bukti WebKit dilewati saat gambar ditahan. Belum: daftar Chromium lengkap tidak dijalankan ulang setelah perbaikan; fase 2/3 Rencana27 menunggu keputusan; belum di-commit.

## Audit UI/UX, intro singkat, dan skeleton - 8 Desember 2026

Sesuai DEC-066 dan [Rencana27](27-ux-audit-plan.md), intro merek kini sekitar 0,9 detik lalu memudar 0,32 detik, sekali per 12 jam, dapat dilewati, tidak pada Sign In dan tidak dengan *reduced motion*. Halaman publik dapat dipakai dalam 1.950 ms (sebelumnya 4.313 ms) dan Sign In ke formulir 382 ms (4.020 ms). Layar boot dan navigasi lambat menampilkan skeleton sesuai bentuk halaman; menu aktif berpindah dalam 58–151 ms. Login desktop satu kanvas dengan tautan **← Layanan**, eyebrow huruf kalimat, 0 kunci terjemahan hilang, Beranda HP 3.700 px (4.699 px), dan dashboard ADM desktop 2.026 px (3.000 px). Build lulus dan aktif di localhost 8000. Spec browser terdampak belum selesai diverifikasi (Chromium berjalan di QA 8090, WebKit belum) saat sesi berhenti karena batas pemakaian. Fase 2 dan 3 menunggu keputusan pengguna. Belum di-commit.

## Tema dasbor Venus dan Dashdark - 8 Desember 2026

Sesuai DEC-065, area setelah login dan formulir publik tanpa login memakai gaya Venus (terang) dan Dashdark X (gelap) dengan kuning UT sebagai aksen. Beranda menampilkan empat kartu KPI dari data yang ada, dashboard ADM memakai cincin kondisi kendaraan, dan formulir publik memakai kolom sejajar, kartu, serta isian yang sama. Build aktif di localhost 8000. TypeScript, 11 tes frontend, build, dan pemeriksaan visual desktop/HP lulus; hasil Playwright tercatat di worklog. Wi-Fi 8002, perangkat fisik, dan UAT belum diperiksa.

## Sesi pemohon, batas kode simulasi, dan pemulihan prepilot - 8 Desember 2026

Sesuai DEC-064, logout petugas tidak lagi menghapus verifikasi pemohon di tab lain pada browser yang sama. Satu verifikasi email membuka **Cek pengajuan saya** dan riwayat Surat Tugas sekaligus. Logo atau **← Layanan** dari halaman publik tetap membuka beranda layanan meski akun petugas sedang masuk. Email simulasi `@example.test` (hanya local/testing dengan simulasi aktif) tidak lagi terkena batas 3 kode per 10 menit, jeda 60 detik, atau throttle rute; email nyata tetap memakai batas produksi. Pengalihan karena sesi pemohon berakhir atau sesi lacak dipakai untuk mengajukan kini menampilkan modal penjelasan.

Insiden: regresi backend pertama sesi ini memuat `environment.json` prepilot beserta `APP_CONFIG_CACHE`, sehingga `RefreshDatabase` mengosongkan `ut_portal_prepilot_adm`. Database dipulihkan dari cadangan terenkripsi 26 November 2026 (hash cocok), lalu migrasi `000014`, master Surat Tugas sembilan orang dari aktivasi 26 November, dan nama Waston/Edy/Ocha diterapkan ulang. Login, password, role, dan status aktif 26 akun cocok dengan snapshot pagi ini. Pengajuan Surat Tugas Wahyu yang dibuat pengguna hari ini beserta persetujuannya hilang; atas permintaan pengguna, pengajuan pengganti `ST-202612-01M9A694JRN97EV5JDAY9BX8Z0` dibuat ulang lewat browser dengan nilai contoh panduan (10–11 Desember 2026, uang muka Rp500.000, tujuan dan keperluan bertanda demo) dan disetujui Waston, Edy, lalu Ega. Status kini **Disetujui · siap diproses Cashier**; Ocha menerima notifikasi **Surat Tugas siap diproses** dan semua email berstatus simulasi. Perubahan data prepilot lain antara 26 November dan 8 Desember (jika ada) tidak dapat dipulihkan.

Backend 215/215 lulus pada `ut_portal_test`, termasuk tiga regresi baru. Frontend 11/11, TypeScript, Pint, dan build lulus. Browser pada 8000 membuktikan alur dua tab: Wahyu tetap terverifikasi setelah Ega login dan logout di tab lain, kedua pelacak terbuka tanpa kode baru, logo tetap ke beranda publik, dan modal **Lengkapi identitas untuk mengajukan** tampil.

## Nama petugas Surat Tugas prepilot - 8 Desember 2026

Sesuai DEC-063, akun prepilot `supervisor.demo`, `sdh.demo`, dan `cashier.demo` kini tampil sebagai Waston, Edy, dan Ocha; ADH tetap Ega. Panduan demo Surat Tugas untuk Cashier tersedia sebagai dokumen Claude Docs. Prepilot belum memiliki pengajuan Surat Tugas, dan alur end-to-end dengan nama baru belum dijalankan.

## Revisi demo interaktif portal - 3 Desember 2026

[Demo terarah 4 menit 53 detik](../.runtime/brag-demo-terarah-20261203/Portal-UT-Palembang-Demo-Terarah.mp4) memperlihatkan lima drag carousel desktop, tiga drag pemilih layanan pada viewport HP, navigasi keyboard serta pencarian. Bagian berikutnya memperagakan alur utama dalam 21 rekaman portal. Judul terpusat, tanpa tulisan sudut kanan atau lis kiri. Panah, penyorotan, pembesaran, dan jeda hasil memperjelas tindakan. Logo United Tractors Cabang Palembang mulai pada 4:48. Video 1080p pada 30 fps lulus verifikasi dekode dan 30 sampel visual.

## Demo interaktif portal - 3 Desember 2026

[MP4 90 detik](../.runtime/brag-interaktif-20261203/Portal-UT-Palembang-Demo-Interaktif.mp4) merekam 20 bagian antarmuka portal yang dijalankan pada fixture terisolasi. Aksi yang ditampilkan mencakup navigasi layanan, melanjutkan draf, menutup tiket, checklist P2H, verifikasi pos, approval dan kas keluar Surat Tugas, nomor surat keluar, konfirmasi stock taking, serta pengaturan akun. Penutup menampilkan logo United Tractors dan identitas Cabang Palembang. Ekspor lokal 1080p pada 30 fps terverifikasi, termasuk 42 titik visual.

## Walkthrough video portal - 2 Desember 2026

[Walkthrough 90 detik](../.runtime/brag-portal-20261202/Portal-UT-Palembang-Walkthrough.mp4) menampilkan lima layanan publik dan seluruh modul utama dengan data simulasi. BRAG dan HyperFrames dipakai untuk storyboard serta komposisi. Pemeriksaan browser HyperFrames terhenti saat Chrome keluar. Pemotretan frame WebKit dan enkode FFmpeg menghasilkan MP4 1920 × 1080, 30 fps dengan audio stereo. Seluruh frame terdekode dan 19 cuplikan modul cocok dengan komposisi.

## Materi presentasi tengah magang — 2 Desember 2026

[Konteks aplikasi per 3 Desember 2026](artifacts/konteks-claude-portal-ut-palembang.md) memuat kebutuhan cabang, aktor, alur setiap modul, keputusan bisnis, arsitektur, bukti simulasi, dan kesiapan operasional.

[Naskah Canva](artifacts/mid-intern-canva/naskah-canva.txt) mencakup keseluruhan portal dalam 13 slide. [Paket presentasi](artifacts/mid-intern-canva.zip) memuat naskah, catatan bicara, dan 11 tangkapan layar simulasi. Materi membahas alur pegawai, tugas tiap tim, layanan bersama dan internal, pemantauan ADH, capaian magang, serta rencana uji bersama pengguna.

## Surat Tugas terintegrasi di prepilot 8000 — 2026-11-26

Pengajuan publik, persetujuan, dan Cashier memakai port 8000. Migrasi `000014` dan penautan sembilan identitas uji memakai akun prepilot yang sudah ada. Cadangan terenkripsi dipulihkan terpisah dengan 26 akun dan 18 berkas terverifikasi. Sidik data akun, kendaraan, kasus, aset, surat, dan feedback cocok sebelum dan setelah aktivasi. [Alur uji](st-local-runbook.md).

Alur Wahyu dengan uang muka Rp500.000 lulus pada salinan prepilot. Eko, Aditya, Ega, dan Siska masuk dengan akun `.demo`. PDF A6, dua konfirmasi Cashier, dan pelacakan akhir lulus. Pada 8000 aktif, kartu publik membuka formulir identitas di port yang sama, `adh.demo` membuka persetujuan, dan `cashier.demo` membuka pemantauan. [Verifikasi](verification-surat-tugas-2026-11-25.md#integrasi-prepilot-port-8000).

## Riwayat runtime sebelum integrasi — 2026-11-26

Preview manual 8096 dinyalakan setelah PostgreSQL menyelesaikan pemulihan otomatis. Halaman Surat Tugas, login, dan health merespons HTTP 200 dari laptop host. [Buka Surat Tugas](http://127.0.0.1:8096/public/services/surat-tugas).

Prepilot localhost 8000 juga sudah aktif. Beranda, login, dan health merespons HTTP 200. Tautan Surat Tugas dari 8000 menuju 8096. Login Siska Amelia dan filter **ST telah diproses · Menunggu kas keluar** terverifikasi di browser untuk persiapan uji Cashier Jumat. [Pemeriksaan port](../.runtime/st-local/ports-2026-11-26.json) · [Panduan uji](st-local-runbook.md#dari-pengajuan-sampai-kas-keluar).

## Preview lokal Surat Tugas — 2026-11-25

[Coba Surat Tugas](http://127.0.0.1:8096/public/services/surat-tugas) dengan akun fiktif dan OTP yang tampil di halaman. PostgreSQL khusus simulasi memiliki database terpisah untuk preview manual, browser QA, dan regresi backend. Pemeriksaan terakhir menemukan nol pengajuan di preview manual, delapan akun portal uji, serta scheduler pengingat berjalan. [Panduan dan akun](st-local-runbook.md).

Keempat jalur persetujuan, dua langkah Cashier, pelacakan, serta penolakan dan pengajuan perbaikan lulus melalui HTTP lokal pada Chromium dan WebKit. Delapan PDF dari kedua browser cocok dengan ukuran A6 dan urutan approval. Regresi PostgreSQL lulus 212 tes dengan 2.521 assertions. Pengajuan perbaikan tetap tertaut setelah verifikasi OTP ulang. [Bukti lokal](verification-surat-tugas-2026-11-25.md#preview-manual-dan-pengujian-http-lokal).

Prepilot localhost 8000 menampilkan kartu Surat Tugas sebelum paket halamannya tersedia. Tautan lokal sekarang menuju preview 8096 saat paket halaman prepilot masih tertunda. Chromium dan WebKit membuktikan perpindahan sampai formulir identitas. Rilis Wi-Fi menunggu kesiapan migrasi Surat Tugas. [Pemeriksaan](verification-surat-tugas-2026-11-25.md#tautan-surat-tugas-dari-localhost-8000).

Enam nama petugas pada preview 8096 diselaraskan dengan akun fiktif prepilot. Ega tampil sebagai ADH pada profil dan tinjauan persetujuan. Supervisor Service prepilot dipetakan ke SPV A. SPV B menggunakan Tari Mahendra untuk jalur uji kedua. [Panduan](st-local-runbook.md#skenario-yang-siap-dicoba) · [Verifikasi](verification-surat-tugas-2026-11-25.md#penyelarasan-nama-petugas).

## Port prepilot dan pratinjau placeholder — 2026-11-25

Port 8000 di laptop dan 8002 di Wi-Fi `192.168.100.50` kembali aktif setelah pemulihan PostgreSQL. Beranda, login, dan health pada kedua alamat memberi HTTP 200 dari host. [Pemeriksaan port](../.runtime/prepilot-adm/logs/port-check-2026-11-25.json).

Logo dan ilustrasi layanan mendapat pengganti dengan ukuran tetap. Build QA lolos TypeScript, 11 tes frontend, pemeriksaan graph, dan uji aset tertunda atau hilang pada Chromium dan WebKit. Build yang sama tersedia di [preview manual 8096](http://127.0.0.1:8096/) dan QA 8095. Aktivasi build gabungan pada Wi-Fi menunggu migrasi rilis Surat Tugas. [Perilaku dan bukti](25-public-services.md#logo-dan-ilustrasi-saat-dimuat).

## Menu layanan publik dan palet Family Gathering — DEC-061, 2026-11-23

Empat layanan tampil dalam gugus tujuh ikon pada HP dan carousel delapan posisi pada desktop. Area publik memakai palet navy dengan aksen kuning, dan empat PNG korporat melengkapi carousel. Chromium 9 dan WebKit 8 lulus, dengan 1 pemeriksaan sentuh khusus Chromium. Pemulihan kode, dokumentasi, dan build disiapkan serta diuji terpisah. [Verifikasi dan status prepilot](verification-public-redesign-2026-11-23.md).

## Audit UI/UX dan standar Beril — DEC-060, 2026-11-23

Panduan proyek memuat standar UI/UX permanen. Audit QA mencatat delapan temuan dan batas per keluarga halaman. Titik pemulihan dokumentasi memakai SHA-256 dan latihan terpisah. [Audit dan bukti](verification-beril-ui-ux-2026-11-23.md).

## Prepilot kembali aktif — 2026-11-23

Preview lokal port 8000 dan Wi-Fi `192.168.100.50:8002` dinyalakan kembali. Beranda, login, dan health mendapat HTTP 200 pada kedua alamat dari laptop host. [Pemeriksaan sesi](prepilot-adm-runbook.md#sesi-wi-fi-2026-11-23).

## Empat layanan tanpa akun aktif di prepilot — DEC-059, 2026-11-20

Desktop memakai delapan posisi kartu. HP memakai kisi heksagonal yang bisa digeser dan diketuk. Halaman publik mengikuti tinggi layar, dengan gulir di panel formulir panjang. Intro tampil saat muat ulang publik dan memilih Sign In, dengan logo UT, wordmark vertikal, jargon, efek acak, serta bar kemajuan. Login berhasil langsung membuka tujuan. Form identitas menyediakan isi data simulasi dengan NRP `001234`. [Panduan](25-public-services.md) · [Hasil](verification-public-services-2026-11-20.md).

Halaman depan mengikuti referensi dengan susunan kartu perspektif dan gerak seperti pemilihan karakter. Klik kanan memindahkan kartu tengah ke kiri dan kartu kanan ke tengah. Sapuan mengikuti jari, dan Reduce Motion memilih kartu langsung. Build akhir terverifikasi pada 8000/8002 dengan Chromium 6 lulus dan WebKit 5 lulus, 1 tes sentuh khusus Chromium dilewati.

Halaman depan dengan empat kartu geser memakai aset pengguna. Nama dan NRP wajib saat mengajukan, dengan verifikasi email dan akses pengajuan sendiri. Prepilot 8000/8002 memakai email fiktif `@example.test`. Backend 162/2.180, concurrency 11/55, frontend 11, TypeScript, Pint, build, Chromium 3/3, dan WebKit 3/3 lulus. Pengiriman email nyata menunggu HTTPS dan pengirim yang diotorisasi. [Panduan](25-public-services.md) · [Verifikasi dan batas](verification-public-services-2026-11-20.md).

## Port Wi-Fi aktif — 2026-10-26

RUNTIME2026-10-26: Prepilot localhost8000 dan Wi-Fi192.168.100.50:8002 dinyalakan kembali atas permintaan pengguna. PostgreSQL selesai recovery/startup otomatis dan tetap bind127.0.0.1:55432. GET publik health/login localhost dan LAN masing-masing HTTP200, tanpa autentikasi LAN. Tidak mengubah kode/build, akun/password, data transaksi, migrasi, seed/reset, firewall atau benchmark. Akses perangkat lain belum diuji pada sesi ini.

## Jarak portal dan ringkasan surat ADH aktif — DEC-058, 2026-10-23

Padding16/24,jarak panel24/label8/history16,tombol gap12/target44 dan tabel surat adaptif menggantikan1580px. ADH mendapat5surat terbaru; head lain tidak menerima data lintas akun. Secretary prepilot Amanda Regita Fatris; password/ID/hak/data lain dipertahankan setelah backuprestore31counts/15files. [Rencana24](24-spacing-dashboard-plan.md) · [Hasil/batas](verification-spacing-dashboard-2026-10-22.md).

Backend47/609,frontend11/TS/Pint/buildgraph,Chromium2awal+3regresi+1deltarerun danWebKit6 lulus. Preview8000/Wi-Fi50:8002 current,authlocalhost/publicLAN terpisah. Tanpa migrasi/reset/seed/password/benchmark; physical/UAT belum.

## Register surat keluar aktif — DEC-057, 2026-10-22

Form portal mandiri dan penomoran otomatis global per tahun tanggal surat sudah tersedia. Secretary seluruh data+koreksi/batal; ADH seluruh data baca; pengguna lain termasuk head/Superadmin hanya milik sendiri. Legacy/histori/nomor batal tetap, tanpa impor Google. [Rencana23](23-outgoing-letter-register-plan.md) · [Verifikasi](verification-outgoing-letter-register-2026-10-22.md).

Backend157/1965+subset7/258, concurrency11/55, frontend11/TS/Pint/buildgraph lulus. Chromium6+finalmatrix1, WebKit6,336layout/engine lulus. Backuprestore31counts/15files sebelum migrasi000012;10fingerprint tabel tetap. Preview8000/Wi-Fi192.168.100.50:8002 sehat, PG55432/QA8090 loopback. Akun/password tidak reset; UAT/perangkat fisik belum.

## UX seluruh portal aktif — DEC-056, 2026-10-21

Navigasi kelompok dan pintasan per kewenangan, beranda berorientasi pekerjaan/draft3, hierarki visual, ringkasan detail/riwayat berlabel, kembali dengan filter/scroll, dialog/guard, notifikasi, tema tunggal dan tampilkan password diterapkan. Lima temuan fungsional diperbaiki: pagination feedback, flash termakan polling, fokus dialog kondisional/bertingkat Safari, race resize awal dan recovery modul WebKit. [Hasil/batas](verification-portal-ux-2026-10-21.md).

Backend152/1771, concurrency10/50, subset view/preferensi12/195, frontend11/TS/Pint/build+graph lulus. Chromium43 unik dan WebKit41 berlaku lulus melalui run/rerun, dua Chromium-only skip WebKit; final13/13 Chrome dan6/6 WebKit.2.910+540 layout per engine lulus. Preview8000/Wi-Fi192.168.100.50:8002 current; smoke login/logout localhost dan GET publik LAN lulus. PG55432/QA8090 loopback. Tidak migrasi/reset/seed/password/benchmark; physical/UAT/Firefox/Outlook/OS nyata belum. Review smoke gabungan ditolak, diganti localhost-only auth dan GET LAN terpisah yang lulus.

## Port Wi-Fi aktif kembali — 2026-10-21

RUNTIME2026-10-21: office-review -Start -Environment prepilot menyalakan localhost8000 dan Wi-Fi192.168.100.50:8002 atas permintaan pengguna. Health/login publik keduanya HTTP200 setelah recovery otomatis PostgreSQL. Tidak ada perubahan akun/password, seed/reset/migrasi/build. Perangkat lain belum diuji sesi ini.

## Port Wi-Fi aktif kembali — 2026-10-20

Permintaan pengguna dijalankan melalui office-review.ps1 -Start -Environment prepilot. Localhost8000 dan Wi-Fi192.168.100.50:8002 aktif; health/login publik keduanya HTTP200. PostgreSQL55432 tetap loopback. Startup pertama melewati batas waktu saat recovery database; setelah recovery selesai, startup ulang lulus. Tidak ada perubahan kode/build/migrasi/akun/password atau reset data. Akses dari perangkat lain belum diuji sesi ini; gunakan jaringan yang menjangkau laptop host dan biarkan laptop menyala.

## Ukuran teks aktif — 2026-10-19

DEC-055/[rencana21](21-font-size-plan.md): Personalisasi menyediakan Kecil90%/Sedang100%/Besar120%, preview dan radio keyboard. Tersimpan per akun/cookie, login/gate fallbackMedium, API lama mempertahankan font. Tipografi rem seluruh portal, input>=16 dan modal/header/draft/scroll tetap. TS/frontend11/build/Pint, backend150/1720, Chromium8/8+final3/3; WebKit7skenario berlaku+1regresi melalui rerun lulus, nativeChrome-only1skip.2910layout/engine lulus. [Bukti/batas](verification-font-size-2026-10-19.md).

Backuprestore sebelum migrasi31counts/15hash lulus; migrasi additive000011 dan17legacydigests terjaga. Prepilot8000/Wi-Fi192.168.100.136:8002 aktif/buildfinal; PG55432/QA8090loopback. Akun/password/data tidak reset, preferensi aktif tidak diubah oleh smoke. Physical/UAT/Firefox belum; DEC-050/054 tetap.

## Port prepilot aktif kembali — 2026-10-19

Atas permintaan pengguna, office-review.ps1 -Start -Environment prepilot menyalakan localhost8000 dan Wi-Fi192.168.100.50:8002 dengan PostgreSQL55432 tetap loopback. Health/login publik keduaalamat HTTP200. Startup menunggu recovery otomatis PostgreSQL dan kesiapan web; pemeriksaan awal sempat connection refused sebelum readiness akhir lulus. Tidak ada perubahan kode/build/akun/password/data, seed/migrasi/firewall/ExecutionPolicy/QA LAN/benchmark. DEC-054 tetap. Akses perangkat kantor lain belum diuji sesi ini; laptop host perlu menyala dan peserta berada pada jaringan yang dapat menjangkaunya.

## Akses Wi-Fi kantor dinyalakan kembali — 2026-10-16

Atas permintaan pengguna, office-review.ps1 -Start -Environment prepilot menyalakan runtime yang sudah ada pada localhost8000 dan Wi-Fi192.168.100.50:8002. Health/login publik keduanya HTTP200; PostgreSQL55432 tetap127.0.0.1, tidak ada listener QA LAN. PostgreSQL menyelesaikan recovery otomatis setelah shutdown sebelumnya sebelum health lulus. Akun/password DEC-054, hak akses dan data tidak diubah; tidak ada seed/migrasi/build/firewall/ExecutionPolicy/benchmark. Pengujian dari HP/laptop kantor lain belum dilakukan sesi ini. URL peserta http://192.168.100.50:8002/login; laptop host perlu menyala dan peserta pada jaringan yang dapat menjangkaunya.

## Password seluruh fixture prepilot diseragamkan — 2026-10-16

Atas permintaan eksplisit pengguna,26akun berakhiran .demo/.prepilot pada ut_portal_prepilot_adm kini memakai password bersama yang diminta, termasuk Superadmin/Developer. Nilai hanya pada konfigurasi/katalog ignored. Permintaan mengganti password saat login dinonaktifkan khusus fixture lokal ini; sesi lama/remember token dicabut. Hak akses, identitas dan digest16tabel transaksi/feedback/register/pos tetap. Backup terenkripsi sebelum perubahan tersedia. Verifikasi26hash dan login/logout localhost ADH/IT Officer/Superadmin/Developer lulus tanpa redirect ganti password. Demo lama/QA/password policy akun riil tidak berubah; tidak ada seed/migrasi/build/restart atau login HTTP LAN. Lihat DEC-054; jangan mengulang perubahan tanpa permintaan baru.

## DEC-053 aktif pada prepilot — 2026-10-16

Feed notifikasi bersama/toast, laptop opt-in, antrean/template email, register PostgreSQL dan pos perangkat/PIN/proof/ledger tersedia; holder tidak dapat dipakai pada alur baru. Konflik koreksi surat dua tab mempertahankan isian. Backend147/1657 + concurrency10/50, frontend11/TS/Pint/build, Chromium7/7 dan WebKit6/6 serta rerun surat1/1 tiap engine lulus. [Hasil lengkap dan batas](verification-notifications-letters-gate-2026-10-16.md).

Prepilot8000 dan LAN192.168.100.186:8002 aktif/currentbuild,35shared; PG55432/QA8090 loopback. Backup/restore terpisah31tabel/15hash cocok;16tabel legacy terjaga. Tidak reset akun/password/data. Demo lama tidak dimigrasi; guard mencegah runtime tidak kompatibel. Email nyata masih nonaktif/App Password belum ada. Posisi/petugas/perangkat prepilot belum diprovisikan, pos operasional menunggu TLS/SOP/tes fisik. OS/Outlook/physical/UAT belum, performa tetap ditunda DEC-050.

## Port prepilot diaktifkan kembali — 2026-10-15

Atas permintaan pengguna, skrip office-review menyalakan lingkungan prepilot pada localhost8000 dan Wi-Fi192.168.100.50:8002. Health/login keduanya200 dan memakai build terkini; PostgreSQL55432 tetap loopback. Tidak mengubah kode/build/data/akun/password, seed/migrasi, firewall atau listener QA. Koneksi HP/laptop lain belum diverifikasi sesi ini. [Runbook](prepilot-adm-runbook.md).

## Feedback ringkas dan responsif — 2026-10-14

[DEC-052](decisions.md)/FB-002: wrap/padding daftar/form dibenahi, pencarian dihapus dari UI, dropdown modul disediakan, isian langkah/aktual/skenario dihapus, harapan tetap dan status tujuh warna. Metadata lama tetap tersimpan. TS/frontend11/Pint/build, backend13/219 + concurrency2/10, Chromium4/4 dan WebKit4/4 (180kombinasi layout masing-masing) lulus; build akhir/teks panjang/wheel ditinjau di kedua engine. Preview8000/8002 kembali aktif dan menyajikan build terbaru. [Hasil/batas](verification-feedback-refinement-2026-10-14.md). Tidak ada reset akun/data atau benchmark; physical/UAT belum.

## Kredensial peserta prepilot diperbarui — 2026-10-14

Atas permintaan eksplisit pengguna, password bersama 24 akun peserta prepilot (23 `.demo` dan PIC pengganti) diperbarui; nilai hanya pada konfigurasi/katalog ignored. Sesi lama dicabut, seluruh hash terverifikasi, login ADH/beranda/logout pada 8000 dan Wi-Fi8002 lulus. Akun sistem, demo lama, QA dan transaksi tetap. Lihat [DEC-051](decisions.md). Jangan mengulang perubahan pada sesi berikutnya.

## Prepilot ADM aktif — 2026-10-14

Feedback & Bug, dua role sistem, data persisten terpisah, panduan delapan role dan backup–restore tersedia. Backend130/1449 + concurrency7/35, frontend11, Pint/TypeScript/build lulus; 108 skenario browser unik melalui suite/rerun lulus, termasuk matrix2.176 layout per engine. Lima bug audit diperbaiki/Ready for Test; PP-PERF-001 tetap Backlog. Pengguna meminta stop fokus performa karena limit; jangan melanjutkan benchmark/optimasi tanpa permintaan baru.

8000 dan Wi-Fi192.168.100.50:8002 aktif pada prepilot; PG55432/QA8090 tetap loopback. Restore final6feedback/1comment/22events, referensi/hash/digest/hak sistem cocok. 159 tugas manusia not_run; physical/UAT belum. [Hasil dan batas](verification-adm-prepilot-2026-10-14.md), [panduan](prepilot-adm-simulation-guide.md), [runbook](prepilot-adm-runbook.md). Demo lama tidak direset.

# Status aktual

## Prepilot dibuka untuk laptop lain — 2026-10-12

Atas permintaan pengguna saat audit berlangsung, localhost8000 dan Wi-Fi192.168.100.50:8002 telah dialihkan ke ut_portal_prepilot_adm. Bootstrap rerun mempertahankan data/akun; backup/restore prepilot sebelum peralihan lulus. Inti backend130/1449, concurrency7/35, frontend11/TS/build lulus. Fullbrowser83menghasilkan81pass/2fixturepasswordshort; duafailed telah rerun2/2lulus padaQAbaru credentialindependen. Matrix tambahan/WebKit/load/restorefeedbackfinal masih berlangsung; bukan klaim auditfinal/UAT selesai. Demo ut_portal tetap tersedia melalui pemilihan lingkungan; DBloopback. [Runbook](prepilot-adm-runbook.md).

## Prepilot ADM/Feedback DEC-049 — implementasi berlangsung, 2026-10-12

[rencana19](19-adm-prepilot-plan.md) disetujui; role sistem/feedback/runtime sedang dibangun. Tes awal feedback11/11/177 dan ADM40/40/336 lulus; DB/folder prepilot terpisah+restore6file awal lulus. Fullregresi/browser/load/peralihan8000/8002 belum selesai; belum mengklaim siap. [Runbook](prepilot-adm-runbook.md).

## Akses Wi-Fi dinyalakan kembali — 2026-10-12

Atas permintaan pengguna, office-review.ps1 -Start menyalakan runtime dan listener192.168.100.50:8002. Health/login8000 dan8002HTTP200; DB55432 tetap127.0.0.1. Tidak ada perubahan kode/build/akun/password/seed/migrasi/firewall atau listener QA. Keterjangkauan dari HP sesi ini belum diuji; [runbook](private-review-hosting-proposal.md).

## Localhost dipulihkan untuk Chrome — 2026-10-10

Pengguna melaporkan localhost tidak bisa dibuka di Chrome. Pemeriksaan awal8000connection refused dan tidak ada listener8000/55432. dev.ps1 menyalakan kembali PostgreSQL/preview/worker/scheduler; health/login8000HTTP200, bindingweb8000+DB55432loopback. Chrome tidak tersedia pada konektor browser sehingga tampilan Chrome langsung belum diverifikasi. Tidak menyalakan LAN/QA listener, tidak mengubah kode/build/data/password/migrasi/firewall.

## Port Wi-Fi dinyalakan kembali — 2026-10-09

Permintaan pengguna menyalakan kembali port dipenuhi memakai scripts/office-review.ps1 -Start. Preview8000 dan webWi-Fi192.168.100.50:8002 listening; health/login keduanya200. PostgreSQL55432 tetap127.0.0.1; worker/scheduler lokal dinyalakan melalui dev.ps1. Tidak ada perubahan kode aplikasi/build/akun/password/reset/seed/migrasi/firewall atau listener QA. Akses dari HP setelah restart ini belum diverifikasi; [runbook](private-review-hosting-proposal.md).

## Koreksi modal Safari setelah screenshot — 2026-10-08

Body modal masih terjepit di iPhone meski lebar sudah benar. Basis flex0% diganti auto agar isi menentukan tinggi dan tetap dapat di-scroll saat ruang berkurang; fokus pemicu pointer Safari diperbaiki. Typecheck11frontendbuild, WebKit1/1 dan Chromium3/3 (termasuk matrix52modal/scrollwheel) lulus; gambar WebKit ditinjau. Preview8000/8002 memakai build baru; akun/data/backend tidak berubah. WebKit portable kini tersedia, tetapi uji ulang iPhone fisik masih pending dan baseline WebKit terbaru tidak mereproduksi collapse versi perangkat. [Rincian koreksi](verification-phone-feedback-2026-10-08.md#koreksi-tinggi-isi-modal-safari--2026-10-08-setelah-feedback-gambar).

## Feedback HP, kendaraan dan tiket/PIC — 2026-10-08

DEC-048/[rencana18](18-phone-feedback-plan.md) diterapkan dan diverifikasi teknis: modal dipindahkan ke body dan mengikuti viewport; UUID fallback HTTP/kunci kendaraan stabil; foto hasil IT opsional; error server terlihat, timeout/retry/klik ganda/guard draft ditangani; PIC sama no-op dan penggantian punya riwayat berbeda. Typecheck/11frontend/build,53backend589assertions, browser feedback8/8 dan regresi7/7 lulus dalam dua run akhir. Preview8000/8002 menyajikan build akhir, PostgreSQL tetap loopback. Tidak ada migrasi/reset/reseed/password/perubahan firewall/deployment. Peninjauan otomatis menolak listener QA Wi-Fi tambahan; tes HTTP tidak aman memakai hostname QA yang dipetakan ke loopback. WebKit/Firefox tidak tersedia dan uji iPhone fisik setelah perubahan masih pending. [Bukti dan batas](verification-phone-feedback-2026-10-08.md).

## IT-001 jenis perangkat tiket IT — 2026-10-08

DEC-047 diterapkan: formulir tiket IT memakai pilihan jenis perangkat + isian Lainnya; relasi aset dihapus dari pengajuan baru. Detail, draft, validasi backend dan terjemahan diperbarui. Migrasi additive000007 diterapkan pada DB tes, QA browser terisolasi, dan preview lokal setelah backup terenkripsi `.runtime/ui-ux-backup-1791442579759` lolos roundtrip. Akun/data demo tidak direset. Typecheck,10tesfrontend,build,42tes Portal/Draft (435assertions), tes fokus IT20assertions, browser QA1/1 final serta regresi draft3/3 lulus. Percobaan browser awal gagal karena QA8090 mati; sesudah dinyalakan, percobaan berikutnya mengungkap guard draft saat kirim cepat dan diperbaiki sebelum rerun lulus. Preview8000/8002 health ok; DB tetap loopback. Uji HP fisik pengguna masih menunggu feedback. [Catatan verifikasi](06-delivery-and-tests.md).

## Port Wi-Fi dibuka kembali — 2026-10-08

Atas permintaan pengguna, listener web port8002 pada IPv4 Wi-Fi `192.168.100.50` dinyalakan kembali dengan `scripts/office-review.ps1 -Start`. Listener terkonfirmasi; health melalui alamat Wi-Fi ok, PostgreSQL tetap loopback. Port lokal8000 tetap aktif. Windows Firewall sebelumnya menolak penambahan rule tanpa hak admin; keterjangkauan HP belum terverifikasi. URL sementara dan penutupan kembali mengikuti [catatan review](private-review-hosting-proposal.md).

## Port Wi-Fi ditutup — 2026-10-08

Atas permintaan pengguna, listener web sementara port8002 dihentikan. Pemeriksaan socket: port8002 tidak listening; preview lokal port8000 masih listening dan health HTTP200. Tidak ada aturan firewall yang perlu dicabut karena pembuatannya sebelumnya ditolak Windows. Koneksi HP belum terverifikasi; [catatan percobaan](private-review-hosting-proposal.md).

## Percobaan akses HP lewat Wi-Fi — 2026-10-08

Atas permintaan pengguna, portal lokal serta listener web sementara port8002 pada IPv4 Wi-Fi laptop telah dinyalakan dengan [skrip sesi kantor](../scripts/office-review.ps1). Login dan empat aset lewat IP Wi-Fi HTTP200; DB tetap loopback55432. Profil jaringan Public; penambahan aturan firewall dibatasi subnet ditolak Windows (`Access is denied`, perlu admin). Tes dari HP masih menunggu hasil; jangan klaim koneksi lintas perangkat berhasil. Listener masih aktif untuk percobaan ini dan dapat dihentikan dengan `scripts/office-review.ps1 -Stop`. [Catatan](private-review-hosting-proposal.md).

## Uji coba kantor memakai laptop pribadi — 2026-10-07

Pengguna menetapkan sesi di kantor selama jam kerja, peserta pada Wi-Fi kantor, host laptop pribadi. Kebutuhan akses luar kantor/24 jam dan hosting bulan ini gugur. [Catatan runbook](private-review-hosting-proposal.md): dev server kini loopback saja; hari-H web perlu bind IP laptop, DB tetap loopback, lalu tes dari HP kedua untuk firewall/isolasi Wi-Fi. Belum ada LAN listener atau firewall yang dibuka dan belum ada tes lintas perangkat.

## Pembatasan PC kantor untuk review — 2026-10-07

PC kantor dikelola HO dan tidak dapat dipasangi aplikasi tambahan. Opsi host/tunnel pada PC kantor gugur. Alternatif dalam [usulan hosting review](private-review-hosting-proposal.md): infrastruktur existing yang dikelola IT/HO, trial cloud terbatas untuk review singkat, atau laptop pribadi dengan batas availability. Browser peserta tidak memerlukan instalasi. Belum ada keputusan/tes deployment.

## Batas anggaran review — 2026-10-07

Peserta perlu dapat mencoba kapan saja. Pengguna menyatakan anggaran bulan ini hanya Codex dan hosting berbayar baru bulan depan. Usulan Railway ditunda; alternatif sementara komputer yang tersedia, menyala terus dan akses jarak jauh terbatas masih menunggu ketersediaan host/domain. Trial Railway terbatas kredit/durasi, belum terbukti cukup. [Catatan terbaru](private-review-hosting-proposal.md). Pemeriksaan dokumentasi harga/prasyarat saja; tidak ada deployment, pembelian, perubahan aplikasi/akun atau tes layanan.

## Diskusi uji coba privat — 2026-10-07

Pengguna mempertimbangkan evaluasi ADH/IT Officer/AR Officer minggu depan. [Usulan hosting review](private-review-hosting-proposal.md): staging terpisah dengan akses peserta terbatas, Railway kandidat sesuai stack; Vercel memerlukan adaptasi tambahan. Ini usulan, bukan persetujuan vendor/deployment atau aktivasi operasional. Jaringan akses peserta belum diketahui; Q-006–009 tetap terbuka. Pemeriksaan kode/dokumentasi vendor saja, tanpa perubahan aplikasi/akun/runtime atau pengujian hosting.

## Kredensial demo lokal diperbarui — 2026-10-07

Pengguna secara eksplisit meminta penggantian password bersama akun demo pada preview Windows8000. Seluruh23akun `.demo` yang sudah ada diperbarui terarah,23hash terverifikasi, katalog ignored `.runtime/demo-credentials.txt` diperbarui tanpa menyalin password ke dokumentasi/Git. Sesi lama dicabut dan remember token dikosongkan. Login baru IT Officer ke Beranda lulus; sesi verifikasi ditutup. ID/nama/role/hak/flag akun dan data operasional dipertahankan. Runtime QA8090 serta container8080 tidak diubah. Ini DEC-046, bukan izin mengulang seed/reset akun pada sesi selanjutnya.


## Layout adaptif17 — 2026-10-07

[Rencana17](17-adaptive-layout-plan.md)/DEC-045 selesai implementasi/verifikasi teknis Windows. Grid mengikuti lebar konten, geometry shell terpusat, header diukur aktual dan mengikuti scroll pada layar pendek. Safe area/dvh/fallback, bottom nav saat mengetik dan dialog visual viewport diperkuat. Metadata kartu dan deskripsi editorial panjang memakai ringkasan/disclosure; bukti/status/alasan operasional tetap terlihat.

TypeScript/10frontend/build dan8backendpreferensi/100assertions lulus. 22browser unik via run8=7pass/1fixturewrongrole + regresi16/16 + targeted3=2pass/1timingpredicate + zoomrerun1/1; matrix60shell+12landscape dan234pagefamilysampel, login30width/theme. [Bukti/batas](verification-adaptive-layout-2026-10-07.md). Preview8000 sehat/melayani build17. Firefox/WebKit/perangkat fisik/nativekeyboard/safearea/zoom/manualaccessibility pending; container8080 tetapbuild15. Tidak ada perubahan master/akun/data/histori demo aktif, migrasi atau deployment eksternal.


## Header16 dan Personalisasi — 2026-10-07

[Rencana16](16-header-branding-personalization-plan.md)/DEC-044 selesai implementasi/verifikasi teknis Windows. Logo mengikuti keadaan sidebar; header HP memakai ikon UT bulat serta identitas lengkap. Label cabang sidebar/login konsisten, gap notifikasi/akun12px, tema/bahasa hanya Personalisasi. [Bukti dan batas](verification-header-branding-2026-10-07.md).

TypeScript/10frontend/build dan backend preferensi8/100 lulus.18browser unik melalui run13=12pass/1predicate tes salah + affected6/6 + finalshell1/1; matrix8ukuran ×2tema ×2bahasa lulus. Draft tersimpan dipulihkan melalui Beranda, leave guard/Back/rapidtheme/wheel tetap lulus. Windows8000 melayani build16; container8080 masih build15. Tidak mengubah akun/data/histori aplikasi. Physicaldevice/manualaccessibility dan gate pilot tetap pending.

## Audit scroll wheel daftar desktop — 2026-10-07

Masukan pengguna: beberapa halaman tidak merespons roda mouse. Pada daftar desktop berbasis `ResponsiveRecords`, pembungkus tabel memakai `overscroll-behavior:contain` di kedua sumbu sehingga scroll vertikal dari tabel tidak diteruskan ke halaman. Aturan kini menahan scroll horizontal saja dan membiarkan scroll vertikal berlanjut ke halaman. Tidak ada perubahan data, akses, atau alur bisnis.

Uji browser Chrome pada runtime terisolasi 8090 memverifikasi roda mouse di atas tabel tiket tim, aset kelola, dan pengguna setelah perbaikan (1 skenario/3 halaman lulus). TypeScript, 10 tes frontend, dan build lulus. Preview 8000 sehat (HTTP 200) serta melayani CSS baru. Uji ini hanya mencakup Chrome desktop lokal; umpan balik pengguna pada perangkatnya tetap berguna untuk menemukan area lain.

## Rencana15 — verifikasi teknis lokal final, 2026-10-07

Pengguna mengizinkan lanjut PQ-008 setelah jeda05. PQ-001–007 tersedia; pemeriksaan otomatis/build/browser/load/restore dan handoff PQ-008 selesai **dengan batas**, bukan aktivasi pilot. [Laporan aktual](verification-pilot-quality-2026-10-07.md), [rencana15](15-pilot-quality-plan.md), [prompt akun baru](continue-ui-ux-prompt.txt).

- Backend PostgreSQL70/817, concurrency5/25, frontend10, Pint/TypeScript/build Windows dan image Linux lulus.
- Windows24unik melalui23/24 + rerun1/1; final affected8/8 dan recovery4/4. Container49unik melalui47/49 + affected5/5; bukan satu clean49/49. Fixture QA dan selector notifikasi diperbaiki; scroll retry cepat dipulihkan melalui remembered history.
- Lab48sampel per runtime lulus: Windows LCP580ms/CLS0, container124ms/CLS0.000324. Boot indikator fixed/input preferensi16px; batas lab, bukan native zoom/physicaldevice.
- Load container20role/329request/7upload/0unexpectedfailure/p95325ms. Consent key unit tidak lagi diterjemahkan; HTTP Inggris + penolakan key terjemahan diuji. Load Windows05 selesai tetapi p956299ms tidak memenuhi target1detik.
- Restore terpisah Windows52foto/2184ms, container34foto/20detik; counts/digests/hash serta migrasi000006/dua heartbeat/metadata diagnostik cocok. Akun23 dan histori demo aktif cocok dengan snapshot setelah aktivasi; tidak reset/reseed/rename/password change.
- Docker socket runtime dipulihkan reversibel tanpa factory reset/volume deletion; kedua runtime8000/8080 health+diagnostik sehat. Folder aktif sekarang D:\cryo_unitedtractors\untr-web-project.
- 12usability/24UAT nyata tetap not_run; perangkat fisik/manual accessibility/Safari/Firefox, data/SOP/hosting/TLS/off-server/restore staging dan hosted CI tetap pending. Tidak ada deployment/pembelian/commit/push.

## Riwayat rencana15 — snapshot belum final, 2026-10-05

[Rencana kualitas pilot](15-pilot-quality-plan.md) disetujui. PQ-001–007 telah diimplementasikan; PQ-008 sedang diverifikasi. Backend 69 tes/808 assertions dan concurrency 5/25 lulus; frontend 10 tes, TypeScript dan build Windows lulus. Browser, beban representatif dan build container final masih berlangsung, sehingga belum dinyatakan selesai.

Sesi dicabut sesuai perubahan password/reset/penonaktifan; alasan dan dampak wajib, audit atomik. Daftar dan pusat notifikasi memakai pagination; stock taking memiliki halaman detail dengan denominator sesuai akses. Kesiapan data mengikuti kewenangan. Security menangani offline/timeout dan pemulihan. Diagnostik Windows/container menyatakan sehat setelah heartbeat worker diperbarui.

Migrasi `000006` sudah diterapkan pada Windows dan container lokal setelah backup/restore terpisah berhasil. Akun demo aktif tetap 23; tidak di-reset, di-seed ulang, atau diganti passwordnya. Browser memakai database `ut_portal_browser_*` dan storage/volume khusus pada 8090/8091. Perbaikan browser juga mencakup filter kosong dan identitas komponen Inertia agar respons validasi mempertahankan isian.

## Pembaruan katalog akun testing — 2026-10-04

File lokal `.runtime/demo-credentials.txt` kini mencakup 23 akun dan 23 jabatan, nama aktif (termasuk Irawan/Ega/Kukuh), status, tim, kewenangan dan jumlah kendaraan dengan penunjukan approver/pengganti. Password demo cocok pada seluruh 23 hash akun; tidak ada reset/perubahan akun atau password. File tetap diabaikan Git. Skrip ekspor `scripts/export-demo-credentials.php` lulus lint/format; password tidak dicatat dalam dokumentasi.

## Update14 terbaru — 2026-10-04

**Header HP ringkas, Settings/Personalisasi dan filter showcase selesai diimplementasikan dan diverifikasi secara teknis pada dua runtime lokal.** [Rencana14](14-mobile-simplicity-plan.md), [laporan aktual](verification-mobile-simplicity-2026-10-04.md), [prompt akun baru](continue-ui-ux-prompt.txt).

- Di bawah760px: header satu baris64px; nama/avatar membuka dialog akun, jabatan bold dan tema/bahasa cepat. Settings berisi tema manual/ikuti perangkat/bahasa; profil tetap lokasi/password. Notifikasi HP melalui navigasi bawah. Tablet/desktop kontrol langsung.
- Showcase lebih ringkas: search tetap terlihat, filter lanjutan melalui tombol dengan jumlah/summary/reset. Filter dan isian tetap terjaga.
- Backend58/647, concurrency5/25, frontend9, Pint/TypeScript/build Windows/container lulus. Windows43unik melalui42/43 + rerun1/1; container43/43 satu run; final affected4/4 per runtime lulus. Bukan klaim satu clean43/43 Windows.
- Restore Windows51files/6showcase/3files/32drafts/4draftphotos1324ms cocok counts/digests/hash. Empat draft lama yang terbukti milik tes dihapus terarah setelah backup; enam lain dipertahankan. Tes berikutnya membersihkan hanya ID draft yang dibuatnya sendiri.
- Health8000/8080 ok; image final tercatat dalam laporan. Tidak ada migrasi/reset/reseed atau update nama/role/password pada UI14.
- Selanjutnya feedback pengguna dan12usability/24UAT nyata, perangkat fisik/manual accessibility serta gate data/SOP/hosting/off-server. Masih pending, bukan siap pilot.

## Riwayat Update13 — 2026-10-03

**Layout adaptif dan showcase selesai diimplementasikan dan diverifikasi secara teknis di Windows serta container lokal.** [Rencana13](13-responsive-showcase-plan.md), [laporan aktual](verification-responsive-showcase-2026-10-03.md), [prompt akun baru](continue-ui-ux-prompt.txt).

- Sidebar desktop hide penuh/persist per akun, drawer HP/tablet dan header identitas kanan atas dengan jabatan bold.
- Daftar memakai kartu berlabel saat content width<760px; status/tahap/history jelas. Beranda/katalog showcase lintas departemen, editorial draft/publish/withdraw oleh manage_information, lampiran privat.
- Nama fixture Irawan/Ega/Kukuh telah diterapkan terarah kedua runtime setelah backup; password/ID/hak/relasi/history dipertahankan. Contoh showcase tetap fiktif development.
- Backend58/647, concurrency5/25, frontend9, style/typecheck/build Windows/Linux pass.40 skenario browser unik per runtime terverifikasi melalui suite/rerun: Windows39/40 lalu affected5/5; container39/40 lalu isolated1/1. Kegagalan awal dan batas dicatat, bukan klaim full40/40 satu run.
- Matrix8ukuran ×ID/EN ×light/dark ×7modul lulus. Restore Windows47files/3showcase2511ms; container29files/1showcase16s, counts/digests/hash cocok. Snapshot DB/folder terpisah.
- Berikutnya:12usability/24UAT dengan pegawai nyata, perangkat fisik/manual accessibility dan persiapan data/SOP/hosting/operator/off-server. Semuanya tetap pending; tidak otomatis siap pilot. Tidak ada deployment eksternal/langganan/remote Git.

## Riwayat snapshot rencana11

Bagian di bawah menyimpan hasil tahap sebelumnya. Angka/versi terbaru mengikuti Update14 dan laporan14 di atas.

Diperbarui 2026-10-03, Asia/Jakarta. **Upgrade kualitas UX rencana 11 selesai diimplementasikan dan diverifikasi secara teknis di lingkungan lokal.** Usability pegawai dan aktivasi pilot organisasi belum dilakukan.

## Baca dan lokasi

Seluruh proyek: D:\cryo_unitedtractors\web-project. [AGENTS](../AGENTS.md) → [README](../README.md) → status → [keputusan](decisions.md)/[pertanyaan](open-questions.md) → [rencana 11](11-ux-quality-plan.md) → [bukti terbaru](verification-ux-quality-2026-10-03.md). [Prompt akun baru](continue-ui-ux-prompt.txt) mengikuti snapshot ini.

Windows http://127.0.0.1:8000, PostgreSQL lokal 55432. Container lokal terpisah http://127.0.0.1:8080, project ut-palembang-verification; kini memuat rencana 11. Kedua health check lulus. Runtime, credentials, backup/key dan snapshot build di .runtime/.env, diabaikan Git; jangan mencetak secrets.

## Tersedia

Modul tahap 0–3 tetap tersedia: login/23 jabatan/kewenangan, profil/admin/tim, kendaraan/P2H/approval/Security, temuan dan tiket sampai verifikasi pelapor, aset/alokasi/mitra/PIC UT/stock taking, informasi manual, broadcast, notifikasi dan dashboard. Nomor surat masih prototipe fiktif.

UI baru: switch ON gelap/OFF terang, Follow device di profil, ID/EN tanpa kehilangan isian; token/ukuran/fokus/hover/busy/reduced motion bersama. Beranda prioritas maksimal tiga ringkasan, Services, navigasi desktop terkelompok dan bottom navigation HP. Tidak ada welcome popup; bell/dialog keputusan/foto di tengah, notifikasi langsung ke tujuan, read sesudah tujuan berhasil dirender. Non-head tanpa ruang departemen, head membaca lintas departemen pada kartu redup.

Form kendaraan bertahap, error inline/summary/fokus dan hitungan kelengkapan tanpa jawaban otomatis. Pembuatan kasus dan editor panjang aset/kendaraan/akun/tim/stock taking/informasi memakai halaman penuh. Foto asli, kamera/galeri, preview/hapus, progress/retry dan viewer keyboard. Filter/pagination tetap server-side; kartu daftar HP, Security koneksi/waktu, dashboard link tindakan.

Draft privat server untuk kendaraan baru/refresh, temuan/tiket dan hasil pekerjaan: owner/revision, maksimal10 aktif,7hari tidak aktif, autosave/status/waktu, konflik tab load/copy, konsumsi atomik dan retry idempotent. WIB/versi kendaraan berubah → tujuan/catatan dipertahankan tetapi pemeriksaan/kebugaran/foto/consent baru. Consent tidak pernah dipulihkan tercentang. Leave guard hanya data/upload belum aman, termasuk Back/Forward. Kegagalan memuat aplikasi/halaman atau navigasi memiliki pesan dan retry. POST yang hasilnya belum diketahui tidak diulang otomatis; retry draft setelah respons commit hilang terbukti menghasilkan satu laporan.

Aturan bisnis tidak berubah: tanggung jawab saat approval/holder auto, pending/rejected bukan pemeriksaan sah, histori tidak ditimpa, temuan/tiket hanya close sesudah pelapor menerima, konflik aset memerlukan IT. Original evidence terlindungi dari rollback bersarang maupun kegagalan callback sesudah commit.

## Verifikasi terbaru — rencana 11

- Backend PostgreSQL51/515 assertions; concurrency5/25; frontend8; format, TypeScript dan build lulus.
- Windows28 skenario unik diverifikasi melalui suite dan rerun. Run23 menghasilkan22 pass + satu kegagalan Chrome ERR_NO_BUFFER_SPACE saat memuat chunk di tab kedua; konflik tab lulus rerun. Empat tes final recovery/notifikasi/conflict lulus, plus reflow320px. Dua tes tambahan editor informasi/return filters-scroll serta satu response-loss/idempotency juga lulus. Bukan klaim satu run28/28 Windows.
- Linux/FPM/Nginx: run awal24/24 pass. Run final27 menghasilkan26pass/1Chrome ERR_NO_BUFFER_SPACE pada initial UI chunk, role rerun pass; satu tes tambahan lost-response retry pass. Seluruh28 skenario unik terverifikasi melalui suite/rerun, bukan satu run28/28.
- Light/dark × ID/EN, HP/tablet/desktop, keyboard/fokus/dialog, sampel kontras, reduced motion, draft closure/photo/conflict/offline/upload retry, notification read failure, consent dan bisnis diuji.
- Beban container20 sesi/240 request/0 error; p95 359ms, max403ms. Bukan SLA server tujuan.
- Restore container age:19 foto termasuk1foto draft aktif,5draft pada snapshot, counts/draft/history/preferences digest cocok,15detik. Fixture khusus draft backup dihapus setelah verifikasi.
- Restore Windows:37 foto termasuk3foto draft,18draft pada snapshot, counts/digests cocok,1843ms. DB/folder restore terpisah; tidak menimpa aplikasi.
- Migrasi000004 diterapkan Windows dan container setelah backup, tidak reset/seed. Hash histori container sebelum/sesudah migrasi sama. [Laporan lengkap](verification-ux-quality-2026-10-03.md).

Build Docker langsung sempat macet saat transfer context host. Jalur source-only yang berhasil dapat diulang melalui scripts/prepare-container-context.mjs dan override .runtime/compose.ux-build.yaml. Tidak menyertakan secrets/runtime/upload/cache. Lihat [operasional](07-operations.md).

## Data dan batas

Fixture tetap fiktif dengan nama realistis dan penanda development login/profil; ID .demo dipertahankan. Updater84 fixture rencana09 telah selesai sebelumnya; jangan diulang/reseed. Seluruh sumber DOCX/gambar, keputusan, charter dan histori kerja tetap ada. Tidak ada skill/delegasi, remote Git, commit/push, pembelian atau deployment eksternal.

Development mengikuti DEC-024: Codex US$20 dahulu, lainnya lokal. [Charter copy](project-charter-copy.txt) Inggris/ringkas, background kontekstual, KPI terpisah dari Target; bukan pengesahan anggaran/jadwal/tanda tangan. Instagram belum diimplementasikan.

## Langkah berikutnya

1. UXQ-006: lakukan sesi usability pegawai staff, IT Officer, approver, Security, head dan BM. [Panduan](12-usability-validation.md) serta [lembar pencatatan](pilot/usability-sessions.csv) tersedia; seluruh12 tugas not_run. Jangan mengisi hasil rekaan.
2. Q-001..005: master pegawai, kendaraan/holder/approver, tim/PIC, aset/mitra dan pelatihan asli.
3. Q-014: pengesahan P2H/fitness/consent/matriks bahaya/SOP; penahanan issue konservatif belum SOP pengecualian resmi.
4. Q-006..009: server/lokasi data/domain/HTTPS/operator/repository/runner/off-server backup. Kapasitas server tujuan, restore staging, jadwal/retensi dan RPO24jam/RTO8jam belum dibuktikan.
5. [Paket pilot](10-pilot-readiness.md):24 UAT tetap not_run; jangan samakan tes otomatis dengan hasil pegawai. Q-015 charter dan Q-016 Instagram belum lengkap. Surat resmi, Sparepart/Service, SSO dan repair/towing menunggu kebutuhan.

Rencana09 dan implementasi teknis11 tidak perlu dikerjakan ulang. Jika pengguna memberi feedback, perbaiki sesuai temuan dan ulangi pemeriksaan yang terdampak; perbarui plan/status/worklog/prompt.

## Implementasi DEC-053 dimulai — 2026-10-15

Rencana20 notifikasi/email/laptop, register PostgreSQL, holder keluar layanan, pos perangkat/PIN/ledger sedang diimplementasikan. Schema additive dan komponen awal tersedia; belum ada klaim verifikasi/aktivasi. Pengiriman email nyata menunggu App Password lokal. [Rencana](20-notifications-letters-gate-plan.md). Data/akun/password aktif belum diubah, benchmark tetap berhenti.


## ST-001 DEC-062 - 2026-11-25

Pengajuan Surat Tugas V4 diimplementasikan dan diverifikasi di QA dengan data fiktif. Migrasi 000014, persetujuan berurutan, scheduler hibrida, formulir A6, pemrosesan eksternal dan konfirmasi kas keluar telah diuji. Aktivasi memerlukan master dan penugasan asli, kalender kerja, pengirim HTTPS, serta UAT dan uji cetak. [Panduan](26-pengajuan-surat-tugas.md) · [Verifikasi](verification-surat-tugas-2026-11-25.md)
