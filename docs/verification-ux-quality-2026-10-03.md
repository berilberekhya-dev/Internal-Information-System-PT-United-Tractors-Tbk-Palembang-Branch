# Verifikasi upgrade kualitas UX — 2026-10-03

Lingkungan lokal dengan fixture fiktif; tanggal laporan Asia/Jakarta, timestamp bukti mesin UTC. Rencana: [11](11-ux-quality-plan.md), keputusan DEC-038. Implementasi teknis selesai; usability pegawai belum dilakukan.

## Perubahan yang diverifikasi

Binary theme/preference save serial, bilingual/input preservation, home priorities/Services/navigation, direct notifications, centred short dialogs/photo viewer; full-page vehicle/case/management/information forms, inline errors and focus, mobile lists, search/filters, Security status and dashboard links.

Draft server owner/revision/limit/expiry, original private photos/progress/retry, browser closure, conflict load/copy, offline/unsaved leave including history, atomic/idempotent final submission, permission/status changes, WIB midnight/stale version, consent never restored. Evidence transaction tests cover nested rollback and callback failure after commit. Entry/page module failures offer recovery instead of a blank screen. Navigation network errors show a safe GET retry; uncertain POST results retain the form and are never automatically replayed. A deliberately dropped response after server commit was retried on both runtimes and produced exactly one case.

## Hasil

| Pemeriksaan | Hasil | Batas |
|---|---|---|
| Backend |51 tes/515 assertions pass|PostgreSQL test DB terpisah, bukan aplikasi|
| Concurrency |5 tes/25 assertions pass|Dua proses: approval race/retry, draft CAS/limit/consume|
| Frontend/style |8 pass, TypeScript/Pint/build pass|Bukan audit seluruh screen reader|
| Browser Windows |28 skenario unik melalui suite/rerun|Run23:22pass/1Chrome asset failure; tambahan3tes editor/return/lost-response pass|
| Browser container |28unik via suite/rerun; run final27:26pass/1Chrome asset failure, role rerun +1lost-response pass|Run awal24/24 lulus; bukan klaim full28/28|
| Kapasitas container |20sesi/240request/0error; p50 230ms/p95 359ms/max403ms|Request baca terautentikasi; bukan SLA/beban semua upload|
| Restore container |age1.3.2;19foto hash cocok;15detik|DB/folder baru lokal; bukan off-server|
| Restore Windows |AES256GCM fixture;37foto cocok;1843ms|Key hanya memori untuk pengujian, bukan arsip produksi|

[Bukti ringkas](evidence/ux-quality-checks-2026-10-03.json), [beban](evidence/load-ux-quality-2026-10-03.json), [restore container](evidence/restore-ux-quality-container-2026-10-03.json), [restore Windows](evidence/restore-ux-quality-windows-2026-10-03.json).

Browser: login/roles/URL policies, vehicle mobile→approval→Security, finding resolve→reporter verification, Security offline/master invalidation, keyboard/modal centering/contrast, role home visibility, theme/language persistence and rapid clicks, profile system theme, ID/EN×themes×390/820/1365px, draft closure/photo/conflict/copy, offline leave/retry, consent restore, read failure/direct destination, step errors/full-page management leave, interrupted photo upload, Back cancellation/acceptance, dynamic and initial app code failures/retry. Narrow320px form reflow/input16px/focus checks run separately.

## Gangguan awal dan perbaikan

