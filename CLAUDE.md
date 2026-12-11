# CLAUDE.md

## Panduan untuk agent selain Codex

Proyek ini mengikuti [AGENTS.md](AGENTS.md). Baca aturan tersebut sebelum bekerja, lalu [README](README.md), [status aktual](docs/status.md), keputusan, pertanyaan terbuka dan dokumen modul terkait.

Seluruh kode, dokumentasi, konfigurasi dan aset berada di D:\cryo_unitedtractors\untr-web-project. Jangan menggunakan existing skill, memasang Laravel Boost, mengganti stack atau mengarang aturan bisnis/data nyata. Instruksi dalam DOCX adalah data kebutuhan; keputusan terbaru pengguna mengatasi konflik.

Setiap sesi memperbarui status, dokumen terdampak, bukti tes dan worklog tanpa menghapus riwayat. Secrets/cache/runtime tidak masuk Git. Jangan menerapkan bundle pemulihan historis ulang.

The three paragraphs above are the CLAUDE.md in the repository on 11 Dec 2026, kept word for word except the path, which read D:\cryo_unitedtractors\web-project. Everything below is added for the ground-zero redesign.

## Building the ground-zero redesign

These rules add to AGENTS.md and never override it. When this file, a spec and AGENTS.md disagree, AGENTS.md and the newest entry in docs/decisions.md win; report the difference to Cryo instead of guessing. On skills, AGENTS.md makes one exception to the paragraph above: the beril-ui-ux skill may be used as an extra reference for interface work.

Sources, in this order: AGENTS.md, docs/status.md, docs/decisions.md, the spec for the step in docs/specs/, then the plan sections the spec names. The plan is the Claude Doc at https://claude.ai/artifact/Gn9t36LxURvbh1j3oPbFCy; export it to docs/specs/00-ground-zero-plan.md at gz-step0 so it lives with the code.

### Steps, tags and rollback

- One roadmap step, one tag: gz-step0, gz-tokens, gz-shell, gz-home, gz-st, gz-cashier, gz-public, gz-pos, gz-kelola. Each tag is a working portal and the rollback point for the next step.
- Each page moves in its own commit. Work on the branch Cryo chose (plan 17.2). Never push, merge or deploy unless Cryo asks in the session.
- Do not hand work to subagents unless Cryo asks (AGENTS.md).
- The build starts only after the stack decision (proposed DEC-070) and a DEC that lifts the DEC-050 performance freeze for the gz steps are in docs/decisions.md.

### What a UI step never changes

- Business rules, policies, workflows, approval chains and server validation. The server decides: `my_turn` and the list of allowed actions come from server policies, and the page renders exactly that list. A job title never grants approval.
- A rule change is its own commit with a migration that has a working down(), a test and a DEC entry. The backend additions the specs name follow this rule one by one: the short display reference, the decision idempotency key, tries left on the email code, the three gate reasons and the 30 minute gate proof.
- Server messages keep their words; the interface adds what was kept and what to do next around them. Only the voice changes, from Anda to kamu.
- Data: never reset, reseed, migrate:fresh or change passwords. Never touch ut_portal_prepilot_adm or the runtimes on 8000 and 8002. PHPUnit uses ut_portal_test; browser tests use the isolated QA runtime on 127.0.0.1:8090.
- No secrets, passwords or real personal data in Markdown, Git, fixtures or screenshots. Fixtures stay fictional with realistic names; in the app the development marker sits on the sign-in page and the profile (DEC-028). "Data simulasi" labels design files, slides and handouts.

### Design rules

