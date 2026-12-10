# UT Portal — Peningkatan Kualitas Pilot

Disetujui pengguna 2026-10-05, Asia/Jakarta. Status awal: implementasi dimulai; hasil belum dinyatakan lulus. Prioritas kualitas pilot, form + pemeriksa data (tanpa impor), umur pekerjaan tanpa SLA, penonaktifan langsung dengan alasan dan tindak lanjut. Keputusan ini menambah rencana11/13/14; branding, HP satu baris, Settings, ID/EN dan tema tetap.

| ID | Hasil wajib |
|---|---|
| PQ-001 | Tindakan pribadi terpisah dari laporan diproses/ringkasan cabang; PIC menunggu verifikasi bukan tugas dikerjakan; umur/aktivitas terakhir; antrean tertua; angka/link memakai filter sama; max3 ringkasan/showcase/bantuan sesuai konteks. |
| PQ-002 | Search/filter/reset/count/pagination aset, alokasi, stock taking, admin akun/kendaraan dan informasi; search selalu terlihat, HP filter disclosure; URL/back context;25operasional/10kampanye/25target; tidak memotong riwayat50. |
| PQ-003 | Semua form stable field names/required/inline+linked errors/focus; busy/success/failure/confirmation; bilingual system text tanpa menerjemahkan user content;44px/input16/keyboard/reducedmotion/contrast/zoom. |
| PQ-004 | Preview10notifikasi; center all/unread25pagination; global badge; newnotice indicator tanpa ganti halaman; direct navigation/read-after-success/retry. |
| PQ-005 | Password sendiri mencabut sesi lain, adminreset/deactivate semua sesi; server hash-check; dependencies preview/recheck/deactivate reason+ack; histori tetap/no auto reassignment; team removal blocked if openPIC. |
| PQ-006 | Kesiapan data dengan capability scope, akun/tim/kendaraan/aset/informasi/file issues + repair links/no autofix; user/profile/password/info mutations atomic withaudit; sessioneffects aftercommit. |
| PQ-007 | Security15s/oneflight/10stimeout/offline/45sage/focus+online refresh; private diagnostic DB/storage/disk/worker/scheduler/queue/outbox/backup heartbeat humanJSON+exit; SQLscope/pagination/boundeddata. |
| PQ-008 | Regressi/windows/container/build/accessibility/load20/rendering/handoff; isolated browserDB/storage+CIbrowser; human12usability/24UAT tetap hasil nyata saja. |

## Kontrak

Existing routes tetap; filter/query server validated, resetpage whenfilterchanges. Notifications keeps items/count + pagination/unread. Add GET /stocktakes/{stocktake}, /admin/data-readiness, /admin/users/{user}/dependencies. Account disable requires reason + acknowledged impact, dependencies rechecked in transaction. Extra migration only heartbeat/indexes; backup beforemigration, no reset/reseed.

## Penerimaan

Backend PostgreSQL/multisession/filepolicy/auditfailure/no silentresponsibility; >50notifications/claims; dashboardquery parity; fieldfocus/inputpreservation; Securityoffline/timeout/outoforder/WIB; diagnostic worker/scheduler/down/stalebackup; businessdraft/photo/case/asset/showcase regression. Browser ownDB/storage independent userdemo.20active with search/poll/autosave/photo/approval:0unexpectederror/noevidenceloss/p95nonupload<=1s target.320–1920+landscape,ID/EN×themes,200/400zoom; labdocumentedLCP<=2.5s/CLS<=0.1 targets, notuserfieldSLA.

## Urutan dan kontinuitas

1. Session/deactivation/audit/Security and focusedtests.
2. Home/dashboard/list/notification/forms/language.
3. Masterreadiness/diagnostic/querybounds.
4. Regression/load/browser/build/restore/handoff.

Eachstage updates status/worklog/decisions/API/ops/backlog/prompt. Datareal/SOP/hosting/operator/offserverbackup remain pilotgates. No skill/delegation/subscription/externaldeployment/commit/push/CSVimport/SLA/newdepartment/SSO/Instagram. Fixture testing names/pw/history preserved.12usability/24UAT notrun until participantsreal.

## Referensi

[W3C error identification](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html), [focus not obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html), [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [Web Vitals](https://web.dev/articles/vitals).


## Hasil final teknis — 2026-10-07

PQ-001–007 implemented/verified secara teknis. PQ-008 pemeriksaan otomatis lokal/build/isolasi/browser/rendering/load/restore/handoff selesai dengan batas. Human/physical/manual/pilot scope pending; Windows p95 beban masih di atas target. [Laporan aktual](verification-pilot-quality-2026-10-07.md) memuat kegagalan awal dan rerun, tidak klaim clean full49/49.

Backend70/817, concurrency5/25, frontend10/Pint/TS/build pass. Windows24unik melalui suite/rerun + affected8/8/recovery4/4; container49unik via47/49 + affected5/5. Lab48per runtime dan restore52/34foto termasuk diagnostik lulus. Container329request/7upload20rolep95325ms0unexpectedfailure; Windows05p956299ms tidak lulus target1detik. 12usability/24UAT tetap not_run.

Koreksi akhir: boot fixed untuk CLS, preference input16px, fixture navigasi/notifikasi khusus browser, recovery scroll history pada retry GET cepat, dan key consent unit/fitness/risk tetap stabil pada bahasa Inggris. Tidak mengubah bisnis/otorisasi atau histori disetujui.