- Respons create draft belum mengembalikan default revision/state; diperbaiki eksplisit. Field label sempat mencampur hint, animation-centering test terlalu dini; label terpisah dan polling posisi memperbaikinya.
- Cleanup draft test beradu dengan autosave,409; test kini mengambil revision terbaru dan mencoba ulang cleanup terbatas. Worker Windows sempat berhenti saat PG masih startup; dev.ps1 menunggu readiness dahulu.
- Dua run Windows lengkap gagal pada tab kedua: trace menunjukkan Chrome ERR_NO_BUFFER_SPACE saat mengambil frontend chunk, bukan konflik revision bisnis. Run terakhir23:22pass/1fail; cross-tab lulus saat rerun tersendiri. Empat tes final conflict/notifikasi/page-recovery/boot-recovery pass, reflow tambahan pass. Editor informasi/full-page clean-versus-dirty serta return filters/scroll sesudah GET retry lulus2/2; lost committed response retry lulus1/1. Seluruh28 skenario unik Windows telah diverifikasi, bukan full28/28 satu run.
- Run final container27:26pass/1Chrome ERR_NO_BUFFER_SPACE pada initial UI chunk ketika tes role; recovery server tampil. Role rerun1/1 lulus, additional lost-response1/1 lulus. Semua28 unik terverifikasi melalui suite/rerun; run awal24/24 lulus. Gangguan berasal dari Chrome pada host pengujian dan ditemukan pada kedua endpoint lokal.
- Loading recovery untuk code aplikasi awal disajikan server, lalu dihapus ketika React aktif; code halaman dinamis memiliki pesan/retry sendiri. Notifikasi tidak ditandai dibaca jika halaman gagal dirender.
- Build Docker root context macet dan dihentikan hanya proses build milik sesi; portal yang berjalan tetap dipertahankan. Source-only snapshot melalui scripts/prepare-container-context.mjs berhasil typecheck/build dan membentuk image final. Snapshot tidak membawa secrets, runtime, upload, node_modules/vendor host atau cache host.

## Migrasi, image dan perlindungan data

Windows migrasi000004 setelah encrypted safety backup .runtime/ui-ux-backup-1790957400143. Container setelah database safety backup .runtime/ui-container-backup-1790976157646 serta age DB+photos restore sebelum migrasi. Tidak migrate:fresh, reseed atau menjalankan updater84 kembali.

Protected container history SHA256 sebelum/sesudah migrasi:
d4684ca4556cbb6e0d25e3cb17a721b71c1e2aab40d0b2b471a3c0a6b096a7b0.
Setelahnya tes browser sengaja menambahkan transaksi fixture; perubahan jumlah normal dan tidak diklaim hash tetap sesudah tes.

Image final:
- app sha256:3225a1e8c106b7dc581df0396b344633649878903222acdfb7cc467a1c5caf1b
- web sha256:c3bfaaeabe7340370fab6869a59ddf942f9d181161983aee58697ff8c6ea549b

Container restore snapshot:23users/43vehicles/6requests/7cases/12assets/19attachments/177audit/5drafts,1foto draft aktif. Semua counts, draft/history/preference digests dan SHA25619files cocok; temporary fixture backup draftid11 dihapus melalui owner/revision sesudah restore. Windows snapshot:12requests/12cases/37attachments/372audit/18drafts,3draftphotos; semua counts/digests/hashes cocok. Snapshot kedua berbeda karena database dan transaksi tes terpisah.

## Pemeriksaan visual dan batas validasi

[Sampel desktop gelap Inggris](evidence/ux-quality-dark-en-desktop.png) dan [form HP](evidence/ux-quality-draft-mobile.png) diperiksa; tema/bahasa lain tersedia di work/quality-home-*.png. Screenshot full-page dapat menampilkan posisi elemen fixed berbeda dari viewport; tes geometri memeriksa viewport sebenarnya.

Kontras hanya sampel utama, label/fokus/keyboard diuji otomatis; belum audit screen reader manual seluruh halaman, zoom browser nyata atau perangkat/kamera fisik.320CSSpx memeriksa reflow sempit, tidak dianggap tes zoom browser nyata. Usability/hesitation/task completion oleh enam peran masih not_run pada [panduan](12-usability-validation.md). Data asli/SOP/hosting/TLS/off-server backup/VM tujuan/24UAT pilot tetap pending. Tidak ada deployment eksternal atau pembelian.