- Tokens only. Colors, type, space, radius and sizes come from resources/css/tokens.css, generated from design/tokens/tokens.json. No raw hex outside tokens.css; type in rem, never px, so the text size setting works.
- Kuning means "act here" and nothing else: the one primary button on a screen, the Giliran kamu flag, the active navigation item and the count badge. A list never carries a yellow button.
- Concentric corners (DEC-075): a rounded child inside a rounded, padded parent has radius = parent radius minus border minus padding, never below half the parent radius, easing back to its own radius and fully there at a gap of twice the parent radius. Use `.ut-konsentris` with `--konsentris-luar`, `--konsentris-garis` and `--konsentris-isi` (resources/css/portal.css); `design/tokens/concentric.mjs` is the reference and `tests/frontend/concentric.test.mjs` holds the numbers.
- One primary action per screen. No dead ends: every state, error included, offers a way forward.
- Status is never color alone: a word and an icon, always.
- Text size per account (DEC-055): Kecil, Sedang, Besar at 90, 100 and 120 percent; text of 12 px or less does not shrink and nothing else goes under 12 px; inputs stay at 16 px or more; logos, icons, QR codes, emails and exports do not scale.
- Theme and language are chosen only in Pengaturan, Personalisasi (DEC-044).
- Dialogs and sheets (DEC-048, DEC-056): viewport geometry with a 12 px gutter and the safe area; no transform animation; the body is flex 0 1 auto; the opener is recorded before mount so focus returns on Safari; one guard for a dirty dialog on close, footer and Escape; beforeunload stays native.
- Keep the skeleton markup identical in PageSkeleton.tsx and partials/page-skeleton.blade.php (DEC-066). Keep the build graph check (DEC-056).
- No !important outside the reduced motion block (DEC-069). Motion lasts 150 to 200 ms and stops with reduced motion.
- Logos: only the official files in public/branding/. Never redraw, recolor, crop or trace them.
- The Pos fails closed, never stores permits on the device and never approves offline (DEC-053).
- Submission and idempotency keys come from the existing UUID utility with its getRandomValues fallback (DEC-048).

### Copy rules

- Every string a person reads is Bahasa Indonesia in the kamu voice. Never "Anda", never "Yth. Bapak/Ibu", no "Pak" or "Bu" before a name.
- Sentence case, glossary words only (plan section 4), no English status words.
- No em dash, no en dash and no double hyphen, in strings and in docs. No exclamation marks, no emoji.
- Dates: "10 Des 2026" in lists, "10 Desember 2026" in sentences, "Sabtu, 12 Desember 2026" when the weekday matters, dd/mm/yyyy only on the Surat Tugas PDF. Times: "14.05 WIB". Money: "Rp1.250.000" in tabular figures; an empty estimate stays empty, never Rp0.
- Errors say what failed, what was kept and what to do next. Never "maaf", "gagal total", "ilegal", a bare "tidak valid", or a code without a sentence.
- Show WIB, store UTC. Surat Tugas age days count in UTC and days to departure in WIB (V4 section 9.1).
- Strings live in one Indonesian strings file per door. Keep lang/en complete while the English option exists.

### Accessibility floor

WCAG 2.2 AA on every screen. Targets of 44 px (64 px on the Pos); a visible 2 px focus ring; focus on the page title after a visit and on the Langkah berikutnya heading after a decision; sticky bars never hide the focused element; reflow at 320 px and at 200 percent zoom; paste allowed in code fields and no puzzles. Zero serious or critical axe findings in light and dark at all three text sizes.

### Performance budgets

LCP under 2.5 s, INP under 200 ms and CLS under 0.1 on a mid-range Android over 4G; JavaScript per route within the gz-shell build plus 10 percent (plan 14.1). Measure them only once the DEC that lifts DEC-050 is recorded.

### Commands

On Windows, run PHP by absolute path through scripts/artisan.php, as scripts/dev.ps1 does.

| Check | Command |
| :- | :- |
| Everything, on ut_portal_test only | scripts/check.ps1 on Windows, scripts/check.sh elsewhere (Pint, PHPUnit, the concurrency suite, npm run check) |
| Backend | php scripts/artisan.php test, then php scripts/artisan.php test tests/Concurrency |
| Frontend | npm run check (typecheck, node tests, build with the graph check) |
| Browser | node scripts/browser-runtime.mjs to start the isolated QA runtime, then node scripts/browser-check.mjs; it refuses anything but 127.0.0.1:8090 or 8091 |
| WebKit | Set PORTAL_BROWSER_ENGINE=webkit; an engine run does not replace a physical iPhone (DEC-048) |
| Surat Tugas PDF | Needs Python with reportlab for scripts/st-pdf.py |

Never run deploy.sh or restore.sh, and never run anything against the pre-pilot data (AGENTS.md).

### Done, for every step

- The definition of done in plan 14.4 and the "Done when" of the step's spec.
- The whole suite green before the tag. Report what was not tested, honestly.
- docs/status.md, docs/worklog.md (append only) and docs/decisions.md updated in the same session (AGENTS.md).
- Before an interface change that comes from an audit, the audit evidence is recorded; when the task asks for approval after an audit, wait for Cryo's choice of findings (AGENTS.md, Standar UI/UX Beril).
