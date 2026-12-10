# Draf Project Charter — UT Cabang Palembang

Tanggal penyusunan: 2 Oktober 2026. Status: usulan untuk ditinjau, belum disahkan.
Sumber: [Usulan Awal, 24 September 2026](sources/proposal-adm-instagram-original.md), [salinan DOCX](sources/proposal-adm-instagram-v1.docx), serta keputusan pengguna DEC-024 tentang development lokal dengan Codex dahulu.

## PROJECT NAME
Pengembangan Portal ADM dan Otomasi Respons Instagram — UT Cabang Palembang

Nama aplikasi portal tetap **Portal Operasional Internal UT Palembang**. Nama charter mencakup kedua pekerjaan dalam proposal; tidak mengganti nama aplikasi.

## BACKGROUND
UT Cabang Palembang membutuhkan sarana kerja digital terpadu untuk fungsi ADM, khususnya pemantauan pemakaian kendaraan, penanganan temuan, layanan IT, dan ringkasan operasional bagi ADH. Proposal juga mengidentifikasi kesulitan merespons pertanyaan Instagram tentang informasi umum, harga, dan stok. Proyek memetakan proses kerja, membangun portal bertahap, serta menyiapkan respons FAQ dan pengalihan pertanyaan bisnis kepada sales resmi.

Tidak mengklaim seluruh proses saat ini manual atau menyebut angka keterlambatan yang belum diukur.

## OBJECTIVES
1. Menyatukan pencatatan dan pemantauan layanan ADM dalam portal dengan akses sesuai kewenangan.
2. Meningkatkan keterlacakan pemakaian kendaraan dan penyelesaian temuan melalui bukti, persetujuan, dan verifikasi.
3. Menyediakan dashboard ADH serta respons FAQ Instagram yang konsisten dengan pengalihan ke sales resmi.

## PROJECT SCOPE
1. Pemetaan proses, SOP, kebutuhan pengguna, kewenangan, dan indikator dashboard.
2. Pilot kendaraan: 43 unit (8 dinas, 35 bersama), P2H/Quick Checklist, foto, consent, approval, dan riwayat penanggung jawab.
3. Pelaporan temuan, penetapan/pengalihan PIC, notifikasi, dan verifikasi penyelesaian oleh pelapor.
4. Layanan IT/aset/stock taking dan modul ADM berikutnya sesuai prioritas yang disepakati.
5. Dashboard ADH dan pilot auto-reply Instagram berbasis FAQ terverifikasi serta eskalasi ke sales/manusia.
6. Pengujian, perbaikan, panduan pengguna, dokumentasi teknis, dan serah terima kepada operator UT.

Batas: Instagram belum diimplementasikan; pelaksanaan memerlukan konten, akses Meta, dan persetujuan pemilik akun. AI klasifikasi pada proposal adalah opsi pengembangan, belum menjadi layanan yang dibeli. Modul Kasir/Sekretaris/Perizinan mengikuti hasil pemetaan; jangan menjanjikan semua modul tanpa kebutuhan final. Tidak termasuk sistem penomoran surat resmi, SSO, booking kendaraan, atau alur derek/perbaikan khusus sebelum disepakati.

## KPI/METRIC DAN TARGET
Seluruh angka penerimaan di bawah merupakan **usulan target**, bukan hasil yang telah tercapai. Jumlah 43 kendaraan berasal dari dokumen.

| KPI/METRIC | TARGET USULAN |
|---|---|
| Pemetaan proses dan kesiapan master pilot | 100% proses prioritas terdokumentasi dan disetujui PIC; 43 kendaraan divalidasi sebelum pilot. |
| Keterlacakan transaksi kendaraan/temuan | 100% pengajuan sah memiliki checklist, foto, consent, dan keputusan izin; 100% temuan close memiliki konfirmasi pelapor. |
| Keberhasilan uji penerimaan portal | 100% skenario kritis bisnis/akses lulus; minimal 95% seluruh skenario UAT lulus; tidak ada masalah kritis terbuka saat pilot. |
| Ketepatan respons pilot Instagram | Minimal 90% skenario FAQ/eskalasi yang disepakati menghasilkan respons atau pengalihan yang benar; tidak mengarang harga/stok. |
| Dokumentasi dan serah terima | Panduan pengguna, dokumentasi teknis, dan PIC penerima tersedia; serah terima selesai pada Bulan 6. |

Skenario kritis mencakup policy server, approval/tanggung jawab kendaraan, verifikasi pelapor, dan akses foto privat. Daftar skenario dan denominator UAT disepakati sebelum pengukuran. Jika jalur Instagram belum mendapat izin, target tersebut belum dapat dinilai, bukan dianggap lulus. Penghematan waktu dapat diukur setelah baseline tersedia; tidak menjanjikan persentase tanpa baseline.

