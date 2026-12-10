# UT Portal — UI/UX Quality Upgrade
Status: disetujui pengguna untuk implementasi, 2026-10-02. Menggantikan perilaku sambutan/konfirmasi notifikasi pada rencana UI sebelumnya. Pembangunan lokal saja; tanpa existing skill, delegasi, langganan baru atau deployment eksternal.

## Tujuan dan keputusan pengguna
Tata ulang layout dan alur dengan prioritas jelas, interaksi responsif, dan pemulihan gangguan. Pertahankan semua aturan bisnis, stack dan aset resmi UT.
- Switch Dark mode: ON gelap / OFF terang, label aksesibel tetap. Follow device ada di profil. Pergantian instan tanpa reload/hilang input, simpan preferensi berurutan.
- Bahasa Indonesia/English, teks pengguna tidak diterjemahkan otomatis.
- Ganti popup sambutan dengan ringkasan beranda. Bell membuka dialog tengah; notifikasi langsung ke tujuan, ditandai dibaca setelah navigasi berhasil. Kegagalan penandaan tidak menghalangi tujuan.
- Beranda: verifikasi pelapor, approval, tugas; maksimal tiga ringkasan lalu perluasan. Layanan pribadi jelas, draft dapat dilanjutkan. Administrasi di navigasi.
- Non-head tanpa ruang departemen; head lintas departemen redup/clickable; BM seluruh cabang.
- Desktop navigasi kerja/layanan/informasi/admin; mobile Home/Services/Notifications/Menu. Halaman Services dan pembuatan kasus terpisah, link lama kompatibel.
- Kendaraan: pilih/cari → tujuan/identitas → pemeriksaan/kebugaran/foto → review/consent → hasil. Hitung kelengkapan tanpa menjawab otomatis.
- Kasus: laporan, penanggung jawab, histori, bukti, tindakan yang diizinkan. Form panjang di halaman; keputusan/foto di dialog tengah.
- Foto: kamera/galeri, preview/hapus/ganti, validasi, progres aktual, retry dan viewer keyboard; simpan file asli.
- List: pencarian/filter/count/pagination/empty dan kartu mobile. Security: plat, waktu verifikasi, status koneksi. Dashboard angka menuju daftar berizin.

## Sistem interaksi
Font sistem lokal; input 16px; token semantic light/dark, kuning terbatas. Sasaran kontrol 44×44px. Hover 120ms, switch 180ms, dialog 220ms; hormati reduced motion. Feedback pressed/busy segera; error tetap terlihat; success menjelaskan hasil. Fokus terlihat/tidak tertutup, label screen reader, contrast, zoom/reflow. Komponen bersama berlaku untuk aset, stock taking, profil, admin dan dashboard.

## Draft — default yang disetujui
UXD-001: kendaraan baru/refresh, temuan/tiket baru dan hasil pekerjaan.
UXD-002: autosave ~1 detik idle dan perubahan langkah; Saving/Saved/Not saved—Retry + waktu terkonfirmasi.
UXD-003: server privat pemilik, maksimum 10 aktif, kedaluwarsa 7 hari tidak aktif; tidak menghapus bukti/histori bisnis.
UXD-004: offline tetap di form dengan peringatan belum tersimpan; tidak menjanjikan pemulihan setelah browser ditutup.
UXD-005: cek izin/status/versi kendaraan saat resume/submit. Tanggal WIB/versi berubah mempertahankan tujuan/catatan, wajib inspeksi, kebugaran, foto, consent baru. Consent tidak pernah dipulihkan sudah tercentang.
UXD-006: konflik revision lintas tab, muat terbaru atau salinan terpisah. Final submit mengonsumsi draft atomik dengan transaksi/audit/idempotency; gagal mempertahankan draft.

## Kontrak dan urutan pengiriman
1. Dokumen ini dan keputusan/handoff.
2. Komponen interaksi, theme switch, typography/tokens.
3. Navigasi, Home, Services, notifikasi.
4. Draft CRUD/foto authenticated /drafts dengan owner/revision; migrasi/expiry cleanup; endpoint submit menerima draft id/revision selain upload biasa. Integrasikan perjalanan kendaraan/kasus.
5. Terapkan pola bersama ke modul lainnya, filter server tetap mengikuti policy.
6. Verifikasi Windows/container dan pembaruan konteks.

## Acceptance dan bukti
Light/dark × ID/EN × mobile/tablet/desktop; keyboard/fokus/screenreader/contrast/reducedmotion/zoom. Theme tanpa input loss. Notifikasi direct/read/dirty guard. Draft browser closure/ownership/expiry/conflict/upload interrupt/permission/midnight/stale version. Tidak duplikasi submission, approval prematur, kehilangan bukti atau close sebelum reporter acceptance. Loading/offline/timeout/validation/empty/success. Tes bisnis tetap lulus.
Usability pegawai staff/IT/approver/Security/head/BM: catat task completion, hesitation, error/recovery. Tes otomatis fixture bukan pengganti sesi manusia; jangan klaim tervalidasi sebelum sesi tersebut.

## Riset
[W3C switch](https://www.w3.org/WAI/ARIA/apg/patterns/switch/): state biner dan label stabil.
[W3C target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html): standar minimum AA 24px dengan pengecualian; proyek memilih 44px.
[GOV.UK errors](https://design-system.service.gov.uk/components/error-summary/): summary terhubung field dan error inline.
[NN/g response times](https://www.nngroup.com/articles/response-times-3-important-limits/): respons segera dan indikator menunggu.
[Reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion) dan [focus tidak tertutup](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html).

## Progres aktual
Implementasi teknis lokal selesai; human usability tetap pending. Lihat [status](status.md), [bukti](verification-ux-quality-2026-10-03.md), [worklog](worklog.md) dan [prompt](continue-ui-ux-prompt.txt).

## Penutupan teknis — 2026-10-03

Bagian progres sebelumnya adalah riwayat awal; implementasi langkah1–6 kini selesai secara teknis dan diverifikasi Windows/container. Backend51/515, concurrency5/25, frontend8, build/style/typecheck lulus. Browser28unik pada kedua lingkungan melalui suite/rerun; restore mencakup draft dan foto privat. [Bukti lengkap](verification-ux-quality-2026-10-03.md). UXQ-006 masih pending pegawai nyata pada [panduan](12-usability-validation.md); ini bukan pengesahan pengalaman pengguna atau pilot.
