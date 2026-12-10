# Verifikasi kualitas pilot15 — 2026-10-07

Pengguna mengizinkan melanjutkan PQ-008 pada 7 Oktober 2026, Asia/Jakarta. Pemeriksaan teknis lokal selesai dengan batas yang dicatat di bawah. PQ-001–007 tersedia; hasil otomatis ini tidak menyelesaikan usability/UAT manusia atau mengaktifkan pilot. [Rencana15](15-pilot-quality-plan.md), [status](status.md), [keputusan](decisions.md).

## Hasil aktual

| Pemeriksaan | Hasil | Batas |
|---|---|---|
| Backend PostgreSQL | 70/70 tes, 817 assertions | Database `ut_portal_test`; termasuk HTTP Inggris/consent dan penolakan field terjemahan |
| Concurrency PostgreSQL | 5/5 tes, 25 assertions | Proses/koneksi terpisah; bukan beban server tujuan |
| Frontend, TypeScript, Pint | 10/10 tes; typecheck/Pint lulus | Build Windows dan image app/web Linux lulus |
| Browser Windows | 24 skenario unik melalui 23/24 awal + rerun1/1; final affected8/8 dan recovery4/4 | Bukan satu clean24/24 atau rerun49/49 Windows; baseline49 pada handoff05 merupakan bukti historis |
| Browser container | 49 skenario unik melalui 47/49 + final affected5/5 | Bukan satu clean49/49; dua kegagalan awal dijelaskan di bawah |
| Rendering Windows | 48 sampel, LCP maksimum580ms, CLS0, reflow/input16 lulus | Chrome headless lokal, tanpa throttling; sebelum tambahan recovery-scroll, yang diverifikasi browser sesudahnya |
| Rendering container | 48 sampel, LCP maksimum124ms, CLS0.000324, reflow/input16 lulus | Chrome154.0.8037.99, cache hangat, observasi500ms sesudah heading; sebelum koreksi consent backend |
| Beban container final | 20 konteks role, 329 request/7 upload, 0 unexpectedfailure, p95 non-upload325ms | Target lab1detik lulus; satu konflik approval memang diharapkan, hash bukti dan retry idempotent diperiksa |
| Beban Windows05 | 329 request/7 upload, 0 unexpectedfailure, p956299ms | Hasil sesi lama ditemukan lengkap; target1detik **tidak lulus**, tidak diulang atau dinyatakan memenuhi capacity pilot |
| Restore Windows | 52 foto, 2184ms; counts/digests/SHA256 cocok | DB/folder restore terpisah; AES fixture lokal |
| Restore container | 34 foto, 20detik; counts/digests/SHA256 cocok | DB/folder terpisah; age1.3.2, bukan off-server/RPO/RTO produksi |
| Diagnostik | Windows/container `ok`, worker/scheduler, outbox dan backup sehat | Snapshot lokal; operator/alert produksi belum ditetapkan |

Browser/load memakai `ut_portal_browser_1791338611461` pada8090 dan `ut_portal_browser_1791157305916` pada8091, dengan private storage/sesi/volume terpisah. Browser Windows dan container, rendering serta load dijalankan berurutan. Suite container mencakup delapan ukuran320–1920px ×ID/EN ×light/dark ×tujuh modul, sidebar/cards, policy showcase/file/withdrawal, bisnis kendaraan/kasus, draft/foto/idempotency, Security/offline/timeout, session/password, notifikasi dan fokus/error.

## Temuan dan koreksi