## SUPPORT REQUIRED
Dukungan ADH/mentor dan PIC GA, Security, IT, Kasir, Sekretaris, serta tim Instagram; data master dan SOP P2H/approval yang disahkan; FAQ dan kontak sales resmi; akses Meta yang diizinkan; arahan IT HO mengenai server, keamanan, backup, dan kepemilikan akun; serta operator penerima pascamagang.

## INVESTMENT
Development: langganan Codex **US$20/bulan**, sesuai pilihan pengguna; estimasi **US$120 untuk 6 bulan** apabila berlangganan sepanjang periode. Database, aplikasi, dan penyimpanan foto menggunakan mesin lokal tanpa langganan tambahan saat ini.

Hosting/database berbayar dan platform auto-reply ditunda; pengajuan pilot dibuat terpisah setelah kebutuhan dan persetujuan IT tersedia. Estimasi belum mencakup pajak, kurs, domain, setup, overage, atau API tambahan. Ini rancangan anggaran, bukan bukti pembelian/persetujuan dana.

## PROJECT TIMEFRAME
Durasi sumber: **6 bulan / sekitar 24 minggu**. Tanggal mulai belum ditetapkan dalam charter ini.

| Activity | B1 | B2 | B3 | B4 | B5 | B6 |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Planning — wawancara, pemetaan, SOP, KPI | ● | | | | | |
| Study and Modelling — prototipe kendaraan, model data, FAQ | ● | ● | | | | |
| Analysis and Implementation — pilot kendaraan, Instagram, modul lanjutan | | ● | ● | ● | ● | |
| Reporting and Evaluation — UAT, finishing, dokumentasi, handover | | | | | ● | ● |

Baris mengikuti template; detail tahapan mengikuti roadmap sumber: B1 pemetaan, B2 pilot kendaraan, B3 Instagram dan roll-out kendaraan, B4–B5 modul ADM prioritas, B6 finishing/handover. Tumpang tindih aktivitas tabel adalah usulan penyajian.

Template hanya menyediakan Desember 2026–April 2027 (5 bulan), sedangkan proposal 6 bulan. Jika mulai Desember 2026, tambahkan Mei 2027 sebagai Bulan 6. Jika batas akhirnya wajib April 2027, rencana harus dipadatkan dan disetujui ulang; jangan menganggap sudah disepakati. Kondisi kode yang sudah tersedia dicatat di [status](status.md), terpisah dari jadwal pengajuan ini.

## BENEFIT OF PROJECT
Meningkatkan visibilitas operasional ADH, akuntabilitas kendaraan, keterlacakan penyelesaian temuan/layanan IT, dan konsistensi respons pelanggan; menyediakan sistem serta dokumentasi yang dapat diteruskan tim internal.

## PROJECT TEAM
| Peran | Isian |
|---|---|
| Sponsor | Pak Ega — Administration Department Head; nama lengkap dan penunjukan sponsor perlu dikonfirmasi. |
| Owner | [Nama Mentor / PIC pemilik proses yang ditunjuk]. |
| Project Leader | Beril Berekhya, sesuai penulis/developer pada proposal; penunjukan formal perlu dikonfirmasi. |

## PROJECT APPROVAL
| Pihak | Nama | Tanggal | Tanda tangan |
|---|---|---|---|
| Sponsor | [Nama lengkap Dept. Head] | [Diisi saat persetujuan] | [Diisi pejabat terkait] |
| Owner | [Nama Mentor / PIC] | [Diisi saat persetujuan] | [Diisi pejabat terkait] |
| Project Leader | Beril Berekhya | [Diisi saat persetujuan] | [Diisi oleh pemilik tanda tangan] |

Tidak menyalin tanggal, identitas, atau tanda tangan dari contoh TEMPO. Belum ada persetujuan yang diwakili oleh dokumen ini.

## Isian yang masih diperlukan
Nama lengkap sponsor, owner/mentor, tanggal mulai–akhir, pengesahan target KPI, prioritas modul, persetujuan akses Instagram, dan PIC penerima sistem. Template gambar digunakan sebagai referensi susunan kolom saja.

## Berkas siap pakai
- [Teks siap salin dalam bahasa Inggris](project-charter-copy.txt), sesuai permintaan pengguna 2 Oktober 2026.
- [PDF satu halaman](artifacts/project-charter-draft.pdf).
- [Tampilan HTML](artifacts/project-charter-draft.html).