1. Folder aktif berubah menjadi `D:\cryo_unitedtractors\untr-web-project`; ignored PHP ini masih menunjuk lokasi lama untuk extension/certificate. Path dibetulkan dan HTTP/worker/scheduler proyek dimulai ulang. Tidak mengubah stack.
2. Docker Desktop4.63.0 crash pada `Docker/run/dockerInference`, kemudian `docker-secrets-engine/engine.sock`. Kedua direktori socket dikarantina reversibel dengan suffix `.stale-pq008-*`; engine29.2.1 pulih tanpa factory reset/penghapusan volume. Satu startup gagal pada komponen berikutnya meninggalkan socket pertama lagi; quarantine kedua direktori saat Docker berhenti menyelesaikannya. Laporan upstream [Docker issue554](https://github.com/docker/desktop-feedback/issues/554) mencatat kelas kegagalan/workaround yang sama; ini pemulihan lokal, bukan pembuktian kernel/root cause pada host.
3. Windows focused23/24 gagal karena tes scroll mencari kasus tertutup dari tes portal sebelumnya. Fixture navigasi mandiri pada script browser dibuat melalui create/assign/resolve/verify layanan bisnis; guard hanya DB browser. Rerun1/1 lulus.
4. Rendering awal Windows CLS0.15 dan input desktop13px gagal. Margin indikator boot menyebabkan body bergeser ketika indikator dihapus; indikator/recovery kini fixed di luar aliran layout. Kontrol preferensi sekarang16px. Rendering final48/48 per runtime lulus; recovery boot/chunk tetap diuji.
5. Container47/49: akun QA mendapat satu broadcast dari run lama, dan selector global menghitung preview tersembunyi. Fixture hanya menyiapkan ulang notifikasi milik akun `pq_browser` dalam DB browser; selector kini khusus `.notification-list`. Data demo aktif tidak dibersihkan.
6. Container cepat kehilangan scroll sesudah retry GET karena simpan scroll Inertia didebounce100ms. Posisi recovery disimpan memakai API publik `router.remember` pada history entry asal; dipulihkan sesudah Back merender halaman yang sama dan dikonsumsi. Windows recovery4/4 dan container affected5/5 membuktikan filter/scroll, Back cancel/accept, read failure dan retry hasil commit tetap benar.
7. Load sesudah rendering bahasa Inggris menemukan server menerjemahkan **key** `unit`, sehingga consent valid ditolak422 dan pemeriksaan approval berikutnya ikut gagal405. Key sekarang stabil `unit/fitness/risk`; teks consent tetap mengikuti bahasa. Regresi HTTP baru menerima consent Inggris dan menolak `Unit` tanpa membuat request. Fixture tes baru sempat belum memuat default snapshot version; diperbaiki dengan mengambil model fresh. Backend final70/817 dan load final0unexpectedfailure lulus. Bukti kegagalan awal tetap tersimpan, tidak dihitung sebagai pass.

## Recovery dan perlindungan data

Restore Windows `ut_portal_restore_1791338777601`:23akun/43kendaraan/15request/20kasus/52lampiran/7showcase/4file showcase/33draft. Restore age container `ut_portal_restore_age_1791338800113`:23akun/43kendaraan/9request/14kasus/34lampiran/5showcase/2file showcase/20draft/1foto draft. Perbedaan jumlah berasal dari dua runtime yang berbeda.

Kedua verifier kini memeriksa migrasi000006, dua heartbeat bernama scheduler/worker, dan SHA256 metadata backup yang ikut arsip. Metadata restore lama diverifikasi sebelum metadata sukses baru ditulis. Histori/drafts/showcase/preferences digest dan seluruh foto cocok. Perbandingan akun lengkap serta histori database demo aktif terhadap restore snapshot sesudah aktivasi juga cocok; hanya boolean/count dipublikasikan. Tidak reset/reseed demo, mengubah password/nama/role, menjalankan migrasi baru, menghapus draft lama atau menimpa DB aplikasi. Migrasi000006 yang sudah diterapkan05 diverifikasi berstatus Ran.

Build memakai snapshot source-only, mengecualikan secrets/runtime/upload/cache. App/web/worker/scheduler di kedua project diaktifkan dengan `up --no-build --wait`, volume dipertahankan. Windows8000/container8080 health dan `portal:diagnose --json` sehat. Arsip/key/raw trace/log tetap ignored `.runtime`/`work`; key age lokal sempat memperingatkan mode world-readable Windows, bukan key produksi. Tidak mengubah ACL atau mengunggah diagnostik.

## Bukti tersimpan dan batas

[Ringkasan pemeriksaan](evidence/pilot-quality-checks-2026-10-07.json), [render Windows](evidence/render-pilot-windows-2026-10-07.json), [render container](evidence/render-pilot-container-2026-10-07.json), [load Windows05](evidence/load-pilot-windows-2026-10-05.json), [load container final](evidence/load-pilot-container-2026-10-07.json), [restore Windows](evidence/restore-pilot-windows-2026-10-07.json), [restore container](evidence/restore-pilot-container-2026-10-07.json). Screenshot [HP Indonesia/terang](evidence/pilot-home-mobile-2026-10-07.png) dan [desktop Inggris/gelap](evidence/pilot-home-desktop-2026-10-07.png) ditinjau; halaman tidak terpotong secara horizontal.

Raw browser: `.runtime/pq008-windows-initial-24.json`, `pq008-windows-navigation.json`, `pq008-windows-final-focused.json`, `pq008-windows-recovery-final.json`, `pq008-container-initial-49.json`, `pq008-container-final-focused.json`. Raw load gagal consent dan render awal juga dipertahankan. Hosted GitHub CI belum dijalankan; workflow browser terisolasi tersedia, bukan bukti hosted pass.

12tugas usability dan24UAT masih `not_run`. Viewport960/480px mensimulasikan reflow200%/400% dari1920px; native zoom/screen reader, perangkat fisik, Safari/Firefox dan audit aksesibilitas manual belum diverifikasi. Data asliQ-001–005, P2H/SOPQ-014, hosting/TLS/operator/off-server/restore stagingQ-006–009, charterQ-015 dan InstagramQ-016 tetap terbuka. Tidak ada deployment/langganan/remote Git/commit/push. PQ-008 pemeriksaan otomatis lokal selesai dengan batas Windows; human/pilot scope tetap pending.
