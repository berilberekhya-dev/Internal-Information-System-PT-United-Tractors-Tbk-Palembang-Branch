# Ground-zero redesign plan: Portal Operasional Internal UT Palembang

> Diekspor dari Claude Doc "Ground-zero redesign plan" revisi 58 pada 11 Desember 2026 (gz-step0). Doc itu tetap salinan kerja sampai serah terima; berkas ini menyimpan rencana bersama kodenya. Bila berkas ini dan AGENTS.md atau entri terbaru docs/decisions.md berbeda, keduanya yang menang.

Dec 10, 2026 · @Beril Berekhya

## Phase 0: what I understand

The portal already implements every workflow in the brief, with 52 React pages, about 129 routes and 69 recorded decisions; the redesign is a new presentation layer over proven business logic, not a new product. Sources read: `AGENTS.md`, `docs/02-roles-and-access.md`, `docs/03-business-workflows.md`, `docs/25-public-services.md`, `docs/26-pengajuan-surat-tugas.md`, `docs/features/pengajuan-surat-tugas-spec-v4.md`, `docs/open-questions.md`, `docs/status.md`, `docs/decisions.md` (DEC-053 to DEC-069), `docs/01-product-and-ux.md`, the context brief and the mid-internship presentation script, plus `routes/`, `resources/js/pages/`, `app/Services/GateService.php` and `package.json`.

### Roles, services and statuses

The nine roles in the brief are personas. The code grants power through 23 job titles, two system roles (Superadmin, Developer), team membership, per-vehicle approver assignment, the ST reporting line and six capabilities (`manage_users`, `manage_vehicles`, `manage_assets`, `manage_information`, `view_security`, `manage_letters`). A job title never grants approval by itself. The plan designs for capabilities and assignments, and uses personas only to choose defaults.

Key: C create, V view own, R read all, A approve or decide, X act (assign, resolve, record), M administer, dash means no access.

| Service | Pegawai/Pemohon | Tim IT | Tim GA/Maint/K3 | Secretary | Cashier | ADH | Approver (SPV, SDH, BM, unit approver) | Security | Pengelola sistem |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tiket Pengaduan IT | C, V, verify | X (assign, resolve) | C, V | C, V | C, V | C, V, R | C, V | dash | dash unless team member |
| Temuan di Lapangan | C, V, verify | C, V | X for own team | C, V | C, V | C, V, R | C, V | dash | dash unless team member |
| Pinjam Kendaraan + P2H | C, V | C, V | C, V; M if `manage_vehicles` | C, V | C, V | C, V, R | A for assigned units | X at post (exit, entry) | M devices, officers, PIN |
| Register Nomor Surat | C, V own | C, V own | C, V own | R, correct, void | C, V own | R (no edits) | C, V own | dash | own only |
| Surat Tugas | C, V own (Layanan Untuk Saya) | C, V own | C, V own | C, V own | R branch, X ST processed, X cash-out, PDF | A final step, R | A at their step | dash | M directory via CLI |
| Aset IT + stock taking | claim, confirm in campaign | M assets, resolve conflicts, campaigns | claim | claim | claim | R | claim | dash | dash unless `manage_assets` |
| Informasi, pelatihan, pencapaian | R published | R | R | M if `manage_information` | R | R | R | dash | M if granted |
| Feedback dan Bug | C, R all active, edit own while Backlog | same | same | same | same | same | same | dash | Superadmin and Developer: status, archive, export |
| Dasbor ADH | dash | dash | dash | dash | dash | R with drill-down | dash (BM and heads read cross-department) | dash | dash |
| Akun, tim, hak | dash | dash | dash | dash | dash | dash | dash | dash | M (`manage_users`; system roles by Superadmin only) |

Statuses in use today, per service:

| Service | Statuses and dimensions found in code and docs |
| --- | --- |
| Tiket IT, Temuan | open or closed; stage `assigned`, `in_progress`, `awaiting_verification`, `closed`; reporter reject returns to `in_progress`; reassignment keeps history |
| Pinjam Kendaraan | draft, held (tidak layak), `pending`, `approved`, `rejected`, `cancelled`, `stale`, `not_reached`; gate position unknown, inside, outside; gate proof issued, used, expired |
| Register surat | issued, corrected (revision with reason), void (number stays reserved) |
| Surat Tugas | submitted, step pending per approver, rejected (30 to 500 character reason), Disetujui ADH, Siap diproses Cashier, ST diproses, cash-out dikonfirmasi, Selesai; overdue flag; independent state dimensions per V4 |
| Aset | claim pending IT, approved, conflict; campaign progress confirmed over targets |
| Feedback | `backlog`, `in_progress`, `archived` and four more (DEC-052 says seven statuses) |
| Informasi | draft, published, withdrawn |

### Screens that exist today

| Door | Screens (page component) |
| --- | --- |
| Public front page | Landing with intro, desktop carousel and phone honeycomb; Identity (name, NRP, email code); CaseForm (IT, Temuan); VehicleForm; FeedbackForm; StEntry, StForm, StList, StDetail; Requests and RequestDetail (tracking); Vehicles |
| Login | Login, Error (403, 404, 419, 500, 503) |
| Workspace | Home, Services (Layanan Untuk Saya), Notifications, Profile, Settings (Personalisasi), Department, Information, Showcase, ShowcaseDetail, ShowcaseForm |
| Work modules | Cases, CaseCreate, CaseDetail; Vehicles, VehicleForm, VehicleDetail; Letters, LetterCreate, LetterDetail; StList, StForm, StDetail, StEnrollment; Assets, Stocktakes, StocktakeDetail; Feedback, FeedbackForm, FeedbackDetail; Security (vehicle status board) |
| ADH | Dashboard (`/adm/dashboard`) |
| Admin | AdminUsers, AdminVehicles, GateAdmin, DataReadiness, EmailDeliveries |
| Gate post | Gate (pairing, PIN shift, scan, exit and entry) |

### Gaps and contradictions with the brief

Where the files and the brief disagree, the files win and the point is listed here.

| # | Brief says | Files say | Plan treatment |
| --- | --- | --- | --- |
| G1 | Permit proof valid for 30 minutes | Gate proof expires after 90 seconds (VEH-015, `GateService.php` line 121) | Decided 10 Dec: change the rule to 30 minutes, still single use |
| G2 | Navy with a yellow accent | DEC-067 (10 Dec 2026) chose warm grey and charcoal, yellow only, explicitly no navy | Decided 10 Dec: keep DEC-067 grey and yellow, no navy |
| G3 | Decide gate offline behavior | VEH-015 and DEC-053: offline or stale fails closed, no force-exit, no offline mode | Keep fail-closed; design the outage state and an SOP fallback, never an offline approval |
| G4 | Cashier records the cash-out | V4 has two checkpoints: external ST processing and cash-out; zero advance does not waive cash-out | Both checkpoints in every ST screen |
| G5 | Departure cadence ends at H-1 | V4 also covers H-0 and past departure (every 3 hours, overdue flag) | Follow V4 |
| G6 | Exit and return are logged | Entry only changes physical position; responsibility stays with the borrower until the next approval (VEH-006) | Gate copy says Masuk, never Selesai or Dikembalikan |
| G7 | Vehicle loans in general | Dinas units and holders are outside the portal (DEC-053); only shared units are requested | Service picker shows shared units only |
| G8 | Five public services | Confirmed five: Tiket Pengaduan IT, Temuan di Lapangan, Pinjam Kendaraan, Feedback dan Bug, Pengajuan Surat Tugas. Register Nomor Surat needs login | As files |
| G9 | Same email code for all services | Surat Tugas also requires a match with the verified employee directory (DEC-062) | ST identity step shows the extra check |
| G10 | Stack is free | AGENTS.md forbids changing stack or business rules without a recorded decision | Stack recommendation becomes a proposed DEC-070 |
| G11 | Treat the interface as disposable | A second thread is running incremental Priority 3 on `ux-plan` right now | Planning only; a future build starts from a tag of the repo as it is then |
| G12 | Nine roles | 23 job titles, two system roles and six capabilities | RBAC by capability |
| G13 | Public copy | Today mixes "kamu" ("Mau cek pengajuan kamu?") and "Anda" | Decided 10 Dec: kamu everywhere |
| G14 | Official logo only | `public/branding/ut-logo.png`, `ut-icon.png`, `ut-white.png`, all raster PNG | Ask for the official vector (SVG or PDF) for crisp header and favicon |
| G15 | One primary action per screen (this plan first drew Setujui as a single tap) | V4 section 7: Setujui confirms the action and allows optional notes; StTaskController requires confirmed on every decision | Setujui opens a short sheet with the consequence and "Catatan (opsional)"; "Setujui pengajuan" stays the one primary action (6.5, spec 03) |
| G16 | Mark fictional data as "data simulasi" | DEC-028: realistic fixture names, with the development marker on the sign-in page and the profile, not a demo label on every view | The app follows DEC-028; "Data simulasi" labels design files, slides and handouts (6.6) |
| G17 | Treat the interface as disposable | V4 section 13: Surat Tugas keeps the existing visual language and does not redesign the application | Kept in intent: Surat Tugas gets no look of its own, uses the templates every service uses, and changes look only with the whole portal |

### Hypotheses

- &#91;ASSUMPTION\] Security stands at an outdoor post on one shared Android phone or tablet with a rear camera. Not verified; Q-018 says physical tests are still open.
- &#91;ASSUMPTION\] Mechanics and field staff use mid-range Android phones on 4G or branch Wi-Fi.
- &#91;ASSUMPTION\] ADH reviews on desktop in the office and decides on the phone between meetings.
- &#91;ASSUMPTION\] Secretary, Cashier and admins work on Windows desktops at 1366 to 1920 px.
- &#91;ASSUMPTION\] Most employees have no portal account and arrive through the public front page.

## Phase 1: research digest

About 60 sources were scanned and 38 earn a place below; the strongest patterns come from government service design (check answers, confirmation, status), Atlassian and Carbon (status and motion), and shadcn/ui on the current Laravel 13 React starter kit. Versions were read from the npm and Packagist registries on 10 December 2026. License is the license of the resource itself; patterns are borrowed as ideas, never copied as a look.

### Agent skills

| Name | What we take | What we skip, and why | License |
| --- | --- | --- | --- |
| [anthropics/skills frontend-design](https://mcpservers.org/id/agent-skills/anthropic/frontend-design) (loaded) | Two-pass plan then critique; one bold element; ban list of generated-design tells | Display-led marketing advice; this is a work tool | Apache 2.0 per the anthropics/skills repo |
| [anthropics/skills webapp-testing](https://tessl.io/registry/skills/github/anthropics/skills/webapp-testing) | Playwright recipe for running the local server and screenshotting flows | Its server bootstrap; the repo already has `scripts/dev.ps1` | Apache 2.0 |
| [pbakaus/impeccable](https://www.latent.space/p/skill-engineering-design) | Operational vocabulary for "quieter, denser, bolder" when steering Claude Code | Live mode; needs a dev overlay we don't run | Open source; license not stated in the source read, verify before vendoring |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | 141 UX guideline checks as a pre-merge lint list | Its 194 palettes and 80 styles; they are the opposite of a brand-led system | MIT |
| [Vercel Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines) | Rules for forms, focus, loading delay, tabular numbers, locale formats; goes into CLAUDE.md | Vercel-specific copy rules | MIT |
| design-skills set (design-critique, accessibility-audit, ux-writing, interaction-design, design-systems, dataviz) | Loaded before the phase each serves; critique and audit run before each checkpoint | None | Available in this session |
| beril-ui-ux, beril-launch-security, beril-web-experience | Not installed in this session; the repo's own "Standar UI/UX Beril" section in `docs/01-product-and-ux.md` is applied instead |  |  |

### Design systems and patterns

| Name | What we take | What we skip, and why | License |
| --- | --- | --- | --- |
| [GOV.UK Check answers](https://design-system.service.gov.uk/patterns/check-answers) | Review page before submit, one change link per section, return to review after editing, "Tidak diisi" for skipped optional fields | GOV.UK visual style | MIT code, OGL content |
| [GOV.UK Confirmation pages](https://design-system.service.gov.uk/patterns/confirmation-pages) | Reference number in the panel, no buttons inside it, "what happens next and when", a way to save the record | Green panel color; our success color is reserved for status | MIT, OGL |
| [GOV.UK Complete multiple tasks](https://design-system.service.gov.uk/patterns/complete-multiple-tasks) | Task list for long forms (Surat Tugas, P2H) with per-section status |  | MIT, OGL |
| [Carbon status indicator](https://carbondesignsystem.com/patterns/status-indicator-pattern) | Status = color plus shape or icon plus label; no more than six statuses on screen; highest severity wins in rollups | Carbon's color meanings for orange vs yellow; ours map to the taxonomy | Apache 2.0 |
| [Carbon data table](https://carbondesignsystem.com/components/data-table/usage/) | Density modes, toolbar and batch action bar, sticky header | Expandable rows in tables; detail pages do this better | Apache 2.0 |
| [Atlassian applying motion](https://atlassian.design/foundations/motion/applying-motion) | Duration scale 100 to 400 ms, entrances longer than exits, never delay error or focus feedback, animate transform and opacity only | 600 ms onboarding motion | Proprietary docs; ideas only |
| [Atlassian lozenge](https://atlassian.design/components/lozenge) | Short non-interactive status label distinct from buttons | Its all-caps styling | Ideas only |
| [Primer StateLabel](https://primer.style/components/state-label) | Every state has its own icon, not just a color | GitHub's purple "merged" semantics | MIT |
| [Singapore Government Design System](https://designsystem.tech.gov.sg/components) | Public-service tone for a non-login audience in Southeast Asia | Its React package; we use our own components | MIT |
| [Jira Service Management portal practice](https://confluence.atlassian.com/servicemanagementserver/best-practices-for-designing-the-customer-portal-939926586.html) | Name request types in the requester's words, give each one icon and an example, group only past seven types | Tabs per group; we have five services | Ideas only |

### UI kits, blocks and Figma

| Name | What we take | What we skip, and why | License |
| --- | --- | --- | --- |
| [Laravel React starter kit, Laravel 13 docs](https://laravel.com/php/docs/starter-kits.) | Reference wiring of Inertia 3, React 19, Tailwind 4 and shadcn/ui; sidebar layout; Fortify auth screens as a structure reference | Registration and its auth screens; accounts are admin-made (AUTH-001) | MIT |
| [shadcn/ui blocks](https://ui.shadcn.com/blocks) | Copy-in source for sidebar, login and data table, in Radix or Base UI ([changelog](https://ui.shadcn.com/docs/changelog/2026-02-blocks)) | Default zinc theme and the "dashboard-01" KPI grid look | MIT |
| [Obra shadcn/ui Figma kit](https://shadcn-ui-kit.pages.dev/license) | Community edition as the Figma mirror of the component set | Pro blocks; paid and not needed | CC BY 4.0 (community) |
| [Tremor and Tremor Blocks](https://vercel.com/blog/vercel-acquires-tremor) | KPI tile and chart composition patterns (free since January 2025) | The `@tremor/react` 3.18.7 package; it pins its own Tailwind conventions, and shadcn charts on Recharts cover our needs | MIT |

### Libraries (current versions)

| Concern | Pick | Version | Why, in one line | License |
| --- | --- | --- | --- | --- |
| Framework | Laravel, inertia-laravel, @inertiajs/react | 13.46.0, 3.8.0, 3.11.0 | Already in use; Inertia 3.11 adds live props ([source](https://laravel-news.com/inertia-live-props-laravel-reverb)) | MIT |
| Styling | tailwindcss | 4.3.5 | CSS-first tokens; already in the repo | MIT |
| Primitives | radix-ui | 1.8.4 | Mature accessible primitives under shadcn; Base UI is still 1.0.0-rc.0 | MIT |
| Tables | @tanstack/react-table | 9.3.1 | Headless sorting, filters, selection; v9 is current, so specs must target v9 APIs | MIT |
| Charts | recharts | 3.11.3 | Used by shadcn charts; enough for bars, lines and meters | MIT |
| Icons | lucide-react | 1.89.0 | Already in use; one stroke family | ISC |
| Motion | CSS transitions; `motion` 15.0.2 only if a gesture needs it |  | Most motion here is state change, CSS is enough | MIT |
| Dates | date-fns, @date-fns/tz | 4.4.0, 1.5.0 | WIB display with `Asia/Jakarta`, Indonesian locale | MIT |
| QR | qrcode; BarcodeDetector with @zxing/browser fallback | 1.5.4; 0.2.1 | BarcodeDetector ships in Chrome for Android, not in Safari or Firefox ([caniuse](https://caniuse.com/mdn-api_barcodedetector)) | MIT, Apache 2.0 |
| Toasts | sonner | 2.0.8 | Accessible toasts that don't steal focus (NOTIF-004) | MIT |
| Command menu | cmdk | 1.1.1 | Keyboard search for heavy users | MIT |
| Testing | @playwright/test, @axe-core/playwright, Pest | 1.65.2, 4.14.1, 5.4.0 | E2E, automated accessibility, PHP tests | Apache 2.0, MPL 2.0, MIT |
| Typeface | Plus Jakarta Sans via @fontsource-variable | 5.3.1 | See the direction below | OFL 1.1 |

### Benchmarks

| Product | Pattern we take |
| --- | --- |
| [Linear Inbox](https://linear.app/docs/inbox) and [Priority Inbox](https://linear.app/changelog/2026-09-03-priority-inbox) | Split "needs you" from "for your information"; keyboard triage |
| [Fleetio inspections](https://www.fleetio.com/features/inspections) | Failed item carries its own photo and comment; failure alerts the responsible team at once (matches VEH-011) |
| [SafetyCulture DVIR apps survey](https://safetyculture.com/apps/dvir-app) | One item per row with pass, fail, N/A as large tap targets |
| [Snipe-IT](https://github.com/grokability/snipe-it) | Asset page that shows who holds it now and its audit trail; audit due dates |
| GitHub issues ([Primer](https://primer.style/components/state-label)) | Timeline that mixes comments, state changes and reassignments in one stream |

### Principles and standards

| Source | What we take |
| --- | --- |
| [WCAG 2.2, what's new](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/) | AA adds 2.4.11 Focus Not Obscured, 2.5.7 Dragging Movements, 2.5.8 Target Size, 3.3.8 Accessible Authentication; A adds 3.2.6 Consistent Help and 3.3.7 Redundant Entry |
| [Laws of UX](https://lawsofux.com/index.md) | Hick (short menus), Fitts (big primary actions at the gate), Jakob (familiar form patterns), Doherty (response under 400 ms or show progress) |
| [Evil Martians on OKLCH](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl) and [Harmony](https://github.com/evilmartians/harmony) | Build scales in OKLCH so lightness steps are even; check every pair with the WCAG 2 formula |

### Indonesian context

| Source | What we take |
| --- | --- |
| [UU PDP employee data overview](https://globallawexperts.com/employee-data-protection-indonesia/) and the [Constitutional Court annotation of UU 27/2022](https://s.mkri.id/public/content/infoumum/undang/pdf/Anotasi_151_UU%20No.%2027%20thn%202022%20PDP%20-hype.pdf) | Pick a lawful basis per purpose (contract or legitimate interest for HR work, not consent alone); breach notice within 3 × 24 hours; retention tied to purpose. Not legal advice; the branch's legal or HR owner signs off |
| [Plus Jakarta Sans](https://www.github.com/tokotype/PlusJakartaSans) | Indonesian-designed (Tokotype, for the +Jakarta city identity), OFL, tabular figures since v2.600 |
| Indonesian formats | `Intl` with `id-ID`: 1.250.000, Rp1.250.000, 10 Des 2026, 08.30 WIB. \[ASSUMPTION\] dates and times always carry "WIB" in the interface |

## Design direction: Serah terima yang terlihat

The portal is a relay, so every screen answers one question first: whose turn is it now. Decided at Checkpoint A (10 Dec 2026): warm grey with UT yellow and no navy (DEC-067 stands), a 30 minute permit proof, and "kamu" as the form of address. Yellow means one thing everywhere: this is where you act.

### Why this, for this portal

- The three branch problems in the brief (printer, vehicle at the gate, ADH overview) are all "who holds this and what happens next" problems, so the current holder and the next step get the top of every screen.
- UT machines and site markings use yellow to mean "look here". The portal does the same: the primary button, the "Giliran kamu" marker on a work item and the active navigation item are yellow, and nothing else is.
- Warm grey keeps every other surface quiet, so status colors and the one yellow action stand out without competing with a second brand color.

### Core palette (DEC-067 values; OKLCH scales follow in section 7)

| Token | Hex | Role | Contrast checked |
| --- | --- | --- | --- |
| Kuning UT | `#FFD500` | Primary button fill (Catat keluar included), the "Giliran kamu" flag chip, active navigation, the count badge | Arang on Kuning 12.25:1; never used as text or as the only cue on grey (1.29:1 on Kanvas) |
| Arang | `#1A1A19` | Body text, headings, secondary button outline, focus ring on light surfaces | 17.42:1 on white, 15.82:1 on Kanvas |
| Abu teks | `#5B5A56` | Secondary text and metadata | 6.27:1 on Kanvas, 6.90:1 on white |
| Kanvas | `#F4F4F2` | Page background |  |
| Panel | `#FFFFFF` | Work surfaces |  |
| Garis | `#E3E2DE` | Table rules and dividers only | Decorative; input borders use a 3:1 control border token |
| Arang gelap | `#141413` / `#1C1C1A` | Dark theme canvas and panel; the Pos at night | Kuning on `#141413` 12.96:1; text `#F2F1ED` 16.31:1 |

One correction to confirm: DEC-067 uses `#F4C400`, while the logo file (`ut-logo.png`) uses `#FFD500`. The plan uses the logo value so the interface matches the mark beside it. Both pass with Arang text (10.57:1 and 12.25:1). The official vector logo is still needed (G14).

### Type

Plus Jakarta Sans (variable, OFL) for everything, weights 400, 500, 600 and 700, with tabular figures on IDs, amounts, dates and times. Reason: it was drawn in Indonesia for the +Jakarta identity, it handles Indonesian word lengths well at 14 to 16 px, and one family keeps the system quiet next to warm grey. Runner-up: Inter, with a larger x-height for dense tables. Gate codes avoid look-alike characters (0, O, 1, I, l) when generated, so the typeface never has to tell them apart.

### Layout concept

Workspace on desktop: a narrow charcoal rail with at most five destinations, then one main column. Home is a list, not a card grid, because the job is to work down a queue.

```
┌────────┬────────────────────────────────────────────────────────────┐
│ RAIL   │ Perlu Tindakan (4)                    [Cari pekerjaan  /]  │
│Beranda │ ▌ Surat Tugas ST-2026-0142, Rizal (data simulasi)            │
│Pekerjaan ▌ Menunggu persetujuan kamu   Umur 2 hari   H-4   [Tinjau]  │
│Layanan │   Tiket IT TK-0318, Printer lantai 2                        │
│Kotak   │   Hasil dikirim, menunggu kamu cek   Umur 5 jam  [Cek hasil]│
│Lainnya │   ...                                                       │
│        │ Sedang berjalan milik kamu (6)  ›                           │
└────────┴────────────────────────────────────────────────────────────┘
▌ = yellow Giliran kamu edge, always paired with the text "Menunggu ... kamu". One button per row, named for the action.
```

Detail page: the left column holds summary, timeline and evidence; the right column holds a sticky "Langkah berikutnya" panel with the one yellow primary action. On phones the panel becomes a bottom action bar and the rail becomes a bottom bar with four items plus Lainnya.

Gate post: a separate full-screen mode, light and high-contrast by day and dark (Arang gelap) at night, camera first, the verdict as one full-width band. The proof is valid for 30 minutes and single use.

```
┌──────────────────────────────────────────────┐
│ Pos Utama   Petugas: Andi   Shift 06.00 WIB  │
│  ┌────────────────────────────────────────┐  │
│  │        [ kamera: arahkan ke QR ]       │  │
│  └────────────────────────────────────────┘  │
│  [ Ketik kode izin ]                         │
│██████████████████████████████████████████████│
│  BOLEH KELUAR   BG 1234 XY   Peminjam: Dewi  │  ← Kuning band, Arang text
│  Kode berlaku sampai 09.00 WIB (sekali pakai)│
│  [ Catat keluar ]                 (64 px)    │
└──────────────────────────────────────────────┘
```

Public front page: a left-aligned plain list of the five services, each with one line on when to use it, and "Lacak pengajuan" as a peer action. The carousel and honeycomb go away because they hide four of five choices and rely on dragging (WCAG 2.5.7). This replaces the landing parts of DEC-061 and DEC-068 when the build starts.

### Motion

Motion answers actions only. The one designed moment is the handover: when a decision is saved, the timeline step fills and the holder chip moves to the next person in 200 ms; with reduced motion it switches instantly. The brand intro (DEC-066) is retired from the workspace and kept only as a static first paint on the public page \[ASSUMPTION\], because it delays the task.

### Business rule change: permit proof valid for 30 minutes

The proof shown at the post stays single use, but its lifetime changes from 90 seconds (VEH-015, `GateService.php` line 121) to 30 minutes. What the build must change, listed for the roadmap: the `expires_at` value, VEH-015 and DEC-053 text, a new DEC entry, gate tests for expiry at 29:59 and 30:00, and the copy on the borrower's proof screen. What stays: used or expired codes are rejected, a second exit for the same trip is rejected, the officer still matches name, NRP and plate, and the WIB-day rule for the approval itself (VEH-009) is unchanged. Risk to accept: a longer window gives a shared screenshot more time to travel, so the post check of identity and plate becomes the main guard.

### Five biggest decisions (preview for section 1)

1. One work item model and one status taxonomy across all services, because the ADH overview and "Perlu Tindakan" need one language for every request.
2. Home is the "Perlu Tindakan" queue, then "Sedang berjalan", then everything else, because the brief's workspace door is defined by what is waiting.
3. Warm grey with yellow as the only accent, and yellow always means "act here", because one meaning per color keeps a busy operations screen scannable.
4. Keep Laravel 13, Inertia 3 and PostgreSQL; rebuild only the UI layer on shadcn/ui and Tailwind 4 tokens, because the numbering, reminder and gate logic are proven and March 2027 is close.
5. The gate stays fail-closed (no offline approval, per DEC-053) with a 30 minute single-use proof, and runs as an installable PWA in kiosk mode, because an outdoor shared device needs a locked, full-screen app.

### Voice: kamu

The interface addresses everyone as "kamu", matching today's public page ("Mau cek pengajuan kamu?"). To keep it respectful in a corporate setting: no slang, full sentences, and decisions written as facts ("Pengajuan ini kamu setujui pada 10 Des 2026, 14.05 WIB"). The V4 email templates open with "Yth. Bapak/Ibu"; section 9 rewrites them in the kamu voice unless you want those emails kept formal.

### Critique pass before Checkpoint A

Run by hand with Nielsen's heuristics, the Laws of UX and WCAG 2.2 AA. Fixed in this draft:

- Yellow reads 1.29:1 on Kanvas, so it never carries meaning alone: the Giliran kamu flag chip always carries its words, and the active navigation item also gets a weight change and an icon fill.
- Focus is a 2 px Arang ring with a 2 px white offset on light surfaces and a Kuning ring on dark surfaces, never a yellow ring on grey.
- Home rows first carried three buttons; cut to one named action per row (Hick, and the one primary action rule).
- The gate code input was a PIN-style field; the proof is a code, not a PIN, so it is labeled "kode izin" and kept separate from the officer PIN.
- Checked against generated-design tells: no gradient, no glow, no card grid, no all-caps eyebrow labels, no emoji navigation. The only all-caps text is the gate verdict, kept for glare legibility, with a sentence-case `aria-label` for screen readers.

### Checkpoint A decisions (10 Dec 2026)

| # | Question | Decision |
| --- | --- | --- |
| Q1 | Navy and yellow, or DEC-067 grey and yellow | Grey with yellow, no navy (DEC-067 stands) |
| Q2 | Permit proof lifetime | 30 minutes, single use (business rule change, listed above) |
| Q3 | Incremental thread | No action from this plan. This is planning only; no code or git was touched. The roadmap only says the future build starts from a tag of whatever state the repo is in then |
| Q4 | Anda or kamu | kamu |

## 1. Executive summary

The redesign turns every piece of branch work into one kind of object, a work item with one status language, one visible current holder and one next step, and shows it through three doors in a quiet grey interface where yellow only ever means "act here". Every business rule stays; the front end is rebuilt on the current Laravel 13, Inertia 3, React 19 and PostgreSQL stack, and the plan runs the pre-pilot from 15 to 26 February 2027, leaving March for the pilot and the handover around the Lebaran break (6 to 15 March 2027).

What each door becomes:

- **Halaman depan (public).** A plain list of the five services, an email code check, a stepped form with a check-answers page, a confirmation with a reference, and tracking by the same verified email.
- **Ruang kerja (workspace).** Beranda is the "Perlu Tindakan" queue. Pekerjaan is one list for every service with saved views. Every detail page leads with status, holder and "Langkah berikutnya", then the timeline and evidence.
- **Pos kendaraan (gate post).** An installable full-screen app on a paired device: camera first, one verdict band, a 30 minute single-use proof, and no offline approvals.

What stays exactly as it is: roles, capabilities and policies; the concurrency-safe letter counter; the V4 reminder engine; gate locks and idempotency; private attachments; WIB handling; the audit trail.

### The five biggest decisions

| # | Decision | Why |
| --- | --- | --- |
| 1 | One work item model and one status taxonomy for all services | The ADH overview, "Perlu Tindakan" and the inbox need one language; today each module has its own labels, including English ones ("Close", "Ready for Test") |
| 2 | Beranda is the "Perlu Tindakan" queue, not a dashboard | The workspace door is defined by what waits on you; the 8 Dec audit measured an 8-section, 4,699 px phone home where the work sank below navigation (UXA-09) |
| 3 | Warm grey with UT yellow as the only accent, and yellow always means "act here" | Cryo's Checkpoint A decision (DEC-067 stands); one meaning per color keeps a busy operations screen scannable |
| 4 | Keep the backend and rebuild only the UI layer on shadcn/ui and Tailwind 4 tokens | The numbering, reminder and gate logic are proven and tested; March 2027 leaves no room for a backend rewrite |
| 5 | The gate is a fail-closed PWA with a 30 minute single-use proof | Files forbid offline approval (DEC-053); Cryo set the 30 minute window at Checkpoint A; an outdoor shared device needs a locked full-screen app |

### What decides the date

The critical path is not the code. It is the branch's inputs: validated employee, supervisor, vehicle and asset data, the official starting letter number, signed P2H and cash-out procedures, a domain with HTTPS and an authorized email sender. Requests for all of them go out in week 0 (section 15). If any arrives after Thu 4 Feb 2027, the pre-pilot moves to Tue 16 to Wed 24 Mar, after Lebaran, and the pilot passes to the next owner (15.3); the rollback plan keeps today's build one tag away throughout.

### What this plan does not claim

No user sessions have run yet (all 12 sessions in `docs/pilot/usability-sessions.csv` are `not_run`), and time saved, adoption and user counts are unmeasured. Every figure in mockups is labeled "data simulasi". The pre-pilot sets learning goals and captures baselines instead of promising improvements (section 16).

## 2. Experience principles

Six principles decide every disputed layout, label and interaction; each is tied to a rule in the brief or the files, and each has a test a reviewer can apply in seconds.

| # | Principle | This | Not that | Test |
| --- | --- | --- | --- | --- |
| 1 | **Giliran siapa, jelas sekilas.** The current holder and the next step come before anything else. | A ticket detail opens with "Menunggu kamu cek hasil perbaikan printer" and the PIC's name | Status buried at the bottom of a long timeline, or only a color | Cover everything below the first 200 px: can you say who acts next? |
| 2 | **Satu layar, satu tindakan utama.** One yellow button per screen, named for the action. | Approval panel: yellow "Setujui", quiet "Tolak dengan alasan" | Approve, Reject, Return and Forward as four equal buttons | Count the yellow buttons: exactly one, or none on a read-only screen |
| 3 | **Bahasa pekerjaan, bukan bahasa sistem.** Labels name the work in plain Indonesian. | "Menunggu kamu cek hasil" | `awaiting_verification`, "Close", "Ready for Test" | No English status words and no database terms on any screen |
| 4 | **Tidak ada jalan buntu.** Every screen says where you are, what just happened and what is next. | After sending: reference TK-0318, "Tim IT akan menunjuk PIC", link to follow it | A toast saying "Berhasil disimpan" and an empty form | Every empty, error and success state names a next action |
| 5 | **Keputusan dikonfirmasi server.** Business decisions show only what the server confirmed; small reversible actions can be instant. | The letter number appears after the counter issues it; marking a notification read is instant | A predicted letter number, or "Disetujui" shown before the save returns | Approve, issue a number, record an exit: no optimistic UI |
| 6 | **Siap di lapangan.** Built for a mid-range Android phone in sunlight, on 4G, held in one hand. | Gate verdict band, 64 px buttons, photo upload that survives a dropped connection | A desktop table squeezed onto a 360 px screen | Run the flow on a phone at arm's length outdoors before calling it done |

The voice of all six is "kamu": direct, polite, no slang, decisions stated as facts (Checkpoint A decision).

## 3. Users and jobs

Nine roles share one job: move a piece of branch work to its next owner without losing what was asked, decided or proven. No user sessions have run yet, so pains below come from the brief, the source requirements and the 8 Dec 2026 audit (UXA-01 to UXA-16), and frequency, device and environment are \[ASSUMPTION\] until the week 0 interviews confirm them.

| Role | Top jobs | Frequency \[ASSUMPTION\] | Device and setting \[ASSUMPTION\] | Done looks like | Pain today (source) |
| --- | --- | --- | --- | --- | --- |
| Pegawai / Pemohon (incl. mechanics) | Report an IT problem or a field finding; borrow a shared vehicle with P2H; submit a Surat Tugas; follow status; accept or reject a fix | A few times a month; P2H on each loan day | Phone in the workshop or yard; office staff on desktop | Sent with a reference, knows who holds it and when to check back, accepts the fix in the same report | "Printer rusak: siapa yang menangani, kapan dicoba lagi?" (brief); 4 of 5 services hidden behind a carousel or honeycomb (UXA-12) |
| Tim IT | Triage the team queue, assign a PIC, send the result, keep asset data right, run stock taking | Daily | Desktop at the desk, phone at the broken device | Reporter accepted the result; asset holder matches reality | Rows repeat full-weight "Lihat detail" buttons and "Close" reads as a verb (UXA-11); no queue counts in navigation (P1 leftover) |
| Tim GA / Maintenance / K3 | Receive findings for the team, assign a PIC, upload mandatory photo evidence; vehicle master and approvers if granted | Daily to weekly | Phone in the field | Finding closed after the reporter accepts the photo evidence | Evidence capture and resume on phone across dropped connections (DEC-048) |
| Secretary | Register outgoing letter numbers; correct or void with a reason; publish branch information | Daily | Desktop | Number issued at once in `JENIS/NOMOR/1300-A/TAHUN`, copied into the letter, never duplicated | Register lived in spreadsheets before LETTER-002; letter detail lacks a summary block (P1 leftover) |
| Cashier | Watch approved Surat Tugas, print the PDF, record ST processed and cash-out before departure | Several per week | Desktop with a printer | "Administrasi selesai" before the H-1 16.00 WIB target | Two checkpoints and a 3-hour reminder cycle must read as one task, not two (V4 9.5) |
| ADH | See open work across vehicles, findings, assets and IT tickets; drill into any number; give final ST approval; read all letters | Daily | Desktop in the office, phone between meetings | Knows what is stuck and who holds it without opening each request; own approvals done | "ADH has no overview of open work" (brief); unbalanced dashboard panels (UXA-10) |
| Approvers (SPV, SDH, PDH, BM, unit approvers) | Approve or reject vehicle loans for assigned units and Surat Tugas steps, with reasons | Daily to weekly | Phone | Decision saved with reason, requester told, reminders stop | Must judge 19-item P2H and photos on a phone; reminders must not stack (V4 9.4) |
| Security | Check the permit at the post, match person, NRP and plate, record exit and entry, log mismatches | Many times per shift | One shared device at an outdoor post | Exit recorded only for a valid, unused proof; a mismatch recorded and the proof spent | "Izin versus kondisi kendaraan di pos" (brief); a lost connection must never look like approval (VEH-008) |
| Pengelola sistem (Superadmin, Developer, admins) | Accounts, teams, capabilities, gate devices and officers, data readiness, email deliveries, feedback triage | Weekly | Desktop | The right people hold the right access, audited | Admin work spread across five separate pages |

### What people use instead of the portal

The real competitors are habits, not products: chat groups and phone calls for requests and approvals, the paper P2H checklist, the paper Surat Tugas form (`form st.pdf`, an A6 scan) and spreadsheet letter registers. Switching only happens when the push (lost requests, "siapa yang pegang?") and the pull (one place to check) beat anxiety (a new approval tool, personal data) and habit (chat). Two design consequences: every work item gets a "Salin tautan" action so people can paste it into the chats they already use (the link still needs login or email verification), and every decision screen states exactly what the decision does before it is made.

### Role and capability matrix

Capabilities come from assignments and grants, never from a job title alone (AGENTS.md, AUTH-002). Columns follow the brief.

| Role | View | Create | Approve | Act | Administer |
| --- | --- | --- | --- | --- | --- |
| Pegawai / Pemohon | Own requests, published information | Every service; letters need an account | None | Accept or reject a fix on own report; cancel own vehicle request before a decision | None |
| Tim IT | Team tickets, assets, campaigns | Every service | Asset claims and conflicts | Assign, reassign, resolve IT tickets; confirm stock | Asset master if `manage_assets` |
| Tim GA / Maint / K3 | Team findings | Every service | None | Assign, reassign, resolve findings | Vehicles and approvers if `manage_vehicles` |
| Secretary | All letters | Letters | None | Correct and void letters with a reason | Information if `manage_information` |
| Cashier | Branch Surat Tugas | Every service | None | Record ST processed and cash-out; print PDF | None |
| ADH | Cross-department operations, all letters (read only) | Every service | Final Surat Tugas step; vehicles if assigned | Broadcast if allowed | None |
| Approvers | Requests assigned to them | Every service | Assigned vehicle units; their Surat Tugas step | None | None |
| Security | Vehicle status, permits, borrower at the post | None | Never | Record exit, entry and mismatch on a paired device | None |
| Pengelola sistem | Admin areas granted | Every service | Never by role | Feedback status (Superadmin, Developer) | Accounts, teams, capabilities, devices, officers |

### Research before and during the build

One short story-based interview per role in week 0 and 1 ("ceritakan terakhir kali kamu..."), and one contextual visit to the gate post during a shift change, confirm or replace every \[ASSUMPTION\] in the table above. Usability rounds use 3 to 5 people per role group, run by someone other than Cryo, because the builder cannot watch neutrally.

## 4. Information architecture

Everything a person can ask for or act on is a **Pekerjaan** (work item) with the same eleven fields, eight statuses and one URL shape, whichever service created it. The model is a read projection over the existing module tables, so no business table, policy or migration history changes.

### One object model: Pekerjaan

| Field | Interface label | Meaning | Comes from |
| --- | --- | --- | --- |
| `ref` | Nomor | Short display reference, for example TK-2612-0318 | New counter per type and month, issued with the same row-lock pattern as letter numbers; today ST uses `ST-YYYYMM-ULID` and other modules show database IDs \[proposal, backend addition\] |
| `type` | Jenis | Tiket IT, Temuan, Pinjam Kendaraan, Surat Tugas, Nomor Surat, Klaim Aset, Feedback | Module |
| `requester` | Pemohon | Name, NRP and email snapshot at submission, or the account | Existing snapshots (VEH-004, ST route snapshot, GuestApplicant) |
| `holder` | Pemegang | The person or team that must act next: "Tim IT (belum ada PIC)", "Budi (PIC)", "Pemohon", "SDH: Hendra", "Cashier" | Derived from stage, assignment and approval step |
| `status` | Status | One of eight canonical statuses (below) | Mapped from module state |
| `stage` | Tahap | Service-specific sentence, for example "Menunggu persetujuan SDH (2 dari 3)" | Mapped from module state |
| `my_turn` | Giliran kamu | True when the viewer has an allowed action now | Server policies; never computed in the browser |
| `clock` | Umur, Target | Age from the original submission; target or H-n for Surat Tugas | `submitted_at`, departure date (V4 9.1) |
| `timeline` | Riwayat | Append-only events with actor, time in WIB and reason | Existing audit and event tables |
| `evidence` | Bukti | Photos and files with kind (kondisi, hasil, PDF) | Private attachments, policy-checked per access |
| `actions` | Langkah berikutnya | The allowed actions for this viewer, first one primary | Server policies, sent with the page |

Implementation in one line: a `WorkItem` projector per module plus a SQL view (`work_items_v`, `UNION ALL` over modules) for lists and counts, while detail pages keep calling each module's service.

### One status taxonomy

Eight statuses cover every service; color is never the only cue, each status has its own icon shape and its label is always visible. Two flags sit beside the status: **Giliran kamu** (yellow, per viewer) and **Lewat target** (red text with an alarm icon, Surat Tugas and overdue only).

| Status | Means | Tone token | Icon (Lucide) |
| --- | --- | --- | --- |
| Draf | Saved, not sent yet | `status-netral` (grey fill) | `pencil-line` |
| Menunggu | Someone else must act: assign, approve, verify, check | `status-menunggu` (grey outline) | `clock` |
| Diproses | Someone is working on it | `status-diproses` (teal) | `circle-dot` |
| Selesai | Reached its final good state | `status-selesai` (green) | `circle-check` |
| Ditolak | A decision said no, with a reason | `status-ditolak` (red) | `circle-x` |
| Ditahan | Blocked by a condition: unit not roadworthy, feedback blocked | `status-ditahan` (orange) | `octagon-alert` |
| Dibatalkan | Cancelled by the requester, or a letter number voided (still reserved) | `status-netral` | `circle-slash` |
| Kedaluwarsa | Out of date: a stale vehicle request or an expired proof | `status-netral` | `hourglass` |

How each service maps (stage sentences in the kamu voice):

| Service | Module state to status and stage |
| --- | --- |
| Tiket IT, Temuan | no PIC: Menunggu, "Menunggu Tim IT menunjuk PIC"; `assigned`, `in_progress`: Diproses, "Dikerjakan Budi"; `awaiting_verification`: Menunggu, "Menunggu pemohon cek hasil" (Giliran kamu for the reporter); reporter rejects: Diproses, "Dikerjakan ulang, hasil ditolak pemohon"; `closed`: Selesai |
| Pinjam Kendaraan | draft: Draf; held: Ditahan, "Tidak layak jalan, tim terkait sudah diberi tahu"; `pending`: Menunggu, "Menunggu persetujuan Hendra Wijaya"; `approved` today: Diproses, "Disetujui untuk hari ini", then "Di luar sejak 08.12 WIB" or "Sudah masuk 15.40 WIB"; `approved` on a past WIB day: Selesai, "Izin 10 Des berakhir"; `rejected`: Ditolak; `cancelled`: Dibatalkan; `stale`: Kedaluwarsa, "Perlu diperbarui". Responsibility for the unit is shown on the vehicle, not as a status (VEH-006, VEH-007) |
| Nomor Surat | issued: Selesai, "Nomor terbit"; corrected: Selesai with a "Dikoreksi" history entry; void: Dibatalkan, "Nomor dibatalkan, tetap dicadangkan" |
| Surat Tugas | step pending: Menunggu, "Menunggu persetujuan SDH (2 dari 3)"; `rejected`: Ditolak; ADH approved: Diproses, "Siap diproses Cashier"; ST processed: Diproses, "ST diproses, menunggu kas keluar"; `completed`: Selesai, "Administrasi selesai"; past departure while open: Lewat target flag |
| Klaim Aset | pending: Menunggu, "Menunggu Tim IT memeriksa"; conflict: Menunggu, "Bentrok alokasi, alokasi lama tetap berlaku"; approved: Selesai; rejected: Ditolak |
| Feedback | `backlog`: Menunggu; `in_progress`, `dev_done`, `re_open`: Diproses; `ready_for_test`: Menunggu, "Siap diuji pelapor"; `closed`: Selesai; `blocked`: Ditahan |

One derived display state needs care: an approved vehicle request on a past WIB day shows as Selesai because the day's permit is over, which is a reading of existing data, not a new rule.

### Sitemap per door

&#91;embedded content: sitemap · 3 doors, 23 pages, one shared work item layer\]

The public door and the gate post are thin: both hand everything to the same work items the workspace shows, so a request sent from the front page lands in the team's Pekerjaan list with no copy step. Beranda is the one highlighted page because it is where every role starts.

### Navigation per role

The rail (desktop) and bottom bar (phone) hold at most five destinations, chosen from the person's capabilities; anything else lives under **Lainnya**, and Pengaturan, Bantuan and Keluar sit in the account menu.

| Role | Five destinations | Beranda shows first |
| --- | --- | --- |
| Pegawai / Pemohon | Beranda, Pekerjaan, Layanan, Kotak masuk, Lainnya | Fixes waiting for you to check, then your open requests |
| Tim IT | Beranda, Pekerjaan, Aset, Layanan, Kotak masuk | Team tickets with no PIC, tickets assigned to you, asset claims |
| Tim GA / Maint / K3 | Beranda, Pekerjaan, Kendaraan (if granted), Layanan, Kotak masuk | Team findings with no PIC, findings assigned to you |
| Secretary | Beranda, Surat, Pekerjaan, Layanan, Kotak masuk | "Daftarkan nomor surat" and today's numbers |
| Cashier | Beranda, Surat Tugas, Pekerjaan, Layanan, Kotak masuk | Siap diproses, Menunggu kas keluar, Lewat target |
| ADH | Beranda, Dasbor, Pekerjaan, Surat, Kotak masuk | Decisions waiting for you, then a one-line branch summary linking to Dasbor |
| Approvers | Beranda, Pekerjaan, Layanan, Kotak masuk, Lainnya | Decisions waiting for you, ordered by H-n and age |
| Security | Pos app only (Pindai, Riwayat shift); workspace "Status kendaraan" only with `view_security` | The scanner |
| Pengelola sistem | Beranda, Kelola, Feedback, Pekerjaan, Kotak masuk | Data readiness gaps, new feedback, failed emails |

### URL scheme

Short Indonesian paths, one canonical URL per work item built from its reference, and filters in the query string so any list (and any dashboard number) can be shared. Old paths answer with a 301 redirect for one release so existing links and tests keep working.

| Path | Page | Door |
| --- | --- | --- |
| `/` | Pilih layanan | Public |
| `/ajukan/{jenis}` then `/identitas`, `/langkah/{n}`, `/cek` | Identity, stepped form, check answers (`jenis`: tiket-it, temuan, pinjam-kendaraan, surat-tugas, feedback) | Public |
| `/terkirim/{nomor}` | Confirmation | Public |
| `/lacak`, `/lacak/{nomor}` | Verify email, then tracking | Public |
| `/masuk` | Staff sign in | Workspace |
| `/beranda` | Perlu Tindakan | Workspace |
| `/pekerjaan?tampilan=&jenis=&status=&pemegang=&urut=` | All work, saved views | Workspace |
| `/pekerjaan/{nomor}` | Work item detail | Workspace |
| `/layanan`, `/layanan/{jenis}/baru` | Service catalog and new request | Workspace |
| `/kotak-masuk?tab=tindakan` or `tab=info` | Inbox | Workspace |
| `/dasbor` | ADH dashboard; every number links to `/pekerjaan?...` | Workspace |
| `/surat`, `/surat/baru`, `/surat/{id}` | Letter register | Workspace |
| `/aset`, `/aset/{nomor}`, `/aset/stock-opname/{id}` | Assets and stock taking | Workspace |
| `/kelola/akun`, `/kelola/tim`, `/kelola/kendaraan`, `/kelola/pos`, `/kelola/kesiapan-data`, `/kelola/email` | Admin | Workspace |
| `/pengaturan`, `/bantuan` | Settings, help | Workspace |
| `/pos` | Gate post app (device cookie scoped to `/pos`) | Gate |

### Search, filters and saved views

- **Search** opens with `/` or Ctrl K and finds work items by nomor, title, requester name, plate number and letter number; NRP is searchable only by roles already allowed to see it. Results are grouped by type and filtered by server policy before they leave the server.
- **Filters** are chips above every list: Jenis, Status, Pemegang, Tim, Tanggal, Target (H-n) and Departemen, each written to the URL.
- **Saved views**: each role starts with system views ("Giliran saya", "Tim saya: belum ada PIC", "Lewat target", "Selesai 7 hari terakhir") and can save its own, stored per account. Default sort: Giliran kamu first, then oldest first, so nothing old starves.

### Notification center: Kotak masuk

- Two tabs: **Perlu tindakan** (an item leaves the tab when the action is done, not when it is read) and **Info**, following Linear's priority split.
- Grouped Hari ini, Kemarin, Minggu ini, Sebelumnya in WIB; each row shows type icon, one-line title, nomor, time and an unread dot.
- An item is marked read after its destination opens successfully (NOTIF-004). "Tandai semua dibaca" exists on Info only.
- Channels stay as planned: in-app, email through the authorized sender, and opt-in browser notifications while the portal is open (NOTIF-006). No new channels.

### Glossary of interface terms

| Use | Means | Avoid |
| --- | --- | --- |
| Pekerjaan | Any work item, in lists and navigation | Kasus, record, item |
| Pengajuan | A request, from the requester's side | Permohonan, submission |
| Laporan | A Tiket IT or Temuan, from the reporter's side | Kasus |
| Pemohon | The person who asked | User, pelapor (except in Temuan copy) |
| Pemegang | Who must act next | Assignee, owner |
| PIC | The named person handling a ticket or finding | Petugas, handler |
| Giliran kamu | You can act on this now | Pending, to-do |
| Langkah berikutnya | The panel with the allowed actions | Aksi, actions |
| Riwayat | Timeline of events | Log, histori, audit |
| Bukti | Photos and files that prove a state | Lampiran (except in upload controls) |
| Kode izin | The 30 minute single-use proof shown at the post | QR saja, token, PIN |
| PIN | The officer's personal shift PIN | Password, kode |
| P2H | Daily vehicle inspection before first use | Checklist kendaraan |
| Pemeriksaan cepat | The shorter check for later uses on the same day | Quick check |
| Nomor surat | `JENIS/NOMOR/1300-A/TAHUN` | Kode surat |
| Kas keluar | Cashier's recorded cash-out before departure | Pencairan, transfer |
| Administrasi selesai | Both Cashier checkpoints recorded | Lunas, selesai perjalanan |
| Stock opname | Periodic asset count | Stock taking, audit aset |
| Data simulasi | Fictional data in test environments and mockups | Demo, dummy |

## 5. Flows and state machines

Nine flows are drawn on the [flows whiteboard](https://claude.ai/artifact/KYM2LFkAGqiDP9V9rHGsKz), each traced from the code's real states on 10 December 2026. The redesign changes how work looks and moves between people, not what the rules allow. The one rule change is yours from Checkpoint A: the gate proof lasts 30 minutes and stays single use.

The board covers the object model, the doors and addresses, navigation per role, Surat Tugas, Pinjam Kendaraan, the Pos, the public identity code, Tiket IT and Temuan, Nomor Surat, Feedback & Bug, and Aset. On it, gray is open, green is done, pink is stopped, yellow notes hold rules, and a dashed arrow means the system acts on its own.

### Gate offline behavior

The Pos stays fail-closed, so the single-use rule and the 30-minute window cannot break. The device never stores permits; with no connection the screen says "Tidak dapat diverifikasi" and offers Coba lagi. A lost reply is the risky case: the record exists, but a retry would see a used proof. The plan adds an idempotency key to Catat keluar and Catat masuk, so the retry returns the first result. When the network stays down, the officer follows the fallback SOP: phone the approver and write it in the post book. An admin later appends a position correction with a reason; nothing is edited in place.

### Edge cases

| Flow | Edge case | What happens | Source |
| --- | --- | --- | --- |
| Surat Tugas | An assignment changes while the requester fills the form | Kirim is refused: "Penugasan berubah. Muat ulang dan tinjau kembali rute persetujuan." | Workflow.php route token |
| Surat Tugas | Two approvers act on one step, or one taps twice | The second gets "Tahap ini sudah diputuskan." and the page refreshes | Workflow.php |
| Surat Tugas | An approver rejects | Reason of 30 to 500 characters; every later step closes as not reached | V4 spec, Workflow.php |
| Surat Tugas | The requester fixes a rejected request | Ajukan ulang creates a new request linked to the rejected one; the old one stays as evidence | Workflow.php previous\_id |
| Surat Tugas | Departure passes while a step is open | Lewat target flag; reminders every 3 h, 07.00 to 21.00 WIB | V4 9.1 to 9.5 |
| Surat Tugas | Cashier marks cash out before ST processing | Refused: "Konfirmasikan pemrosesan ST terlebih dahulu." | Workflow.php |
| Pinjam Kendaraan | The P2H answer is unsafe | Ditahan; approver and requester are told; Perbarui P2H reruns the check | VehicleService |
| Pinjam Kendaraan | Another request for the same unit is approved first | Older waiting requests become Kedaluwarsa with "Perlu diperbarui" | VehicleService snapshot version |
| Pinjam Kendaraan | Approval while the unit is outside with someone else | Refused until the unit is back and the next approval moves responsibility | VehicleService, VEH-006 |
| Pinjam Kendaraan | The unit is not used that day | The request ends as Selesai when the WIB day ends | Status mapping, section 4 |
| Pos | No connection at scan | "Tidak dapat diverifikasi"; Coba lagi; fallback SOP | DEC-053 |
| Pos | The reply is lost after a good scan | The idempotency key returns the first result, with no second record | New in this plan |
| Pos | The requester opens a second proof | The earlier unused proof expires at once | GateService |
| Pos | A proof older than 30 minutes | Refused with the reason on screen | Checkpoint A decision |
| Pos | The device sits idle | Locks after 15 minutes; PIN again; a shift ends after 12 h | GateService |
| Public door | Five wrong codes, or 10 minutes pass | The code stops working; a new one can be sent within 3 sends per 10 minutes | GuestIdentityController |
| Public door | An ST requester is not in the master directory | Stops with "hubungi admin"; no code is sent | docs/26, G9 |
| Tiket IT, Temuan | The case went to the wrong team | Alihkan tim with a reason; PIC cleared; history kept | CaseService |
| Tiket IT, Temuan | The reporter rejects the result | Back to Diproses with the same PIC and the reason | CaseService |
| Nomor Surat | Double tap or network retry | The same number comes back | Idempotency key |
| Nomor Surat | Wrong data on an issued number | The Secretary corrects it with a reason; the number stays | DEC-057 |
| Nomor Surat | A number is no longer needed | The Secretary voids it with a reason; it is never reused | DEC-057 |
| Aset | A claim conflicts with an allocation | Waits for Tim IT; the old allocation stays until the decision | AssetService |
| Feedback | The team sets an unexpected status | The code allows it; the screens offer only the drawn next steps | \[ASSUMPTION\] |

Two gaps stay open on the board and in section 17: whether a reporter can cancel a ticket or finding, and whether a requester can withdraw a Surat Tugas. The code has neither today.

## 6. Screens

The [key screens canvas](https://claude.ai/artifact/SmiXVFhgypFzRFNKpM8Wnv) holds 14 annotated wireframes at real size: 12 phone screens at 390 px wide and 2 desktop screens at 1440 px. They are built from the design system's own tokens, fonts and components and the official logo files, so each one shows what section 7 specifies rather than a sketch of it. The grey note under each screen is its annotation, repeated with sources in 6.3. Every name, number, date and amount on them is data simulasi. The frozen moment is Kamis, 10 Desember 2026, around 14.00 WIB (the night Pos screen is 21.14 WIB), so every age, H-n and reminder time can be checked against V4 section 9.

### 6.1 Six templates

Every page uses one of six templates, and a new page picks its template before it gets a design. Reason: a template fixes the layout, the states and the place of the one primary action once, so a new module cannot drift from the rest.

| Template | Used by | Phone | Desktop | Where the primary action sits |
| --- | --- | --- | --- | --- |
| Daftar kerja | Beranda, Pekerjaan, Kotak masuk, the Surat Tugas queues, Aset, Kelola lists | Stacked work item rows; filters open in a sheet | Table first, queue chips with counts, filters in one row, saved views | Nowhere: each row opens with a quiet link ("Tinjau", "Proses"), so a list never carries a yellow button |
| Detail | Every work item: ST, KD, TK, TM, nomor surat, Feedback | Summary, Rincian, Rute persetujuan, Riwayat; the ActionBar is pinned to the bottom while it is your turn | Content on the left, the "Langkah berikutnya" panel on the right | The ActionBar on a phone, the panel on a desktop |
| Formulir bertahap | The public forms, Surat Tugas, Pinjam kendaraan, nomor surat | One group of questions per step, "Langkah n dari m", draft kept | The same steps in one centered column | "Lanjut", then "Kirim ..." on Periksa jawaban |
| Hasil | After a submission or a decision, and the error pages | What happened, the reference number, what happens next | The same, centered | "Lacak laporan" or "Buka pekerjaan berikutnya" |
| Pos | Pasang perangkat, Mulai shift, Pindai, Hasil pindai, Riwayat shift | Full height, verdict band, plate, two checks, buttons pinned to the bottom; light by day, dark at night | Not used | "Catat keluar" or "Catat masuk" |
| Kelola | Pengguna, Kendaraan, Perangkat dan petugas pos, Kesiapan data, Pengiriman email, Kelola informasi | List, then a full page edit | Table plus a side sheet | "Simpan" at the foot of the sheet |

### 6.2 Every page today has a place

The Phase 0 inventory, door by door, with the template each page moves to. No page is dropped and no role loses a screen it has today.

| Door | Pages after the redesign | Templates |
| --- | --- | --- |
| Halaman depan | Layanan cabang (five services), identity and Kode dari email, Lapor masalah IT, Laporkan temuan, Pinjam kendaraan, Surat Tugas (form and own list), Feedback dan bug portal, Periksa jawaban, Terkirim, Lacak pengajuan and its detail, Daftar kendaraan | Daftar kerja, Formulir bertahap, Hasil, Detail |
| Masuk | Masuk; error pages 403, 404, 419, 500 and 503 | Hasil |
| Ruang kerja | Beranda, Pekerjaan, Layanan, Kotak masuk, Profil, Pengaturan, Informasi cabang, Pelatihan dan pencapaian | Daftar kerja, Detail |
| Modul kerja | Tiket IT, Temuan, Pinjam kendaraan, Nomor surat keluar, Surat Tugas (with Pendaftaran and the Cashier queues), Aset, Konfirmasi perangkat (stock opname), Feedback dan bug, Status kendaraan | Daftar kerja, Detail, Formulir bertahap |
| ADH | Dasbor | Daftar kerja, with the dataviz rules of section 7 |
| Kelola | Pengguna, Kendaraan, Perangkat dan petugas pos, Kesiapan data, Pengiriman email, Kelola informasi and Pelatihan dan pencapaian | Kelola |
| Pos | Pasang perangkat, Mulai shift (PIN), Pindai, Hasil pindai (Bukti sah, Tidak sah, Tidak dapat diverifikasi), Riwayat shift | Pos |

### 6.3 The 14 key screens

They cover every door, both devices, both themes and the moments that decide whether people trust the portal: a decision, a rejection, a handover, a wrong code, a result and the gate verdict.

| # | Screen | Who, when | The one primary action | What the wireframe decides |
| --- | --- | --- | --- | --- |
| 1 | [Beranda: Perlu tindakan](https://claude.ai/artifact/SmiXVFhgypFzRFNKpM8Wnv#artboard-Main.dc.html) | Hendra Wijaya (SDH) opens the portal from a reminder | None in the list; each row opens with "Tinjau" | Rows sort by nearest departure, then waiting time (V4 section 7). Each row shows the status as icon and word, the "Giliran kamu" flag, who holds it and the H-n clock. "Sedang berjalan" keeps the person's own open requests in view, so Beranda is never empty for someone with nothing to decide. |
| 2 | [Surat Tugas: giliran kamu menyetujui](https://claude.ai/artifact/SmiXVFhgypFzRFNKpM8Wnv#artboard-StDetail.dc.html) | The same SDH, deciding ST-2612-0012 | "Setujui", beside "Tolak dengan alasan" | A summary answers who, where and when before any detail. The reminder line shows the monitoring fields of V4 section 9.4: age (hari ke-4), H-2, the target and the next reminder, 17.00 WIB, three hours after the 14.00 one (V4 section 9.3). The route names every approver and marks "(kamu)". The consequence sits above the buttons because approval has no undo (section 8), and "Setujui" opens a short sheet that repeats it and takes an optional note, as V4 section 7 asks (6.5). |
| 3 | [Tolak dengan alasan](https://claude.ai/artifact/SmiXVFhgypFzRFNKpM8Wnv#artboard-StTolak.dc.html) | The SDH decides to reject | "Tolak pengajuan", in red and never yellow | A reason sheet instead of a "Yakin?" dialog. It states the consequence first: the request ends and the employee can submit a new one (V4 section 7). It asks for 30 to 500 characters (StTaskController), counts as you type, and says the employee will read the reason. "Batal" returns focus to "Tolak dengan alasan". |
| 4 | [Setelah disetujui: diteruskan ke ADH](https://claude.ai/artifact/SmiXVFhgypFzRFNKpM8Wnv#artboard-StDiteruskan.dc.html) | Right after "Setujui" | "Buka pekerjaan berikutnya" | The server confirms, then the screen shows it: the time, the new holder and the updated route. The reminder line says this person's reminders have stopped (V4 section 9.4). The next item is one tap away, so the decision never ends in a dead end. |
| 5 | [Kotak masuk](https://claude.ai/artifact/SmiXVFhgypFzRFNKpM8Wnv#artboard-KotakMasuk.dc.html) | Anyone, between tasks | None; each item opens its work | Two tabs, "Perlu tindakan" and "Info". An item leaves "Perlu tindakan" when the work is done, not when it is read. Each reminder says when the next one comes, using the same rule as screen 2. |
| 6 | [Tiket IT: cek hasil perbaikan](https://claude.ai/artifact/SmiXVFhgypFzRFNKpM8Wnv#artboard-TiketCekHasil.dc.html) | The person who reported it, signed in, after the PIC marks the fix done | "Terima hasil", beside "Tolak hasil" | The requester's turn: the evidence comes first, then the decision. "Terima hasil" closes the ticket; "Tolak hasil" asks for a reason and sends it back to the PIC (CaseService verify). |
| 7 | [Cashier: antrean Surat Tugas](https://claude.ai/artifact/SmiXVFhgypFzRFNKpM8Wnv#artboard-CashierAntrean.dc.html) | Dewi Lestari (Cashier) at a desk | None; rows open with "Proses" | Table first, as V4 section 10.1 asks, with the queues it names plus Lewat target. V4 calls the second queue Menunggu Cash-out; the glossary term is kas keluar. Filters sit in one row and a view can be saved. Order: past target first, then nearest departure. The age column never wraps. |
| 8 | [Cashier: dua konfirmasi](https://claude.ai/artifact/SmiXVFhgypFzRFNKpM8Wnv#artboard-CashierDetail.dc.html) | The Cashier, on ST-2612-0009 (H-1) | "Konfirmasi ST diproses" | Two checkpoints in order: "Catat kas keluar" stays locked until ST diproses (StTaskController). The portal never issues the ST, so the official number is optional text. The three hour cycle started at final ADH approval at 11.30, so the next reminder is 14.30 (V4 section 9.5). PDF and print are available from final approval (V4 section 10.4). The amount field appears only if finance confirms the policy: V4 section 10.2 allows an actual amount "if supported by company policy", and the code stores none today (section 17). |
| 9 | [Halaman depan: lima layanan](https://claude.ai/artifact/SmiXVFhgypFzRFNKpM8Wnv#artboard-PublikBeranda.dc.html) | Siti Rahma from the Parts department, without an account | Each service row; "Lacak pengajuan" is secondary | Five services, one line each. Surat Tugas is for employees in the branch directory and is verified by an email code (V4 section 3). Help sits in the same place on every public page (WCAG 3.2.6). |
| 10 | [Kode dari email](https://claude.ai/artifact/SmiXVFhgypFzRFNKpM8Wnv#artboard-PublikKode.dc.html) | Siti, after typing a wrong code | "Lanjut" | Facts from GuestIdentityController: a code lasts 10 minutes, allows 5 tries and can be sent 3 times in 10 minutes. The error state is drawn. Today the server answers "Kode tidak cocok." with no count; showing the tries left needs the count in the response, a small change. Paste works and there is no puzzle (WCAG 3.3.8). |
| 11 | [Periksa jawaban](https://claude.ai/artifact/SmiXVFhgypFzRFNKpM8Wnv#artboard-PublikPeriksa.dc.html) | Siti, before sending | "Kirim laporan" | Check answers before sending (GOV.UK pattern). Every group has "Ubah". The verified email cannot change here without a new code. The line above the button says where the report goes. |
| 12 | [Laporan terkirim](https://claude.ai/artifact/SmiXVFhgypFzRFNKpM8Wnv#artboard-PublikTerkirim.dc.html) | Siti, after sending | "Lacak laporan" | The report number is the largest thing on the page. What happens next is a real sequence, so it is numbered. A quiet link leads back to the front page. |
| 13 | [Pos siang: bukti sah](https://claude.ai/artifact/SmiXVFhgypFzRFNKpM8Wnv#artboard-PosBuktiSah.dc.html) | Yogi Pratama (officer), day shift | "Catat keluar" | Verdict band with icon and word, the plate at 40 px. The officer ticks both checks first, as GateService already requires. The buttons are pinned within thumb reach and the whole decision fits 390 by 844 with no scrolling. The proof lasts 30 minutes and is single use (Checkpoint A). |
| 14 | [Pos malam: tidak dapat diverifikasi](https://claude.ai/artifact/SmiXVFhgypFzRFNKpM8Wnv#artboard-PosTidakTerverifikasi.dc.html) | Ahmad Fauzi (officer), night shift, connection lost | "Coba lagi" | Night uses the dark theme. The Pos fails closed and the device never stores permits (section 5). After "Coba lagi" the SOP takes over: phone the approver and write it in the post book. |

### 6.4 States drawn and states specified

The canvas draws twelve states: a work list, your turn, success after a decision, a destructive sheet, a wrong code, check answers, a result, a locked step, past target, a valid verdict, cannot verify while offline, and the night theme. Section 8 specifies the rest without drawing them: loading skeletons, empty lists, the two 409 conflicts, an expired session, the TIDAK SAH verdict, server errors and slow uploads. Each one starts from a drawn screen, listed below.

### 6.5 Screens not drawn and where they start

| Screen | Starts from | What changes |
| --- | --- | --- |
| Pekerjaan (team list) | Screen 1 | Chips for "Semua", "Belum ada PIC" and "Saya PIC"; no "Sedang berjalan" |
| Lapor masalah IT, steps 2 and 3 | Screen 10 | "Masalah": jenis perangkat (the eight types in CaseController), lokasi, rincian; "Foto": up to 8 photos of 10 MB each |
| Detail of Temuan, Pinjam kendaraan, nomor surat | Screen 2 | Their own Rincian; a route only where the flow has approvals |
| Setujui sheet | Screen 3 | Title "Setujui pengajuan ST-2612-0012?", the consequence ("Pengajuan diteruskan ke Rina Kusuma (ADH). Keputusan ini tidak bisa diubah."), "Catatan (opsional)" up to 500 characters with a counter, then "Batal" and "Setujui pengajuan" in kuning. Focus starts in the note, so Enter never approves by accident (V4 section 7, spec 03) |
| Dasbor ADH | Screen 7 | A row of counts and the charts of section 7; every number opens its filtered list |
| Kelola pages | Screen 7 | Table plus side sheet; a change asks for a reason where the code does, such as a vehicle position correction |
| Pos: Pasang perangkat, Mulai shift | Screen 14 | One field per screen: the activation code (single use, valid 10 minutes), then the PIN, with the lock and rate limit messages from GateService |
| Pos: TIDAK SAH | Screen 13 | Red band, the server's one sentence "Kode tidak sah, kedaluwarsa, atau sudah digunakan.", one button "Pindai lagi". Splitting that sentence into three reasons is a small backend change this plan proposes (section 8.7) |
| Error pages 403, 404, 419, 500, 503 | Screen 12 | One sentence on what happened and one way forward; 419 (session expired) returns to the form with its draft |

### 6.6 Rules every screen follows

- **Phone first for the workspace and the front page.** The desktop is a wider layout of the same components, not a second design. Reason: most people who hold work (approvers, requesters, the officer) are away from a desk; the Cashier is the exception and gets a table.
- **Yellow only where the person acts.** The one primary button, the "Giliran kamu" flag and the active navigation item. Reason: yellow means "act here" (section 7), and it stops meaning that if it decorates.
- **The ActionBar appears only while the person holds the item.** Otherwise the bottom of the screen says who holds it and since when. Reason: a button for someone else's turn is a dead end.
- **The Pos decision fits one screen.** Verdict, plate, checks and the action fit 390 by 844 with no scrolling. Reason: an officer at a barrier with a driver waiting cannot hunt for a button.
- **Fictional data is labeled.** Design files, slides and training handouts carry "Data simulasi" when their data is not real. In the app, fixtures follow DEC-028: realistic names, with the development marker on the sign-in page and the profile instead of a label on every screen. Reason: screenshots travel, and a fictional H-2 must never be mistaken for a real one.

## 7. Design system

The design system is published as its own artifact: [Portal UT Palembang design system](https://claude.ai/artifact/X7VZpgwESVa34UxSEGBFdV). It holds the tokens (35 colors in a light and a dark theme, type, spacing, radius, elevation and sizes), the Plus Jakarta Sans font files, 14 components with live previews and TypeScript prop contracts, and the three official logo files copied unchanged from public/branding. The artifact is the source of truth for values. This section records what was decided and why.

### 7.1 Principles

1. **Grey carries the interface; kuning marks the one place to act.** Reason: when only one thing on a screen is yellow, nobody has to read the whole page to find their next step.
2. **No navy.** Reason: Cryo's decision at Checkpoint A. DEC-067 grey with yellow stands.
3. **State is never color alone.** Every status pairs a tone with an icon and a word. Reason: WCAG 1.4.1, and a phone in sun glare loses hue before it loses shape.
4. **Themes are chosen, not inverted.** Light by day, dark at night, each step picked from the same OKLCH hue and checked on its own surface. Reason: an automatic flip breaks contrast on tinted chips.
5. **Radius and elevation encode hierarchy.** Chips are tighter than controls, controls tighter than panels, and only layers above the page cast a shadow. Reason: one radius and one soft shadow on everything is the template look the brief rules out.

### 7.2 Color

Kuning is the logo yellow #FFD500, sampled from ut-logo.png. DEC-067 used #F4C400. The plan proposes the logo value so product and brand match; this needs Cryo's confirmation (listed in section 17). Contrast figures are WCAG 2 ratios computed from the OKLCH values after conversion to sRGB. Every text pair passes 4.5:1 and every control edge passes 3:1 in both themes.

| Token | Role | Light | Dark | Contrast, light; dark |
| --- | --- | --- | --- | --- |
| kanvas | Page and gate background | oklch(0.967 0.003 106.4) | oklch(0.191 0.002 106.6) | Ground for the pairs below |
| panel | Lists, detail columns, dialogs, inputs | oklch(1 0 0) | oklch(0.226 0.004 106.7) | Ground for the pairs below |
| cekung | Table headers, hovered rows, skeletons, disabled buttons | oklch(0.94 0.004 91.4) | oklch(0.264 0.004 106.6) | Ground only |
| teks | Body text, headings, icons | oklch(0.217 0.002 106.6) | oklch(0.958 0.005 95.1) | 17.42 on panel, 15.82 on kanvas; 15.10, 16.31 |
| teks-redup | Metadata, helper text, timestamps | oklch(0.467 0.006 95.2) | oklch(0.76 0.01 93.6) | 6.90 on panel, 5.79 on cekung; 7.95, 7.16 |
| garis | Dividers and panel outlines, decorative only | oklch(0.912 0.005 95.1) | oklch(0.301 0.005 91.6) | Never the only edge of a control |
| garis-kontrol | Input and secondary button borders, route connector | oklch(0.613 0.008 97.4) | oklch(0.579 0.009 91.5) | 3.75 on panel, 3.40 on kanvas; 3.98, 4.30 |
| kuning | Primary button, Giliran kamu flag, active nav pill and badge | oklch(0.8828 0.1811 94.5) | Same | 1.29 on kanvas, so never text or an icon on a light ground |
| kuning-tekan | Primary hover and pressed | oklch(0.8297 0.1702 94.4) | oklch(0.909 0.163 97.5) | Fill only |
| teks-di-kuning | Text and icons on kuning | oklch(0.217 0.002 106.6) | Same | 12.25 on kuning, 10.31 on kuning-tekan; 12.25, 13.38 |
| fokus | Focus ring, 2px with a 2px offset | Same as teks | Same as kuning | 17.42 on panel; 12.00 |
| bahaya | Destructive confirm, error text, Lewat target | oklch(0.501 0.178 28.7) | oklch(0.795 0.093 25.9) | 6.54 on panel, 5.94 on kanvas; 8.65, 9.34 |
| bahaya-tekan | Destructive hover and pressed | oklch(0.4457 0.1624 29.1) | oklch(0.839 0.071 26.3) | Fill only |
| teks-di-bahaya | Text and icons on bahaya | oklch(1 0 0) | oklch(0.217 0.002 106.6) | 6.54 on bahaya, 8.23 on bahaya-tekan; 8.83, 10.34 |
| bingkai | Desktop rail, phone bottom bar, gate top bar | Same as teks | Same as panel, with a garis border | Ground |
| bingkai-teks | Active navigation label and icon | oklch(0.958 0.005 95.1) | Same | 15.41; 15.10 |
| bingkai-teks-redup | Inactive navigation labels and icons | oklch(0.76 0.01 93.6) | Same | 8.12; 7.95 |
| status-netral-bg, status-netral-teks | Draf, Dibatalkan, Kedaluwarsa, info alert | oklch(0.94 0.004 91.4), oklch(0.386 0.008 97.5) | oklch(0.281 0.004 84.6), oklch(0.876 0.01 93.6) | 8.19; 9.99 |
| status-menunggu-garis | Outline of the Menunggu chip on panel | Same as garis-kontrol | Same as garis-kontrol | Outline 3.75; 3.98. Text uses status-netral-teks, 9.76; 11.74 |
| status-diproses-bg, status-diproses-teks | Diproses | oklch(0.937 0.02 185.5), oklch(0.428 0.0728 183.1) | oklch(0.305 0.042 185.4), oklch(0.828 0.075 183) | 6.59; 7.96 |
| status-selesai-bg, status-selesai-teks | Selesai, success alert, approved route step | oklch(0.942 0.025 149.1), oklch(0.428 0.104 147.9) | oklch(0.292 0.052 151), oklch(0.828 0.092 149.7) | 6.65; 8.38 |
| status-ditolak-bg, status-ditolak-teks | Ditolak, error alert, rejected route step | oklch(0.934 0.025 23.6), oklch(0.4457 0.1624 29.1) | oklch(0.258 0.061 26.7), oklch(0.802 0.094 25.8) | 6.72; 8.29 |
| status-ditahan-bg, status-ditahan-teks | Ditahan, warning alert | oklch(0.943 0.032 68.9), oklch(0.455 0.116 52.5) | oklch(0.284 0.049 62.3), oklch(0.821 0.105 64.6) | 6.42; 8.18 |
| verdik-sah | Gate band for a valid, unused proof | oklch(0.428 0.104 147.9) | oklch(0.828 0.092 149.7) | Verdict text 7.81; 11.23 |
| verdik-tidak-sah | Gate band for a refused proof | oklch(0.501 0.178 28.7) | oklch(0.795 0.093 25.9) | Verdict text 6.54; 9.34 |
| verdik-netral | Gate band when the server cannot answer | oklch(0.386 0.008 97.5) | oklch(0.876 0.01 93.6) | Verdict text 9.76; 12.67 |
| teks-di-verdik | Text and icon on the three bands | oklch(1 0 0) | oklch(0.191 0.002 106.6) | See the three bands |
| grafik-seri | Every chart series | Same as garis-kontrol | Same as garis-kontrol | 3.75 on panel; 3.98 |
| grafik-sorot | The one series the chart title names | Same as teks | Same as teks | 17.42 on panel; 15.10 |
| tirai | Scrim behind dialogs and phone sheets | rgba(26, 26, 25, 0.5) | rgba(0, 0, 0, 0.6) | Not text |

Color rules, each with its reason:

- **Kuning appears on at most one control per screen, plus the Giliran kamu flag and the active navigation pill.** Reason: yellow means act here; a second yellow button makes the person choose.
- **Kuning never carries meaning as text or an outline.** Reason: it reaches only 1.29:1 on kanvas; as a fill under teks-di-kuning it reaches 12.25:1.
- **Status hues are reserved for status.** Charts, avatars and decoration never borrow them. Reason: green has to mean done everywhere or it means nothing.
- **Danger red is a fill only inside a confirm dialog.** Elsewhere it is text with an icon. Reason: a red button on a page invites a tap before the reason is written.
- **The gate uses verdict bands, not kuning, for its result.** Reason: the officer reads green, red or grey before reading the word, and kuning stays on the one button that records the exit.

### 7.3 Type

One family: **Plus Jakarta Sans**, variable weight 200 to 800, licensed under the SIL Open Font License, self-hosted as two woff2 subsets (latin 27 KB, latin-ext 22 KB) with font-display swap and the fallback stack system-ui, Segoe UI, Roboto, sans-serif. Reason: it was drawn by the Indonesian foundry Tokotype for Jakarta's city identity ([Google Fonts](https://fonts.google.com/specimen/Plus+Jakarta+Sans)), it stays readable at 14px on low-cost screens, the latin subset covers Indonesian completely, and the font file contains tabular figures (the tnum feature, checked in the shipped file) for plates, amounts, references and times. Self-hosting avoids a third-party request on slow networks.

Sizes are set in rem so the text size setting of DEC-055 scales them: Kecil, Sedang and Besar, at 90, 100 and 120 percent, chosen per account in Pengaturan. On Kecil, text of 12 px or less keeps its size and nothing else goes under 12 px; inputs stay at 16 px or more and main controls at 44 px; logos, icons, QR codes, email templates and exports do not scale. The sign-in page and the Pos read the browser's setting, or Sedang, never an account's. The px values in the table below are the Sedang sizes.

| Style | Size and line height | Weight | Use |
| --- | --- | --- | --- |
| judul-halaman | 24 / 32 px | 700 | Page title, one per page |
| judul-bagian | 18 / 26 px | 600 | Section, panel and dialog titles |
| judul-item | 16 / 24 px | 600 | Work item titles in lists |
| isi | 16 / 24 px | 400 | Body text and input text; 16px stops phone browsers zooming into fields |
| isi-kecil | 14 / 20 px | 400 | Metadata, helper text, timeline times, desktop table cells |
| label | 14 / 20 px | 600 | Field labels, chip and flag text |
| angka | 16 / 24 px | 600 | References, amounts, dates and times, always with tabular figures |
| mikro | 12 / 16 px | 500 | Navigation labels, chart axes and the data simulasi tag; never a sentence |
| pos-verdik | 32 / 40 px | 700 | Gate verdict, the only uppercase text in the system |
| pos-plat | 40 / 48 px | 700 | Plate number at the gate, read at arm's length |
| pos-tombol | 20 / 28 px | 700 | Labels of the 64px gate buttons |
| pos-isi | 18 / 28 px | 500 | Borrower and permit details under the verdict |

Type rules: sentence case for every title and button (reason: easier to read and consistent with Indonesian writing); reading width capped at 680px, about 70 characters (reason: long lines on desktop slow reading); weight, not color, separates a title from its body (reason: color is spent on meaning).

### 7.4 Space, layout, radius and elevation

- **Spacing** is a 4px scale: 4, 8, 12, 16, 20, 24, 32, 40, 48. Reason: few steps mean consistent rhythm without arguments over 14 versus 15.
- **Layout** has three widths: phone (single column, 16px margin, bottom bar), tablet (single column with wider margins), desktop (88px rail, content column up to 680px for reading, and a 360px Langkah berikutnya column on detail pages). Reason: the detail page always keeps the next action visible beside the facts.
- **Radius**: chip 6, control 8, panel 12, phone sheet 16, and full round only for count badges, the active nav pill and route step discs. Reason: hierarchy shows in the corners.
- **Elevation**: a single shadow, shadow-lapis, only on dialogs, menus, sheets and toasts. Panels use a garis border. Reason: shadows mean this sits above the page and can be dismissed.
- **Sizes**: every tap target is at least 44px (target-sentuh), every gate button 64px high (target-pos), and the phone bottom bar 64px plus the device safe area. Reason: WCAG 2.5.8 needs 24px; 44px matches platform guidance and gloved or hurried hands.

### 7.5 Icons

Lucide ([lucide.dev](https://lucide.dev), ISC license), already in the repo as lucide-react. Stroke 2 on a 24 grid, drawn at 16px in chips and metadata, 20px in buttons, rows and alerts, 24px in navigation and 40px in the gate verdict band. Icons are hidden from screen readers when a word sits next to them; an icon-only control (close, back, menu) gets an accessible name. Reason: one icon family with one stroke keeps glyphs consistent, and Lucide is tree-shaken so only used icons ship.

| Meaning | Icon |
| --- | --- |
| Draf | pencil-line |
| Menunggu | clock |
| Diproses | circle-dot |
| Selesai | circle-check |
| Ditolak | circle-x |
| Ditahan | octagon-alert |
| Dibatalkan | circle-slash |
| Kedaluwarsa | hourglass |
| Lewat target | alarm-clock |
| Empty list | inbox |

### 7.6 Motion

Two durations only. 100 ms for hover and press feedback. 200 ms for the handover: when a decision moves an item to the next person, the row and the route step update with one short transition, so the person sees where the work went. Nothing animates on page load, nothing loops, and with prefers-reduced-motion the handover becomes an instant change. Reason: motion is spent on the moment the product is about, the handover, and nowhere else.

### 7.7 Components

All 14 components have a README, a preview in both themes and a prop contract in index.d.ts. Prop names are English (they live in code); status ids and token names are Indonesian (they mirror the UI vocabulary). Variants are data attributes, not class name modifiers. Reason: the no double dash rule covers class names too, and data attributes read cleanly in tests.

| Component | What it does | The rule that matters |
| --- | --- | --- |
| Button | Starts one action now; the label is a verb with its object | One primary per screen; danger only inside a confirm dialog; a disabled button always shows why |
| ActionBar | The Langkah berikutnya panel: who holds the item, what happens next, and the one action when it is your turn | Sticky bottom sheet on phones, sticky right column on desktop; never covers the focused field |
| StatusChip | One of the eight canonical statuses | Icon, word and tone together |
| Flag | Giliran kamu or Lewat target beside a status | Giliran kamu is the only kuning chip; Lewat target is red text with an icon |
| WorkItemRow | One Pekerjaan in a list: reference, title, stage sentence, status, holder, age or target | At most one quiet underlined action, only when it is your turn; no yellow buttons in lists |
| ApprovalRoute | The Surat Tugas approvers in order, with decided, current and not reached steps | Shows whose turn it is by name and step, not only by color |
| Timeline | Riwayat of every event, newest first, with who, when in WIB, reason and evidence | Reasons are quoted in full, never truncated |
| ReminderLine | Age and next reminder time, computed by the server from the V4 policy | The client never calculates reminder times |
| Field | Label, help, error and counter wired for screen readers | Error says what to fix; input keeps what was typed |
| ReasonDialog | Confirms reject, void, correct or reassign with a written reason | States the consequence before the decision; reason length shown as you type |
| InlineAlert | A result or condition next to what it is about | Always names the next step |
| EmptyState | Why a list is empty and the one next action | Left aligned in the panel that would hold the content |
| NavBar | Up to five destinations from the person's capabilities | Bottom bar on phones, rail on desktop, count badge on Kotak masuk |
| ScanResult | The gate verdict after a scan or typed code | Full-width band, plate in 40px, one next action |

### 7.8 Document outputs

- **The Surat Tugas PDF stays a copy of the paper form.** It is the request form PERMOHONAN PEMBUATAN ST that scripts/st-pdf.py draws today: the page size of the branch's scanned form (A6), black on white inside a rounded frame, the paper's field order and labels, trip dates as dd/mm/yyyy, and attestations such as "Disetujui oleh SDH pada 26/11/2026" in route order. The redesign does not restyle it. Reason: V4 section 10.4 asks for the paper form's restrained look and rules out unnecessary redesign, and people already know the paper.
- **Its font stays an embedded TrueType face with Indonesian support** (DejaVu Sans today). Reason: V4 10.4 requires real, readable embedded text, and a new face buys nothing on a form that copies paper.
- **The print view of a detail page** follows the design system: A4 portrait, 20 mm margins, black on white, Plus Jakarta Sans, status printed as a word, dates as 11 Desember 2026 and times as 14.00 WIB, and a footer with the reference, Halaman 1 dari 2 and the print time. Reason: paper copies get separated and read later.
- **No meaning in color on paper.** Kuning and status tints are never printed as signals. Reason: a greyscale printer drops them.
- **Logo.** The ST form carries no logo today and keeps none. If the print view shows one, it uses only the official files and never upscales them: ut-logo.png is 274 by 55 px, about 23 mm wide at 300 dpi, too small for crisp print, so an official vector file is requested (section 17). Reason: the brief forbids redrawing the logo, and an upscaled raster blurs.

### 7.9 Data visualization

Charts appear only on the dashboard and monitoring pages. The rules:

- **Pick the form by the question.** Where work is stuck is a sorted horizontal bar per stage. A trend over weeks is a line. A single value is a sentence with a number, for example 12 pengajuan menunggu lebih dari 3 hari, not a gauge. Reason: the dashboard answers operational questions, and most of them are one number or one ranking.
- **One hue for every series** (grafik-seri), with the one bar or line the title talks about in grafik-sorot. No categorical palette. Reason: status colors already carry meaning, and a rainbow of series would compete with them.
- **One y axis, starting at zero for bars.** Never a dual axis. Reason: two scales on one chart invite false comparisons.
- **Title says what is shown**, with the period and time zone: Pengajuan ST menunggu, per tahap, minggu ini (WIB). Reason: the reader should not have to guess the scope.
- **Every chart has a table view** one tap away, and every mark has a tooltip on hover and tap with a hit area of at least 24px. Reason: screen readers, 200% zoom and phones.
- **Direct labels on the highlighted mark only**, a legend only when there are two or more series. Reason: labels on every bar turn a chart into a table that is harder to read.
- **Age buckets follow V4**: Hari 1, Hari 2, Hari 3, Hari 4 atau lebih, counted in 24 hour blocks from submitted\_at, as V4 section 9.1 does. Reason: the dashboard and the reminder engine must agree on what a day is.
- **No pie, donut, gauge, 3D or stacked area charts.** Reason: they hide the comparison the reader came for.

### 7.10 Decisions made while building the design system

| Decision | Reason |
| --- | --- |
| Giliran kamu is a kuning flag chip, not a colored row edge | One yellow shape means act here, and a colored left border is a stock card trope |
| Lists never carry yellow buttons | One primary per screen; UXA-11 already flagged repeated full-weight buttons in lists |
| Row actions are quiet and underlined, and appear only when it is your turn | The row stays calm for everyone else |
| Gate verdict bands are green, red or grey; only Catat keluar is kuning | The verdict is read by color first, and yellow stays reserved for the one action |
| Timeline is newest first | People open Riwayat to see what just happened |
| A disabled button always shows the reason next to it | A grey button with no reason is a dead end |
| Danger buttons exist only as the confirm inside a dialog | The reason is written before anything is destroyed |
| Components read tokens through var() with a light fallback | A preview renders even before the token stylesheet loads |

### 7.11 Ownership and change

The design system artifact is changed first, then tokens are regenerated for the code (pipeline in section 12), then the 14 previews are checked in both themes, then the change is written to docs/decisions.md as the repo's AGENTS.md requires. A new component enters the system only when a second screen needs it. Reason: one-off components are how the current template drifted. Cryo owns the system during the internship; the owner after March 2027 is an open question in section 17.

## 8. Interaction design

The portal has three postures, and each pattern below serves one of them. Approvers arrive from a reminder, decide and leave, so the workspace must read fast on a phone. Admins, the Secretary, the Cashier and Tim IT work in it for longer runs, so lists support the keyboard, filters and saved views. Public requesters fill a form a few times a year, so the public door explains more and assumes less. The Pos is used under pressure: one officer, one vehicle, outdoors.

### 8.1 The handover

The moment this product is about is a decision passing work to the next person. It is specified once here and reused by every service.

| Part | Design |
| --- | --- |
| Trigger | The one primary button in Langkah berikutnya: Setujui, Tandai selesai, Konfirmasi ST diproses, Catat kas keluar, Terbitkan nomor, Catat keluar |
| Rules | The request carries the route token the person saw and an idempotency key (already used for letter numbers; added for decisions and gate records in this plan, a small backend addition). The server decides, and the screen changes only after it confirms (principle 5). A second tap during the request does nothing. |
| Feedback while waiting | The button keeps its size and shows a spinner with the label Menyimpan; the rest of the page stays readable |
| Feedback on success | One 200 ms change: the status chip and stage sentence update, the route step turns green, Riwayat gains a new top entry, and Langkah berikutnya reads "Sekarang menunggu persetujuan ADH". A polite live region reads the same sentence, and focus moves to the Langkah berikutnya heading. |
| What comes next | "Buka pekerjaan berikutnya" when more items wait for the person, otherwise "Kembali ke Perlu tindakan". Reason: approvers clear several items in a row, and a finished screen must not be a dead end (principle 4). |
| Mistakes | No undo, because the workflow has no revoke step (Workflow.php) and the plan does not invent one. The safeguard comes before the decision: a line above the button states the consequence, for example "Setelah disetujui, lanjut ke Rina Kusuma (ADH)", and Setujui opens a short sheet that repeats it and takes an optional note (V4 section 7; StTaskController requires the confirmation). |

### 8.2 Response times

| Wait | What the person sees | Reason |
| --- | --- | --- |
| Under 100 ms | The change itself | Feels instant; more feedback would flicker |
| 100 ms to 1 s | A busy button; for lists, skeleton rows that appear only after 300 ms | No flash of skeleton on fast loads |
| 1 to 10 s | The busy state plus a line under the button after 3 s: "Masih menyimpan. Jangan tutup halaman ini." | People retry or leave when nothing explains a wait |
| Over 10 s, or the connection drops | The wait ends, the input stays, and the message names the next step: "Keputusan belum terkirim karena koneksi terputus. Kirim lagi, keputusan kamu tidak akan tercatat dua kali." | The idempotency key makes the retry safe, so the copy can say so |

Small reversible actions (mark as read, filters, saved views) are instant and roll back with a message if the server refuses. Reason: principle 5 allows optimism only where nothing binding happens.

### 8.3 Reasons instead of "Yakin?"

- Decisions that need a written reason (reject, void, correct, reassign) open the reason dialog: a title that names the object ("Tolak pengajuan ST-2612-0012?"), one sentence on the consequence, a reason field with a live counter, and a confirm button named with the verb (Tolak pengajuan). Lengths come from the server rules: 30 to 500 characters for Surat Tugas rejections and for letter voids and corrections. The reason is kept if sending fails.
- There is no generic "Yakin?" dialog anywhere. Reason: a confirm after every action trains people to click through, while a dialog that asks for the reason and states the consequence does real work. Approving opens a lighter sheet: it states the consequence and takes an optional note, with no required reason, because V4 section 7 asks for a confirmation and the employee sees the note (8.1).
- Leaving a page with typed text that is not saved shows the browser's own leave warning, and only then. Reason: it is the one case where work would be lost.

### 8.4 Forms

- **Public door: stepped forms.** One topic per step, "Langkah 2 dari 4" at the top, Kembali always available without losing answers, and a Periksa jawaban page that lists every answer with an Ubah link before Kirim. Reason: public requesters fill a form rarely and on a phone, and the check-answers pattern from the [GOV.UK Design System](https://design-system.service.gov.uk/patterns/check-answers/) catches mistakes before they reach a team.
- **Identity by email code.** One input that accepts paste and uses the one-time-code autocomplete hint, with the limits stated plainly: berlaku 10 menit, 5 kali percobaan, kirim ulang after the cooldown (60 s for Surat Tugas, 3 sends per 10 minutes). No puzzle and no CAPTCHA. Reason: WCAG 3.3.8, accessible authentication.
- **Workspace forms are one page,** grouped with fieldsets, with Kirim in Langkah berikutnya. Reason: staff fill them often and want everything in view.
- **Drafts.** Pinjam Kendaraan already has a draft state, so its form saves to it after a pause in typing and shows "Draf tersimpan 14.02". Surat Tugas has none (st\_requests starts at pending), so its form, like the public forms, keeps answers in the browser tab until sent and clears them on send. Reason: a dropped connection or a back tap must not erase typed text.
- **No repeated entry.** Name, NRP, unit and email come from the account or the directory snapshot and show as read-only text with "Data salah? Hubungi admin". Reason: WCAG 3.3.7 redundant entry, and fewer typos in master data.
- **Validation.** Format checks when a field loses focus, required checks on send. On send with errors, an error summary at the top links to each field, the message also sits under the field, and focus moves to the summary. Typed values are never cleared. Reason: the summary works for screen readers and long forms alike.
- **Inputs fit the data.** Numeric keyboards for NRP and amounts, native date and time pickers, a select for short lists and a searchable list for long ones such as employees. Reason: fewer keystrokes on phones.

### 8.5 Live updates and conflicts

- Pages learn about changes in the background: polling every 15 s as Surat Tugas pages do today, or a push channel if section 12 adopts one. A list never moves a row under a finger; new rows wait behind "2 pekerjaan baru. Tampilkan". Reason: content that shifts during a tap causes wrong taps.
- When the open item changes, an alert appears in Langkah berikutnya: "Diperbarui oleh Hendra Wijaya pukul 14.05 WIB. Muat ulang untuk melihat versi terbaru." with Muat ulang. Fields the person is typing in are never replaced.
- The two conflicts in the files each get a state. **Route changed** ("Penugasan berubah. Muat ulang dan tinjau kembali rute persetujuan."): the alert keeps the typed reason, and Muat ulang reloads the route with the reason still in place. **Already decided** ("Tahap ini sudah diputuskan."): the alert shows who decided and when, the actions disappear, and Buka pekerjaan berikutnya is offered.
- A Pinjam Kendaraan request made stale by another approval shows Kedaluwarsa with "Perlu diperbarui", and Langkah berikutnya offers only what the server allows.

### 8.6 Uploads

- Picking a photo offers both camera and gallery. Reason: forcing the camera blocks people who already took the photo.
- Photos are resized and compressed in the browser before upload, and location metadata is removed unless a form asks for location. Reason: 4G data and upload time, and location is personal data under UU PDP.
- Each file uploads on its own as soon as it is picked, with its own progress and its own Coba lagi, so a dropped connection retries only that file. Kirim waits for every file and says so: "Tunggu 1 foto selesai diunggah." Reason: file-level retry covers small compressed photos without a chunked upload protocol.
- Limits on count, size and type are shown before picking, from server config. A refused file says why and the others stay.
- Files stay private and open through policy-checked links, as today.

### 8.7 The Pos

| Step | Behavior | Reason |
| --- | --- | --- |
| Start of shift | The officer enters their PIN on the paired device. A shift lasts up to 12 h, and the screen locks after 15 minutes idle and asks for the PIN again. | Existing GateService rules; a shared outdoor device must not stay open |
| Pindai | The camera opens at once with a frame guide. Ketik kode is always visible as a 64px secondary button. | Glare, a cracked screen or a refused camera permission must not stop the gate |
| Memeriksa | A full-width band with a spinner; no button moves | Nothing to tap twice |
| Verdict | One band: BUKTI SAH (green); TIDAK SAH (red) with the server's reason, such as sudah dipakai, lewat 30 menit or sudah diganti kode baru (today the server sends one sentence for all three, and splitting it is the small backend change of 6.5); or TIDAK DAPAT DIVERIFIKASI (grey) with Coba lagi and the fallback SOP from section 5 | Read by color first, then the word; the reason lets the officer explain it to the driver |
| Match | Under the band: the plate at 40px, the borrower's name and the permit day | The officer checks facts against the vehicle and driver, not the color alone |
| Catat keluar | The one kuning 64px button; the server records the exit and spends the proof | Single use is enforced on the server |
| Tercatat | "Tercatat keluar 14.32 WIB", then a return to Pindai after 3 seconds with the text "Kembali ke pindai dalam 3 detik" and a Pindai berikutnya button to go sooner. Touching the screen pauses the countdown. | The record is already saved, so the timer loses nothing and frees the officer's hands |
| Catat masuk | The same pattern when the unit returns | One pattern for both directions |

### 8.8 Keyboard, gestures and focus

- Every action has a visible control; nothing is swipe only, long press only or drag only. Reason: WCAG 2.5.7 and discoverability.
- Search opens with / or Ctrl K (section 4). Esc closes dialogs and sheets and returns focus to the control that opened them. Enter submits the current step.
- Focus follows reading order. After a page change focus goes to the page title; after a decision, to the Langkah berikutnya heading. The sticky action bar never hides the focused field, because the page keeps scroll padding equal to the bar height. Reason: WCAG 2.4.3 and 2.4.11.
- In lists each row is one link, and the row action is a second tab stop only when it exists. Reason: predictable tab stops on long lists.

### 8.9 Loading, empty, error and session states

- **Loading.** Skeleton rows after 300 ms, Inertia's progress bar for page changes, and background refreshes never block input.
- **Empty.** Every empty state says why and offers one next step. A clear Perlu tindakan says "Tidak ada yang menunggu kamu. Pekerjaan baru akan muncul di sini." with Lihat yang sudah kamu putuskan. Reason: principle 4.
- **Errors** follow one pattern: what failed, what was kept, what to do next. The strings are in section 9.
- **Session end.** The workspace session lasts 120 minutes and the public session 2 hours. When one ends, the next action asks the person to sign in and returns them to the same page; drafts stay on the server and public answers stay in the tab. Reason: a timeout must not cost typed work.
- **Offline.** A banner says "Kamu sedang offline. Perubahan belum bisa dikirim." and every button that writes shows that reason. Pages already loaded stay readable. Reason: honest about what works, with no offline approvals (DEC-053).

### 8.10 State inventory

| Element | States to design and test |
| --- | --- |
| Button | Default, hover, focus, pressed, busy, disabled with a visible reason |
| WorkItemRow | Default, hover, focus, Giliran kamu, Lewat target, updating during a handover, removed after the person's decision |
| Langkah berikutnya | Your turn; someone else's turn, named; you must fix and resubmit; done; route changed; already decided; send failed with input kept; read only |
| Field | Empty, filled, focus, error, read-only from the directory, disabled with a reason |
| ReasonDialog | Open, typing, too short with the exact shortfall, sending, failed with the reason kept, done |
| Upload | Picked, compressing, uploading with percent, failed with Coba lagi, done, removed |
| Email code (public) | Waiting for the code, wrong code with attempts left, expired, locked after 5 attempts, resend countdown, verified |
| ScanResult | Camera starting, camera refused, scanning, typed code, verifying, BUKTI SAH, TIDAK SAH with reason, TIDAK DAPAT DIVERIFIKASI, recording, recorded with countdown |
| Page | Loading, loaded, empty, error, offline banner, session ended |

### 8.11 Handover state machine

| From | Event | To |
| --- | --- | --- |
| Giliran kamu | Taps the primary action | Mengirim |
| Giliran kamu | Taps Tolak dengan alasan | Reason dialog |
| Reason dialog | Sends a valid reason | Mengirim |
| Mengirim | Server confirms | Diteruskan: the new holder is shown, the next item is offered |
| Mengirim | 409, route changed | Perlu muat ulang, input kept |
| Mengirim | 409, step already decided | Sudah diputuskan: who and when, actions removed |
| Mengirim | Network fails or no reply | Belum terkirim, input kept, Kirim lagi (safe through the idempotency key) |
| Perlu muat ulang | Muat ulang | Giliran kamu on the new route, or someone else's turn |

## 9. Content and voice

Every UI string is Bahasa Indonesia; this section is in English so the reasons can sit next to the strings. The glossary in section 4 is the vocabulary; this section is the grammar.

### 9.1 Voice: kamu

The interface addresses everyone as kamu (Cryo's Checkpoint A decision), matching today's public page ("Mau cek pengajuan kamu?"). Kamu stays respectful in a corporate setting through four traits.

| Trait | Means | Write | Not |
| --- | --- | --- | --- |
| Langsung | The fact or the action comes first | "Pengajuan kamu ditolak. Alasan: ..." | "Dengan hormat, kami informasikan bahwa ..." |
| Sopan | Full sentences, no slang, no exclamation marks, no emoji | "Cek hasil perbaikan printer." | "Yuk cek!", "Mantap!" |
| Pasti | Decisions stated as facts, with who and when | "Kamu setujui pada 10 Des 2026, 14.05 WIB." | "Sepertinya sudah disetujui" |
| Jelas | Words of the work, not of the system | "Menunggu kamu cek hasil" | "awaiting\_verification", "Ready for Test" |

Grammar rules, each with its reason:

- **Kamu as a separate word**, never the -mu suffix: "pengajuan kamu", "keputusan kamu". Reason: one form is easier to keep consistent, and it matches today's copy.
- **Never Anda, and no Yth. Bapak/Ibu** in the UI or in emails. Reason: one voice everywhere (Checkpoint A); today mixes kamu and Anda.
- **Other people appear by name and role, without Pak or Bu**: "Menunggu persetujuan Hendra Wijaya (SDH)". Reason: the system cannot know which honorific fits each person, and a wrong one is worse than none.
- **Sentence case** for titles, buttons and labels; uppercase only for the gate verdict. Reason: easier to read, and Indonesian writing does not capitalize every word.
- **No em dash, en dash or double hyphen in any string.** A colon or a new sentence does the job. Reason: Cryo's rule for this plan, enforced by a string lint (section 14).

### 9.2 Tone by situation

| Situation | The person likely feels | Tone | Example |
| --- | --- | --- | --- |
| Your turn to decide | Busy | Brief, consequence first | "Setelah kamu setujui, pengajuan diteruskan ke ADH." |
| Request rejected | Disappointed | Factual, reason quoted, a way forward | "Pengajuan ST-2612-0012 ditolak oleh Hendra Wijaya (SDH). Alasan: ... Kamu bisa ajukan ulang sebagai pengajuan baru." |
| Something failed | Frustrated | What failed, what was kept, what next | "Keputusan belum terkirim karena koneksi terputus. Alasan yang kamu tulis masih ada. Kirim lagi." |
| Something worked | Relieved | Past tense, then what happens next | "Pengajuan terkirim. Nomor TK-2612-0318. Tim IT akan menunjuk PIC." |
| Past target | Anxious | Specific, no alarm words | "Lewat target. Berangkat 12 Des 2026, persetujuan ADH belum ada." |
| Gate verdict | Hurried, outdoors | Fewest words, verdict in uppercase | "BUKTI SAH", "TIDAK SAH: SUDAH DIPAKAI" |
| Nothing to show | Neutral | Why it is empty, one next step | "Tidak ada yang menunggu kamu. Pekerjaan baru akan muncul di sini." |

### 9.3 Microcopy patterns

| Element | Pattern | Examples |
| --- | --- | --- |
| Page title | Noun phrase | Perlu tindakan, Pinjam kendaraan, Riwayat shift |
| Button | Verb plus object, about three words | Setujui, Kirim pengajuan, Tolak dengan alasan, Catat keluar |
| Stage sentence | Who or what is awaited | Menunggu persetujuan SDH (2 dari 3), Dikerjakan Budi |
| Field label | A noun; optional fields say so, required is the default | Tujuan, Uang muka (opsional) |
| Help text | Why we ask, or the format | Isi sesuai rencana keberangkatan |
| Field error | What to fix, in the field's words | Isi tujuan perjalanan. Tanggal kembali harus sama atau setelah tanggal berangkat. |
| Success | Past tense plus what happens next | Nomor terbit: 012/ST/1300-A/2026. |
| Disabled reason | Why, and what unlocks it | Bisa dicatat setelah ST diproses. |
| Confirm dialog title | A question naming the object | Tolak pengajuan ST-2612-0012? |
| Empty state | Why, then one next step | Belum ada pengajuan. Ajukan dari Layanan. |

The letter number in the success example follows the existing JENIS/NOMOR/1300-A/TAHUN format; the values are illustrative.

### 9.4 Errors: what failed, what was kept, what next

Every error has three parts, in that order. Server messages that already exist in code are kept word for word; the interface adds the second and third parts around them.

| Situation | Message |
| --- | --- |
| Connection drops while sending a decision | Keputusan belum terkirim karena koneksi terputus. Alasan yang kamu tulis masih ada. Kirim lagi, keputusan kamu tidak akan tercatat dua kali. |
| Route changed (Workflow.php, kept) | Penugasan berubah. Muat ulang dan tinjau kembali rute persetujuan. Alasan yang kamu tulis tetap tersimpan. |
| Step already decided (Workflow.php, kept) | Tahap ini sudah diputuskan. Diputuskan oleh Hendra Wijaya pada 14.05 WIB. |
| Cash out before ST processing (Workflow.php, kept) | Konfirmasikan pemrosesan ST terlebih dahulu. |
| Photo too large | Foto terlalu besar. Pilih foto di bawah {batas} MB. Foto lain tetap terunggah. |
| Wrong email code (GuestIdentityController, kept; the count is new) | Kode tidak cocok. Sisa {n} kali percobaan. |
| Code expired or tries used up (GuestIdentityController, kept) | Kode berakhir. Minta kode baru. |
| Session ended | Sesi kamu berakhir. Masuk lagi untuk melanjutkan; draf kamu tetap tersimpan. |
| Server error on a write | Server sedang bermasalah. Kirim lagi beberapa saat lagi; keputusan kamu tidak akan tercatat dua kali. |
| No access | Kamu tidak punya akses ke halaman ini. Minta akses ke pengelola sistem, atau kembali ke Beranda. |
| Not found | Pekerjaan tidak ditemukan. Cek nomornya, atau cari dari Pekerjaan. |
| Gate without a connection | TIDAK DAPAT DIVERIFIKASI. Koneksi ke server terputus. Coba lagi. Bila tetap gagal, ikuti SOP: telepon pemberi izin dan catat di buku pos. |

Words never used in errors: gagal total, ilegal, tidak valid on its own, error codes without a sentence, and maaf. Reason: they blame, alarm or say nothing useful.

### 9.5 Before and after

| Today | After | Reason |
| --- | --- | --- |
| Close | Selesai | English status word (principle 3) |
| Ready for Test | Siap diuji pelapor | English, and it should name who acts |
| awaiting\_verification | Menunggu kamu cek hasil (reporter), Menunggu pemohon cek hasil (team) | A database term; the reporter's version also carries Giliran kamu |
| Anda on some screens, kamu on others | Kamu everywhere | One voice (Checkpoint A) |
| A PIN-style field for the gate code | Kode izin, separate from the officer's PIN | The proof is a code, not a password |
| Persetujuan diperlukan with an em dash in the V4 email subject | Perlu persetujuan kamu: ST-2612-0012 | No dash; kamu voice |

### 9.6 Dates, times and numbers

- **Time zone always WIB**, written after the time: 14.05 WIB. Indonesian uses a period between hours and minutes. Reason: the server keeps WIB handling, and emails are read on devices set to other zones.
- **Dates**: 10 Des 2026 in lists and chips; 10 Desember 2026 in sentences, emails and print views; Sabtu, 12 Desember 2026 when the weekday matters, as with departures; dd/mm/yyyy only on the ST form (V4 10.4).
- **Relative time** only under one hour (5 menit lalu); after that the absolute time. Reason: relative times drift on a screen left open.
- **Age and departure** follow V4 9.1: Diajukan 9 Des 2026, 10.12 WIB (2 hari 3 jam lalu); Berangkat 12 Des 2026 (H-2); Berangkat hari ini (H-0); Lewat target, berangkat 10 Des 2026.
- **Money**: Rp1.250.000, a period for thousands and a comma for decimals, tabular figures. Never Rp0 for an empty estimate; an empty field prints empty (V4 10.4).
- **Plates** as on the plate, with spaces: BG 1234 AB. **References** never break across lines.

### 9.7 Surat Tugas reminders and notices

V4 section 9.7 gives two email examples that open with "Yth. Bapak/Ibu", use Anda, and put an em dash in the subject. Following Checkpoint A, they are rewritten in the kamu voice without the dash. Every data element V4 names is kept ({request\_number}, {approver\_name}, {employee\_name}, {departure\_date}, {request\_day}, {step\_wait\_duration}, {outstanding\_actions}), the existing branded layout and secure links are used, and personal and financial details stay minimal (V4 9.7). {request\_day} is shown together with the submission time, because V4 does not say whether it means the age day or the date. The same sentences appear in Kotak masuk, shortened to one line. When each message is sent is section 11's job; these are the words.

**1. Approver: assignment notice and reminders.** Subject: \[Pengajuan ST\] Perlu persetujuan kamu: {request\_number}

> Halo {approver\_name},
>
> Pengajuan Surat Tugas {request\_number} dari {employee\_name} menunggu persetujuan kamu.
>
> Berangkat: {departure\_date} ({h\_label})
>
> Diajukan: {submitted\_at} WIB (hari ke-{request\_day})
>
> Menunggu di tahap kamu: {step\_wait\_duration}
>
> &#91;Tinjau pengajuan\]
>
> Pengingat berikutnya {next\_reminder\_at} WIB bila belum ada keputusan.

One line is added above the button when it applies, chosen by the server:

| Condition (V4) | Added line | Subject change |
| --- | --- | --- |
| Day 3 onward, or H-3 and closer | Target persetujuan akhir ADH: {adh\_target\_date} (H-2). | None |
| H-1 or H-0 | Keberangkatan {h\_label}. Keputusan kamu dibutuhkan hari ini. | \[Pengajuan ST\] Berangkat {h\_label}: {request\_number} menunggu kamu |
| Past departure | Tanggal berangkat sudah lewat. Pengajuan ini ditandai Lewat target dan masih menunggu keputusan kamu. | \[Pengajuan ST\] Lewat target: {request\_number} menunggu kamu |

**2. Cashier: the one new-submission notice.** Subject: \[Pengajuan ST\] Pengajuan baru masuk: {request\_number}

> Halo {cashier\_name},
>
> {employee\_name} mengajukan Surat Tugas {request\_number}, berangkat {departure\_date}. Belum ada yang perlu kamu kerjakan: pengajuan masih menunggu persetujuan. Kamu akan diberi tahu lagi setelah ADH menyetujui.
>
> &#91;Lihat pengajuan\]

**3. Cashier: ready to process, and the 3-hour reminders.** Subject: \[Pengajuan ST\] Siap diproses Cashier: {request\_number}

> Halo {cashier\_name},
>
> Pengajuan Surat Tugas {request\_number} sudah disetujui ADH. Selesaikan sebelum keberangkatan: {outstanding\_actions}.
>
> Berangkat: {departure\_date} ({h\_label})
>
> Target: ST diproses dan kas keluar paling lambat H-1, {h1\_date} pukul 16.00 WIB.
>
> &#91;Proses pengajuan\]

{outstanding\_actions} reads "konfirmasi ST diproses di aplikasi internal, lalu konfirmasi kas keluar" or, once ST is processed, "konfirmasi kas keluar" (V4 9.5: the reminder names what is still open). Past departure, the subject becomes \[Pengajuan ST\] Lewat target: {request\_number} belum selesai diproses. When V4's grouping applies, one email lists every open request, overdue ones first: subject \[Pengajuan ST\] {count} pengajuan masih perlu diproses, one line per request with number, name, departure and what is open, and the button Buka Siap diproses.

**4. Requester: lifecycle notices** (event-driven, outside the reminder windows, V4 9.3).

| Event | Subject | Body |
| --- | --- | --- |
| Rejected | \[Pengajuan ST\] Pengajuan kamu ditolak: {request\_number} | Pengajuan Surat Tugas {request\_number} ditolak oleh {approver\_name} ({role}) pada {decided\_at} WIB. Alasan: "{reason}". Kamu bisa memperbaiki lalu mengajukan ulang; pengajuan baru akan tersambung dengan yang ini. \[Ajukan ulang\] |
| Final ADH approval | \[Pengajuan ST\] Disetujui ADH: {request\_number} | Pengajuan kamu disetujui ADH dan siap diproses Cashier. \[Lihat pengajuan\] |
| ST processed | \[Pengajuan ST\] ST sudah diproses: {request\_number} | Cashier sudah memproses Surat Tugas kamu di aplikasi internal. Berikutnya: kas keluar. \[Lihat pengajuan\] |
| Completed | \[Pengajuan ST\] Administrasi selesai: {request\_number} | Surat Tugas kamu sudah diproses dan kas keluar sudah dikonfirmasi Cashier. \[Lihat pengajuan\] |

The completion text is V4's own example rewritten in the kamu voice; it never claims money moved unless Cashier confirmed it (V4 10.2). The final approval text is today's notice in Workflow.php with kamu added: a copy change, no logic change.

### 9.8 Keeping copy consistent

All strings live in one Indonesian strings file per door, reviewed against the glossary. A lint in CI fails on English status words, words in the glossary's Avoid column, Anda, and em or en dashes (section 14). Reason: copy drifts one pull request at a time, and a lint catches it where review does not.

## 10. Accessibility

The target is [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA on all three doors, with two AAA choices where they cost little: 44px targets (2.5.5) and body text above 7:1 on its main surfaces. Reason: AA is the standard the pre-pilot can be checked against, and the two AAA choices also serve glare and hurried hands, which are this portal's everyday conditions.

### 10.1 Conditions the design is built for

| Condition | What the design does |
| --- | --- |
| Sun glare at the Pos | Verdict bands with text at 6.54:1 or more, a 32px uppercase verdict, a 40px plate, a 40px icon, and the verdict word never left to color. Light theme by day: dark text on a light ground was read faster at a glance in [Dobres and colleagues, 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC5213401). That study ran in dim light, so the midday test at the post (section 14) decides. |
| Low-cost Android phones | Small JavaScript per page, no decorative animation, a system font fallback while Plus Jakarta Sans loads, tap feedback that does not rely on hover, and tests on a real device with CPU throttling (section 14) |
| Slow or dropping 4G | Skeletons instead of blank screens, compressed photos uploaded one by one, retries made safe by idempotency keys, and an offline banner that says what cannot be sent |
| 200% zoom and 320px width | One column, no horizontal scrolling, lists as stacked rows below 640px, and the Langkah berikutnya bar leaves its sticky position when the viewport is too short to hold it and the content together |
| One hand on a phone | The primary action docks at the bottom, within thumb reach, and every target is at least 44px |
| Gloves and hurry at the Pos | 64px buttons at least 8px apart, and no small links on the scan screens |
| Screen readers | Landmarks, one h1 per page, real buttons and links, labelled fields, and live regions for the handover and for errors |
| A shared device at the Pos | PIN lock after 15 minutes idle, and the scan result clears 3 seconds after recording so the next driver does not see the last borrower's name |

### 10.2 WCAG 2.2 AA mapped to the components

| Criterion | Where it matters here | Design answer |
| --- | --- | --- |
| 1.1.1 Non-text content (A) | Icons, evidence photos, logos | Icons next to words are hidden from screen readers; icon-only controls have names; evidence photos get text from their metadata ("Foto bukti kondisi, diunggah Budi, 10 Des 2026 14.05 WIB"); the logo reads "United Tractors" |
| 1.3.1 Info and relationships (A) | Field, tables, ApprovalRoute, Timeline | Labels tied to inputs, errors tied by description, fieldsets with legends, header cells with scope, the route as an ordered list, the timeline as a list of time-stamped entries |
| 1.3.5 Identify input purpose (AA) | Public forms, sign-in | Autocomplete hints for name, email, phone and the one-time code |
| 1.4.1 Use of color (A) | StatusChip, Flag, ScanResult, links | Icon plus word on every status, the verdict as a word, links underlined |
| 1.4.3 Contrast, minimum (AA) | All text | The token table in 7.2: the lowest text pair is teks-redup on cekung at 5.79:1 |
| 1.4.4 Resize text, 1.4.10 Reflow (AA) | Lists, detail pages, ActionBar | Fluid single column, stacked rows below 640px, no fixed text heights, the action bar unsticks on short viewports |
| 1.4.11 Non-text contrast (AA) | Inputs, focus ring, chart bars, the Menunggu outline | garis-kontrol at 3.40:1 or more, focus ring at 12:1 or more, chart bars at 3.75:1 |
| 1.4.12 Text spacing (AA) | Chips, buttons, rows | Containers grow with text; nothing clips when spacing is increased |
| 1.4.13 Content on hover or focus (AA) | Chart tooltips, help popovers | Dismiss with Esc, stay while hovered, open on tap and focus as well as hover |
| 2.1.1 Keyboard, 2.1.2 No trap (A) | Dialogs, the scanner | Dialogs hold focus but close with Esc; the camera screen always offers Ketik kode |
| 2.2.1 Timing adjustable (A) | Sessions, email codes, the Pos | Two minutes before a workspace or public session ends, a dialog offers Tetap masuk, and typed work is kept either way. The 10 minute code and the Pos PIN lock are security limits, and a new code can be sent. The Pos countdown runs only after the record is saved and pauses on touch. |
| 2.2.2 Pause, stop, hide (A) | Live lists | Nothing moves on its own; new rows wait behind "2 pekerjaan baru. Tampilkan" |
| 2.3.1 Three flashes (A) | Verdict band | The band never flashes or pulses |
| 2.4.1 Bypass blocks (A) | Every page | A "Langsung ke isi utama" skip link and landmarks |
| 2.4.2 Page titled (A) | Every page | "Perlu tindakan \| Portal UT Palembang"; detail pages start with the reference |
| 2.4.3 Focus order (A) | Detail pages | Langkah berikutnya follows the status summary in the page order at every width, even where phones show it docked at the bottom, because it is the second thing a person needs |
| 2.4.6 Headings and labels, 2.4.7 Focus visible (AA) | Every page | One h1, sections as h2 (Langkah berikutnya, Rincian, Bukti, Riwayat); a 2px focus ring with a 2px offset that is never removed |
| 2.4.11 Focus not obscured (AA) | The sticky action bar and top bar | Scroll padding equal to the bar heights plus the device safe area |
| 2.5.3 Label in name (A) | Buttons | The accessible name starts with the visible label |
| 2.5.7 Dragging movements (AA) | Lists | No action needs dragging; any future reordering gets Naikkan and Turunkan buttons |
| 2.5.8 Target size (AA) | Every control | 44px in the workspace and public door, 64px at the Pos |
| 3.1.1 Language of page (A) | Every page | lang="id" |
| 3.2.3, 3.2.4 Consistent navigation and identification (AA) | NavBar, components | The same order and the same names on every page |
| 3.2.6 Consistent help (A) | All doors | Bantuan sits in the account menu in the workspace, in the footer of the public door and in the top bar of the Pos, with the outage SOP |
| 3.3.1, 3.3.3 Error identification and suggestion (A, AA) | Forms, dialogs | The error pattern in 9.4 and the error summary in 8.4 |
| 3.3.4 Error prevention for commitments (AA) | Approvals, kas keluar, public submissions | Approvals are taken on the page that shows the whole request, with the consequence stated; kas keluar is recorded through a short form that shows what will be saved; public forms end on Periksa jawaban |
| 3.3.7 Redundant entry (A) | Forms | Directory data is prefilled and shown, never asked twice |
| 3.3.8 Accessible authentication (AA) | Sign-in, email code, the Pos PIN | Paste and password managers work in sign-in and code fields; no CAPTCHA. The officer PIN is a known gap, see 10.6. |
| 4.1.2 Name, role, value (A) | Custom parts | Native elements first; dialogs marked modal; Kotak masuk tabs as a tab list |
| 4.1.3 Status messages (AA) | Handover, uploads, new rows, errors | The handover sentence and upload progress in a polite live region, errors as alerts, the gate verdict as an alert |

### 10.3 Landmarks and headings per door

- **Workspace**: a banner with the logo and the account menu, the navigation (rail or bottom bar) labelled Navigasi utama, and main. Detail pages: h1 is the reference and title; h2 sections are Langkah berikutnya, Rincian, Bukti and Riwayat, in that order.
- **Public door**: banner, main and a contentinfo footer with Bantuan. Each form step is its own h1 ("Data pemohon", "Periksa jawaban").
- **Pos**: banner with the shift and Bantuan, and main. The scan screen's h1 is "Pindai kode izin"; the verdict is announced as an alert: "Bukti sah. BG 1234 AB, Rina Putri." Reason: an officer using a screen reader, or any officer not looking, still gets the verdict at once.

### 10.4 How the audit runs

1. **Automated**, every pull request: axe-core through @axe-core/playwright on every page and every state in the inventory (8.10), in both themes. Serious and critical findings fail the build. A lint rule set for JSX accessibility runs in the editor and in CI.
2. **Keyboard**, every flow, before each checkpoint: Tab through the whole flow, check order, focus visibility, Esc and the return of focus.
3. **Screen readers**: TalkBack with Chrome on Android, since phones are the main device, and NVDA with Chrome on Windows for desktop roles.
4. **Zoom and spacing**: 200% and 400% (320px wide) on every key screen, plus the text spacing override from 1.4.12.
5. **Field**: the Pos flow at the gate at midday and after dark on the device the post will use (section 14).
6. **Triage**: Critical and High findings block the pre-pilot; Moderate findings go into the next week's work; Low findings go to the backlog. The pre-pilot checklist requires zero open Critical or High findings on the key screens.

### 10.5 Content accessibility

Plain Indonesian, sentences mostly under 15 words, one idea per sentence, the action named on the button, and no meaning carried by position alone ("tombol di kanan"). Reason: the same words serve people reading in a hurry, on a small screen, in a second language or with a screen reader.

### 10.6 Known gaps

- **The officer PIN (3.3.8).** Remembering a PIN on a shared device is a memory test with no assisting mechanism. Options for the security owner: keep the PIN and record the exception, or add a second way in such as the officer's own sign-in on the paired device. Open question in section 17.
- **Camera scanning** depends on sight; Ketik kode is the equal alternative, and the verdict is announced.
- **Email clients** render HTML unevenly, so every email also carries a plain text part with the same words and link.
- **The logo** is raster only; it is decorative inside navigation (the product name is text) and named once in the banner.

## 11. Notifications

Notifications change in how they read, not in when or where they go. The channels stay the three that exist today, and every Surat Tugas rule below is V4 section 8 and section 9 as written. The plan adds no channel, no trigger and no cadence. The one backend addition is grouping the Cashier's reminder emails, which V4 section 9.5 already allows.

### 11.1 Three channels, none new

| Channel | What goes there | Source |
| --- | --- | --- |
| Kotak masuk (in app) | Every notice for a signed-in person, with the unread count on the navigation | V4 section 8; the notification center today |
| Email from the approved sender | Actionable staff notices and reminders, employee lifecycle notices, public email codes | V4 section 8.1; NotificationEmailService and GuestNotices |
| Browser notification, opt in, while a portal tab is open | A short copy of a new Kotak masuk item, with no money, purpose or names | notification-watch.ts today (NOTIF-006); V4 section 3.2 bars sensitive details in previews |

Reason: V4 section 8.1 fixes the channel for each event and the brief rules out new ones. The browser channel polls while a tab is open; it is not push, and the plan does not call it push.

### 11.2 Who hears what in Surat Tugas

V4 section 8.1, in the plan's words. Cashier never receives copies of approval reminders or intermediate decisions; it sees them in monitoring.

| Event | Employee | Active or next approver | Cashier |
| --- | --- | --- | --- |
| Submitted, first step active | Email and verified history | Kotak masuk and email, inside the sending window | Kotak masuk only, once per request |
| Next step active | Email and history | Next approver: Kotak masuk and email | Nothing; live monitoring |
| Rejected | Email with the reason, and history | Decision history | Nothing; live monitoring |
| Approval still pending | Nothing | Kotak masuk and email, per 11.3 | Nothing; reminder log only |
| Past target or past departure | Timeline status | Urgency flag and the cadence already in force | Nothing, unless already in the Cashier cycle |
| Final ADH approval | Email and history | ADH: decision history | Actionable Kotak masuk and email inside the window; the task shows at once |
| Cashier work still open | Nothing | Nothing | Kotak masuk and email every 3 hours inside the window, per 11.4 |
| ST diproses | Email and history | Nothing | No new notice; task and history update |
| Kas keluar done, administration complete | Email and history | Nothing | No new notice; reminders stop |
| PDF downloaded or printed | Nothing | Nothing | Nothing; audit only |

### 11.3 Approval reminders, exactly as V4 section 9

**Two clocks, one stream.** Age runs from the immutable submitted\_at in UTC and is never reset: Day 1 is \[0, 24h), Day 2 is \[24h, 48h), Day 3 is \[48h, 72h), Day 4 onward is 72h or more. Days to departure count WIB calendar days. Each clock gives a cadence and the faster one wins, with one stream per request and recipient.

| Clock | Once a day | Twice a day | Every 3 hours |
| --- | --- | --- | --- |
| Age (submitted\_at) | Day 1; the first notice counts | Day 2 | Day 3 onward |
| Departure (WIB days) | H-6 or earlier | H-5 and H-4 | H-3 to H-0, and after departure with the overdue flag |

**Sending windows.** The window follows age only; departure changes the cadence, never the window. Both ends are inclusive.

| Age | Window (WIB) |
| --- | --- |
| Day 1 to Day 3 | The branch's working hours; fallback 08.00 to 17.00, Monday to Friday, until the branch calendar is confirmed |
| Day 4 onward | 07.00 to 21.00, every day |

**Slots.** Once a day sends at the opening. Twice a day sends at the opening and late in the window (08.00 and 16.00, or 07.00 and 17.00). Every 3 hours counts from the last notice, for example 08.00, 11.00, 14.00, 17.00 or 07.00, 10.00, 13.00, 16.00, 19.00. Reminders are at least 3 hours apart. Missed slots collapse into at most one reminder at the next opening and are never replayed. A new approver inherits the cadence and the original age. Lifecycle notices and email codes are events, not reminders, and ignore the window.

**Targets.** Final ADH approval by H-2; ST diproses and kas keluar by H-1, 16.00 WIB. They drive the "Lewat target" flag and nothing else: no automatic approval, rejection or expiry.

### 11.4 Cashier: one notice, then one cycle

- **New submission:** exactly one Kotak masuk notice per request, under the window gate, never by email.
- **Final ADH approval:** the task appears at once. The actionable notice goes out now if the window is open, otherwise at the next opening. Then every 3 hours from the last delivered alert, inside the window set by the request's age, until ST diproses and kas keluar are both done. One stream for both checkpoints, never two.
- **Each reminder names what is still open.** "ST belum diproses dan kas keluar belum dicatat", then only "Kas keluar belum dicatat". After departure the cycle continues with "Lewat target".
- **Grouped email (new in this plan, allowed by V4 section 9.5).** When several requests are due for one Cashier in the same slot, they go out as one email that lists each request with its reference, H-n and the open action. Kotak masuk keeps one item per request and every request keeps its own delivery record. Reason: four requests due at 14.00 should be one email, not four, and the audit trail stays per request.

### 11.5 What the screens show

The monitoring fields of V4 section 9.4, each read from the server. The browser never computes a reminder time.

| Field | Shown as | Comes from |
| --- | --- | --- |
| Overall age | "Diajukan Sen 7 Des, 08.15 WIB (hari ke-4)" | submitted\_at |
| Days to departure | "Berangkat Sab 12 Des 2026 (H-2)"; after departure "Lewat target 1 hari" | Departure date in WIB |
| Active approver | "Pemegang: Rina Kusuma (ADH)" | The active step |
| Effective cadence | "Setiap 3 jam" (monitoring views only) | ReminderPolicy tier |
| Next eligible reminder | "Pengingat berikutnya 17.00 WIB", or "Pengingat berikutnya besok 07.00 WIB" when the window is closed | st\_streams.next\_at, which StTaskController already gives monitoring |
| Current window | "Jam kirim 07.00 sampai 21.00 WIB" (monitoring views only) | ReminderPolicy window |
| Overdue | The "Lewat target" flag, icon and words | The targets in 11.3 |

The holder sees "Pengingat berikutnya" for their own stream only; everyone else sees who holds the item and since when. After a decision the line reads "Pengingat untuk kamu: Berhenti setelah keputusan Kam 10 Des, 14.05 WIB" (screen 4 in section 6). Reason: the scheduler is the one authority (V4 section 9.2), so the screen can never promise a reminder that will not come.

### 11.6 Kotak masuk

- **Two tabs.** "Perlu tindakan" holds items whose work is still yours; "Info" holds the rest. An item leaves "Perlu tindakan" when the work is done, by you or anyone, not when it is read. Read state stays separate, with "Tandai semua dibaca" (V4 section 8).
- **The window gates alerts, not work.** V4 section 9.3 applies the window to active in-app alerts too. New work shows in Beranda and Pekerjaan at once; the Kotak masuk item, the unread count and the toast wait for the window. Work finished before the window opens never alerts.
- **Every item opens its work** with a deep link that checks permission again.

### 11.7 The other modules

Tiket IT, Temuan, Pinjam kendaraan, nomor surat and Feedback keep the event notices the code sends today; none has a reminder cadence (portal:st-reminders is the only reminder job in routes/console.php) and the plan adds none. Their wording moves to the voice of section 9. Reason: V4 governs Surat Tugas only, and the brief rules out new triggers.

### 11.8 Delivery truth

"Diterima server email" means the mail server accepted the message, not that anyone read it, as the Pengiriman email page already says. Retrying a failed or uncertain email stays a reviewed action. The email templates are in section 9.7.

## 12. Tech stack

The redesign replaces the UI layer and keeps the application. Reason: the rules, the scheduler, the outbox and the gate checks are tested and correct, and the brief keeps every workflow and business rule.

### 12.1 What stays

| Part | Today | Why it stays |
| --- | --- | --- |
| Framework | Laravel 13 (13.46.0 checked in Phase 1), PHP 8.4, Inertia 3, React 19, TypeScript, Vite 8 | Already in use and current |
| Database | PostgreSQL | Holds the workflow, audit and outbox tables |
| Jobs | Laravel scheduler every minute: portal:st-reminders, portal:publish-notifications, portal:deliver-email, the public email job, plus the heartbeat | V4 section 9.6 asks to reuse what exists |
| Rules | Workflow.php, GateService, CaseService, the ST services | The business rules the brief keeps |
| ST form PDF | scripts/st-pdf.py (ReportLab) | V4 section 10.4 and section 7.8: the paper form stays |
| Tests | PHPUnit 12 and Playwright | Phase 1 listed Pest; the suite is PHPUnit and Pest adds nothing it needs |
| Live updates | Polling every 15 seconds while the tab is visible (Layout.tsx, Security.tsx) | V4 section 8 accepts efficient polling when hosting cannot push, as long as nobody calls it real time |

### 12.2 What the UI layer becomes

Every version was checked on 10 December 2026 (Phase 1). The repo today has only @inertiajs/react, @zxing/browser, lucide-react, qrcode, react and react-dom as runtime dependencies, so each addition below carries a reason.

| Concern | Pick | Version | In the repo today | Why |
| --- | --- | --- | --- | --- |
| Components | shadcn/ui, copied into the repo, on radix-ui | 1.8.4 | No | Accessible primitives as code the team owns and restyles with the tokens |
| Styling | Tailwind CSS with tokens in @theme | 4.3.5 | Yes, ^4.0 | One source of truth: the tokens become CSS variables |
| Tokens | style-dictionary (build only) | 5.8.0 | No | One tokens.json feeds tokens.css, a typed token map and the docs |
| Typeface | @fontsource-variable/plus-jakarta-sans, self hosted | 5.3.1 | No | No third party font request; Latin and Latin Extended subsets only |
| Icons | lucide-react | 1.89.0 | 0.468 | Same family, current version; renamed icons are checked during the upgrade |
| Tables | @tanstack/react-table | 9.3.1 | No | Sorting, filters and saved views for Cashier, Kelola and Dasbor; specs target the v9 API |
| Charts | recharts | 3.11.3 | No | Dasbor only, loaded only on that route |
| Dates | date-fns with @date-fns/tz | 4.4.0, 1.5.0 | No | WIB formatting with the Indonesian locale in one helper |
| Toasts | sonner | 2.0.8 | No | Polite announcements that do not take focus |
| QR | qrcode; BarcodeDetector with @zxing/browser as fallback | 1.5.4; 0.2.1 | Yes | Kept; BarcodeDetector is not in Safari or Firefox |
| Pos app shell | vite-plugin-pwa (build only) | 2.0.0 | No | Installable Pos with a cached shell; see 12.5 |
| Accessibility tests | @axe-core/playwright | 4.14.1 | No | Automated checks inside the existing Playwright suite |
| E2E tests | @playwright/test | 1.65.2 | ^1.56 | Upgrade for current browsers |

Not added: react-hook-form 7.93.0 and zod 4.6.7 (Inertia's form helper is already in use and the server's validation is the source of truth), cmdk 1.1.1 (a command menu can wait for heavy-user research), motion 15.0.2 (CSS transitions cover every motion in section 8), and Laravel Reverb 1.15.0 with laravel-echo 2.6.3 (the upgrade path for live updates if the pre-pilot shows polling is too slow).

### 12.3 Where things live

```
design/tokens/tokens.json        source of truth, exported from the design system
design/tokens/build.mjs          style-dictionary config
resources/css/tokens.css         generated, never edited by hand
resources/css/app.css            Tailwind entry: @theme maps the tokens
resources/js/components/ui/      shadcn primitives (button, dialog, sheet, tabs, table)
resources/js/components/portal/  the 14 design system components (ActionBar to ScanResult)
resources/js/layouts/            WorkspaceLayout, PublicLayout, PosLayout
resources/js/lib/format.ts       WIB dates, Rupiah, H-n, hari ke-n
resources/js/lib/status.ts       code states to the 8 statuses and 2 flags of section 4
resources/js/pages/              Inertia pages, moved one at a time
```

Reason: the portal components sit on top of the primitives, so a primitive can be swapped without touching a screen, and status.ts is the one place where a code state becomes a word.

### 12.4 Token pipeline

1. tokens.json is exported from the design system artifact and committed.
2. style-dictionary builds tokens.css (light values on :root, dark values under the dark theme class) and a typed token map.
3. Tailwind 4 maps the variables in @theme, so a class like bg-panel reads the token.
4. CI rebuilds the tokens and fails if the generated files differ from the commit, so nobody edits them by hand.
5. A contrast script checks every text and background pair listed in section 7 against WCAG 2.2 AA and fails the build on a miss.

Component code never holds a raw hex value or pixel size; a lint step rejects hex colors outside tokens.css. The tokens.css made on the ux-plan branch (DEC-067) is superseded by this pipeline.

### 12.5 The Pos as an installable app

- vite-plugin-pwa caches only the app shell: HTML, JS, CSS, the two font files and the logo. It never caches an API response, a permit or a proof.
- With no network the Pos shows "Tidak dapat diverifikasi" and "Coba lagi" (section 5). Nothing is stored on the device that could pass a vehicle later.
- It stays behind trusted HTTPS, which GateService requires, and keeps device pairing, the officer PIN, the 15 minute idle lock and the shift end exactly as today.
- The camera reads with BarcodeDetector where the browser has it and falls back to @zxing/browser.
- Reason: the gate phone should open like an app and start fast, but the fail-closed rule (DEC-053) must not bend.

### 12.6 Migration with a rollback point at every step

1. **Tag the start.** Tag the commit the build starts from, so the old UI can always come back in one command. Which branch that is, the original or ux-plan, is an open question in section 17.
2. **One branch, one tag per step.** For example gz-step0 (test debt cleared), gz-tokens, gz-shell, gz-home, gz-st, gz-cashier, gz-public, gz-pos, gz-kelola. Each tag is a working portal.
3. **Page by page.** The new layouts and components live beside the old ones. Each page switches its layout and components in one commit; the old CSS is deleted only after the last page moves.
4. **Old paths keep working.** Every renamed path answers with a 301 for one release (section 4).
5. **Backend changes ride separately.** The few backend changes in this plan (proof lasting 30 minutes, idempotency key on Catat keluar and Catat masuk, three gate reasons, short display reference, idempotency key on decisions, tries left on the email code, grouped Cashier email) each get their own commit, migration with a working down(), test and decision record.
6. **House rules.** Each session updates docs/status.md, worklog.md and decisions.md; tests run on ut\_portal\_test and the QA server on port 8090, never on the pre-pilot database (AGENTS.md).

## 13. Security

The redesign keeps every security control the code has and closes the gaps a new UI could open. The rule that runs through all of it: the screen may hide what you cannot do, but only the server decides what you can do.

### 13.1 What the UI must never do

- **Decide permission.** Buttons appear from the capabilities the server sends, and every action is authorized again on the server. A hidden button is a convenience, never the control.
- **Compute a rule.** Ages, H-n, reminder times, the next approver and proof validity come from the server (section 11.5). Reason: a browser clock or a stale tab must not show a promise the server will not keep.
- **Put private data where it travels.** No reference number, NRP or email in a URL grants access, nothing sensitive goes into page source for a public visitor, and browser notifications carry no money, purpose or names (V4 section 3.2).
- **Hold secrets.** No keys or credentials in the front end, in Markdown or in Git (AGENTS.md).

### 13.2 The public door

| Control | Rule | Source |
| --- | --- | --- |
| Email code | Valid 10 minutes, 5 tries, 3 sends per 10 minutes per email, 1 minute between codes for Surat Tugas | GuestIdentityController |
| Verified session | Scoped to the verified person and service; a reference number alone never grants access | V4 section 3; GuestSession middleware |
| Generic answers | Errors do not reveal whether an email or NRP exists | V4 section 3.2 |
| Private responses | Referrer-Policy no-referrer on guest, gate and ST responses | GuestSession, PrivateGateResponse, PrivateStResponse |

The redesign changes the copy and layout of these screens only. Showing the tries left (section 6, screen 10) reveals nothing about identity, because the count belongs to the code already sent.

### 13.3 The Pos

- **Kept:** trusted HTTPS, device pairing with a single-use activation code valid 10 minutes, the officer PIN with 5 tries and a 15 minute wait, the idle lock, plate and identity matching before Catat keluar, and fail closed with no stored permits (DEC-053).
- **Changed by Checkpoint A:** the proof lasts 30 minutes instead of 90 seconds (GateService sets addSeconds(90) today) and stays single use. The longer window does not weaken replay protection, because a used proof is dead and the officer still matches plate and identity. The value moves into configuration so the branch can tune it without a code change.
- **Added:** an idempotency key on Catat keluar and Catat masuk, so a retry after a lost reply returns the first result instead of a "sudah digunakan" error (section 5).
- **Added:** three reasons instead of the one combined sentence for an invalid proof (section 8.7). The officer is authorized to know why a code fails; the driver sees only that it failed.

### 13.4 Headers and transport

- Add a site-wide Content-Security-Policy with script nonces from Vite. Today only some responses set one. Self-hosted fonts and no third-party scripts keep the policy short.
- Keep HTTPS everywhere with HSTS, Cloudflare in Full (strict) mode as the deployment plan recommends, and secure, HttpOnly session cookies (SESSION\_SECURE\_COOKIE set in production).
- Keep Referrer-Policy as today.
- PDFs stay private: authorized download, no-store caching and no guessable URLs (V4 section 10.4).

### 13.5 Personal data (UU PDP)

The portal holds names, NRP, email, trip plans and advances. The plan keeps what the flows need and shows less of it:

- NRP shows where someone must check identity or V4 asks for it (the approver and Cashier views of Surat Tugas, the Pos), not in general lists or notification previews.
- Money never appears in browser notifications or on any page a public visitor reaches before the email code.
- Data simulasi in every fixture, screenshot and training session.
- The lawful basis per purpose, retention periods and the breach notice duty (3 × 24 hours) need sign-off from the branch's legal or HR owner. This plan is not legal advice; the sign-off is an open question in section 17.

### 13.6 Supply chain

- Lockfiles committed; npm audit and composer audit run in CI and block on high or critical findings.
- shadcn components are copied into the repo, so an upstream change never lands without review.
- Every new package in section 12.2 carries a license from the Phase 1 table (MIT, ISC, OFL 1.1, Apache 2.0, MPL 2.0).

### 13.7 Audit stays complete

Every decision, checkpoint, gate action and correction keeps writing its immutable event with actor and time (st\_events, the gate event log, case events). The redesign reads these for Riwayat and never edits them. Reason: Riwayat on screen is only as trustworthy as the log under it.

## 14. Quality

Quality here means four things a person notices: the page is fast on a mid-range Android over 4G, it works by keyboard and screen reader, it says the same thing the server knows, and it never breaks a rule that worked before.

### 14.1 Performance budgets

| Metric | Budget | Measured how |
| --- | --- | --- |
| LCP | Under 2.5 s | Lighthouse CI with mobile emulation and a throttled 4G profile on every pull request, for Beranda, a Surat Tugas detail, the public front page and the Pos |
| INP | Under 200 ms | Playwright traces of the key taps (Setujui, Lanjut, Catat keluar), plus field data from the browser's PerformanceObserver during the pre-pilot |
| CLS | Under 0.1 | Lighthouse CI; every image and logo carries width and height, fonts swap with matched fallback metrics |

The JavaScript budget per route is set from the first measured build of gz-shell (that size plus 10 percent) and then enforced in CI; the plan does not guess a kilobyte number before there is a build to measure. Recharts loads only on Dasbor and the scanner only on the Pos. Reason: budgets that come from a measurement get kept; invented ones get waived.

These budgets wait on one decision. DEC-050 (14 Oct 2026) stopped performance work until Cryo asks for it again, and DEC-069 lifted that only for the ux-plan speed step. A new DEC at gz-step0, beside DEC-070, lifts it for the gz steps; until then the numbers above are targets, not CI gates. Reason: DEC-050 still holds for all other work.

### 14.2 Tests

| Layer | What | Tool |
| --- | --- | --- |
| Rules | Reminder policy (every row of the V4 section 9.4 scenarios), gate proof and idempotency, workflow transitions, the 30 to 500 character reason | PHPUnit 12 |
| Flows | One end-to-end test per flow on the whiteboard, using the 14 screens of section 6 as the checkpoints | Playwright |
| Accessibility | axe on every page in both themes: zero serious or critical findings | @axe-core/playwright |
| Look | Screenshot comparison of the 14 design system components and the 14 key screens at 390 and 1440 px | Playwright toHaveScreenshot |
| Copy | No em or en dash, no double hyphen, no "Anda", no honorific before a name, dates with WIB | The copy lint of section 9 |
| Tokens | Generated files match, every contrast pair passes, no raw hex in components | The token pipeline of section 12.4 |

**Debt to clear first (gz-step0).** The ux-plan branch left known gaps: WebKit not installed on the laptop, 7 end-to-end failures on pages that plan did not touch (stale selectors or fixtures), Surat Tugas pages untested because QA had no ST master data, and the ST PDF tests need Python with ReportLab. Fix these before the first redesigned page, so a red test always means a new problem.

### 14.3 Manual checks before each step's tag

- Keyboard only through the five critical flows: approve, reject, Cashier checkpoints, public report, gate exit.
- TalkBack on an Android phone and NVDA on a Windows laptop through the same five.
- Zoom to 200 percent and reflow at 320 px.
- The Pos outdoors at midday and at night with the real gate phone (section 10).

### 14.4 Definition of done for a screen

1. It uses one of the six templates in section 6.1 and the design system components, with tokens only.
2. Every state in section 8's inventory that applies is built and reachable in QA.
3. Copy passes the lint and matches the glossary.
4. axe is clean, the keyboard path works, focus is visible and never hidden by the ActionBar (WCAG 2.4.11).
5. The route meets its budgets.
6. Fixtures are labeled data simulasi.
7. docs/status.md, worklog.md and decisions.md are updated (AGENTS.md).

### 14.5 Design QA

The designer of record compares each built screen with the canvas at 390 and 1440 px before its tag and files differences as issues, not as comments in chat. A difference is either fixed or written into decisions.md with a reason. Reason: a canvas that drifts from the build stops being useful to the next person.

### 14.6 Watching it run

The heartbeat table (operational\_heartbeats), the Pengiriman email page and portal:diagnose already exist. During the pre-pilot someone checks each of them every working day, and section 16 names who.

## 15. Roadmap to pre-pilot

The dates are set by the branch's inputs and the holiday calendar, not by the code. Five build steps run from 14 December 2026 to 12 February 2027, each ending in a tag that is a working portal; the pre-pilot runs 15 to 26 February; March holds the go or no-go, a release freeze over Lebaran, and the pilot with the handover. Durations are estimates, not measurements. The coding pace is not the constraint (the ux-plan branch went through all three of its phases on 10 December); reviews, real devices and branch inputs are. Re-date the plan once gz-shell lands and the real pace is known.

&#91;embedded content: Roadmap by week, December 2026 to March 2027\]

Steps 0 to 3 need only answers from Cryo and fictional data in QA. From step 4 on, the work needs the real server, the real data and the signed procedures in 15.3.

### 15.1 Steps and their tags

| Step | Working days (WIB) | Tag | What lands | Done when |
| --- | --- | --- | --- | --- |
| 0. Decide, request, fix tests | Mon 14 to Fri 18 Dec 2026 | gz-step0 | DEC-070 for the stack and a DEC that lifts the DEC-050 freeze for the gz steps (14.1), both in docs/decisions.md; Cryo's answers on the branch base and the yellow value (17.2); every request in 15.3 sent to a named owner; the test debt of 14.2 cleared | The suite is green on ut\_portal\_test and every request has an owner and a due date |
| 1. Tokens and shell | Mon 21 Dec 2026 to Fri 8 Jan 2027, minus 24 and 25 Dec, 1 and 5 Jan | gz-tokens, gz-shell | The token pipeline and contrast script (12.4), the two font files, the 14 components, the shell for the three doors, the 301 map for renamed paths | The contrast script passes; the measured gz-shell build plus 10 percent becomes the JavaScript budget (14.1) |
| 2. Beranda and Surat Tugas | Mon 11 to Fri 22 Jan | gz-home, gz-st | The Pekerjaan read model; Beranda with Giliran kamu, Daftar kerja, Detail and Kotak masuk; the Surat Tugas form, approvals, Tolak with its reason, the reminder lines of section 11, and two backend additions: the short display reference and the idempotency key on decisions | Every V4 section 9.4 scenario passes in PHPUnit, and the Surat Tugas flow passes in Playwright on fictional ST master data |
| 3. Cashier and backend changes | Mon 25 Jan to Thu 4 Feb | gz-cashier | Siap Diproses and Menunggu Cash-out, the two checkpoints, the grouped Cashier email if approved, and the one backend change that does not touch the gate: tries left on the email code | The Cashier flow passes end to end in Playwright, with the emails checked in the test mailer |
| 4. Public door, Pos, Kelola | Mon 8 to Fri 12 Feb | gz-public, gz-pos, gz-kelola | Halaman depan with the five services and Lacak pengajuan; the Pos with the 30 minute proof, the idempotency key and the three gate reasons; Kelola in the new shell | Gate tests at 29:59 and 30:00 pass, and the Pos is checked outdoors at midday and at night on the real gate phone (14.3) |
| Pre-pilot | Mon 15 to Fri 26 Feb | none | Section 16 | Section 16's exit criteria are met |
| Fix, then go or no-go | Mon 1 to Fri 5 Mar | A fix tag if needed | Critical findings fixed and retested | The pilot sponsor decides go or no-go on the evidence of section 16 |
| Release freeze | Sat 6 to Mon 15 Mar | none | Nothing ships over Nyepi and Lebaran. The portal runs as it is, or on the old UI if the answer was no-go | No deploys in the window |
| Pilot and handover | Tue 16 to Wed 24 Mar | none | The pilot on the redesigned flows, and the handover in 15.5 | The handover list is signed by its receivers |
| Buffer | Mon 29 to Wed 31 Mar | none | Room for slips; 25 and 26 Mar are off | Nothing is planned here, because the internship end date is not confirmed (Q-015) |

Each tag is a rollback point: if a step breaks something that worked, the portal goes back to the previous tag in one command while the step is fixed (12.6).

### 15.2 The holiday calendar

| Date | Day off | Effect on the plan |
| --- | --- | --- |
| Thu 24 and Fri 25 Dec 2026 | Cuti bersama, Natal | Step 1 loses two days |
| Fri 1 Jan 2027 | Tahun Baru | Step 1 loses one day |
| Tue 5 Jan | Isra Mikraj | Step 1 loses one day |
| Fri 5 Feb | Cuti bersama (Imlek falls on Sat 6 Feb) | The inputs deadline is Thu 4 Feb, the last working day before it |
| Mon 8 to Mon 15 Mar | Nyepi (8), cuti bersama (9), Idul Fitri (10 and 11), cuti bersama (12 and 15) | The release freeze runs Sat 6 to Mon 15 Mar |
| Thu 25 and Fri 26 Mar | Cuti bersama, Wafat Yesus Kristus | The handover ends Wed 24 Mar |

Sources: [Antara on the 2027 holidays and cuti bersama](https://www.antaranews.com/berita/5748023/daftar-libur-nasional-2027-dan-cuti-bersama-total-26-hari) and [Katadata on Natal 2026 and Tahun Baru 2027](https://katadata.co.id/lifestyle/varia/6b0d0d626b15e/jadwal-libur-natal-2026-dan-tahun-baru-2027-lengkap). Cuti bersama binds civil servants; a private company follows its own policy, so which of these days the branch observes is an open question in section 17. The plan assumes all of them, which is the safe reading.

### 15.3 The critical path: what the branch sends by Thu 4 Feb

The code can be finished on fictional data. These inputs cannot be invented, and each already has an ID in docs/open-questions.md. The requests go out in step 0, each with a named owner and the 4 February date.

| Input | Needed for | Open item |
| --- | --- | --- |
| Employees: NRP, job title, team, work email, and who administers accounts (docs/pilot/templates) | Every account in the pre-pilot | Q-001 |
| The Surat Tugas line: both SPV Service, mechanics, SDH, PDH, BM, ADH, Cashier, and the requesters' emails | Routing and reminders for Surat Tugas | Q-019 |
| Vehicles: the 43 units (8 dinas, 35 bersama), holders, approvers and backups | Pinjam Kendaraan and the Pos | Q-002 |
| Teams and PICs for GA, IT and K3 | Tiket IT and Temuan routing | Q-003 |
| Assets, partners, PICs and the stocktake period | Aset and Konfirmasi perangkat | Q-004 |
| The official starting letter number for 2027 | Nomor Surat | Q-010 |
| A signed P2H procedure, with the photo hazard code matrix checked | Pinjam Kendaraan | Q-014 |
| A signed ST processing and cash-out procedure, the branch's working hours, and the H-2 and H-1 16.00 targets confirmed | Surat Tugas and the Cashier | Q-019 |
| The server, a domain with trusted HTTPS, and an operator for deploy and restore. The [hosting plan drafted on 10 December](https://claude.ai/artifact/MXrrXA25furMMPioVZ89bo) is awaiting review | Everything; the Pos refuses to run without trusted HTTPS | Q-006, Q-007 |
| An off-server backup target and a named holder of the encryption key | Holding real data at all (UAT-024) | Q-008 |
| An authorized email sender and one test that reaches a real inbox | Email codes, reminders, the Cashier email | Q-017 |
| The gate phone, the officers and their PINs, and an approved Pos SOP | The Pos | Q-018 |
| A pilot sponsor and an activation date | The go or no-go | Q-015 |

**If any input arrives after Thu 4 Feb**, the build still finishes on fictional data, the pre-pilot moves to Tue 16 to Wed 24 Mar, and the pilot becomes the first job of whoever receives the handover. The plan never runs a pre-pilot on invented master data, because a reminder sent to the wrong supervisor teaches nothing and costs trust.

### 15.4 Scope cut

If the pace or the inputs slip, cut in this order:

1. Kelola keeps its current page bodies inside the new shell. Only admins use it, and they can live with the old look for a month.
2. Temuan, Nomor Surat, Aset, Konfirmasi perangkat, Informasi, Pelatihan & pencapaian and Feedback dan bug keep their current bodies inside the new shell, restyled through the tokens only.
3. Dasbor waits; Beranda carries the pre-pilot.

Never cut: the four flows the pre-pilot exists to test (Surat Tugas with the Cashier, Tiket IT from the public door, Pinjam Kendaraan through the Pos, and Beranda with Kotak masuk), the tests of section 14, and any business rule. Reason: the pre-pilot can only teach the team about screens people use in it, and one consistent frame matters more than every page body being new.

### 15.5 What the handover hands over

| What | To whom |
| --- | --- |
| This plan, the whiteboard, the design system, the key screens canvas, and the specs and CLAUDE.md of section 18, copied into the repo's docs folder by the build | The design system owner after March 2027 (open, section 17) |
| The daily checks of section 16.6, the backup and restore proof, and docs/pilot results with evidence | The IT operator named under Q-007 |
| docs/open-questions.md with an owner and a date on every open item | The pilot sponsor |
| System accounts, handed over in person; no password is ever written in Markdown or Git (AGENTS.md) | The account administrator named under Q-001 |

## 16. Pre-pilot plan

The pre-pilot does not ask whether the portal works; on fictional data, 258 of the 260 automated ADM scenarios already pass (the other two are load runs that missed their target). It asks whether the branch's own people, with their real data, see whose turn it is and act without help, and whether the reminders and the Pos hold up in daily use. It runs Mon 15 to Fri 26 Feb 2027 on the target server with real master data, while today's process stays the official record.

### 16.1 Who takes part

| Group | Who | Why |
| --- | --- | --- |
| The eight ADM job titles of DEC-049 | ADH, Secretary, Cashier, GA Officer, GA Maintenance, IT Officer, AR Officer, Security | They own the flows under test, and each already has its scenarios in docs/pilot/prepilot-adm-scenarios.csv |
| The Surat Tugas line | SPV Service, SDH, PDH and BM, as named under Q-019 | Approvals and reminders only mean something with the real line |
| Requesters | Some of the mechanics and staff who request Surat Tugas or report IT problems | The public door is half of both flows |
| The gate | The officers of both shifts | The Pos has to be seen by day and at night |

The sponsor names the people (Q-015); one person per job title is the minimum that runs every flow. Accounts are handed over in person, and the first login forces a new password (UAT-001). Before any real data is loaded, the branch's legal or HR owner signs off the lawful basis for it (section 13).

### 16.2 How it runs

- **In parallel, not live.** For both weeks the official record stays where it is today: Surat Tugas on its current route, gate exits in the post book, cash-out by the current SOP. Real requests are also entered in the portal. Reason: no trip and no cash depends on a pre-pilot, and the two records can be compared.
- **Same-day mirroring.** A decision made outside the portal is entered in the portal the same day. Otherwise the V4 reminders keep firing on a request that is already settled, and the reminder goal measures noise the plan created.
- **Week 1, Mon 15 to Fri 19 Feb.** Monday: a 30 minute kickoff per role group, accounts, and the baselines of 16.3. Monday to Wednesday: the usability sessions of 16.4. From Tuesday: real work in parallel. Friday: review of every feedback item and one batch of fixes.
- **Week 2, Mon 22 to Fri 26 Feb.** UAT-001 to UAT-024 with the real roles, then the 159 human ADM scenarios, the 95 critical ones first. The operator runs the capacity test (UAT-023) and the restore (UAT-024) on the target server. Thursday: evidence compiled. Friday: exit review with the sponsor.
- **Fixes.** A critical issue (it blocks a flow, loses data, or breaks a rule) is fixed the same day, shipped after working hours under its own tag, and retested. Everything else waits for the Friday batch or the fix week. No new features during the pre-pilot.
- **Where feedback goes.** Feedback dan bug, with the page and a screenshot that shows no password and no one else's personal data (docs/prepilot-adm-runbook.md). Every finding gets a row in docs/pilot/issue-register.csv with a severity: critical, high, moderate or low.

### 16.3 Learning goals and baselines

No session has run yet, so the pre-pilot sets learning goals, not targets: it measures and promises nothing.

| Goal | Question | Evidence | Recorded in |
| --- | --- | --- | --- |
| Turn | Does each person see when it is their turn, and act without help? | Unassisted completion, time, hesitations and errors per session | docs/pilot/usability-sessions.csv |
| Holder | Can a requester say who holds the request now without asking anyone? | The answer at the end of each requester session, and the calls or messages asking where a request is, collected at each Friday review | Usability sheet, review notes |
| Reminders | Does each reminder reach the right person in the slot V4 sets, and does anyone call it noise? | Delivery records against st\_streams.next\_at, and participant feedback | Pengiriman email page, Feedback dan bug |
| Gate | Does the Pos record every legitimate exit and return, by day and at night, and refuse every bad code? | Catat keluar and Catat masuk records against the post book, and every "Tidak dapat diverifikasi" | Gate records, post book, issue register |
| Rules | Does every business rule behave exactly as before? | UAT-001 to UAT-024 and the human ADM scenarios | uat-checklist.csv, prepilot-adm-scenarios.csv |

**Baselines.** Before Mon 15 Feb, the owner of each process writes down today's numbers where a record exists, and "no record" where none does. Nobody estimates a baseline.

- Surat Tugas: days from request to final approval and to cash-out, for the requests of January 2027, if the current route keeps dates.
- The gate: exits per day, from the post book.
- Tiket IT: problems reported per week and days to close, from whatever channel the branch uses today.

The exit review shows the baselines and the two weeks side by side and draws no conclusion from them. Two weeks of parallel running is too short and too disturbed to prove a time saving; the pilot in March is where that question starts.

### 16.4 Usability sessions

Run USAB-001 to USAB-012 as written in docs/12-usability-validation.md: 20 to 30 minutes per role, on phone and desktop, in light and dark. They predate Surat Tugas V4 and the public door, so the plan adds six sessions for the redesigned flows, numbered after the existing rows (proposed; not yet in the sheet):

| ID | Role | Task, read to the participant |
| --- | --- | --- |
| USAB-013 | Requester, public door | Ajukan Surat Tugas, lalu cari tahu siapa yang memegangnya sekarang |
| USAB-014 | Approver in the Surat Tugas line | Temukan pengajuan yang menunggu kamu, lalu setujui atau tolak dengan alasan |
| USAB-015 | ADH | Beri persetujuan akhir untuk pengajuan yang berangkat besok |
| USAB-016 | Cashier | Konfirmasi ST diproses, lalu catat kas keluar |
| USAB-017 | Reporter without an account | Laporkan masalah IT dengan kode dari email, lalu periksa jawabannya |
| USAB-018 | Security, night shift | Periksa bukti izin, lalu catat kendaraan keluar |

The facilitator is not the designer: a colleague who did not design the screens facilitates, and Cryo takes notes. If that cannot happen, the session notes say so, because people go easier on screens when their designer is in the chair. Only real sessions fill a row; a row is never completed by estimate (docs/12-usability-validation.md).

### 16.5 Ready to start, checked on Fri 12 Feb

If any line is false, the start moves.

1. Every input in 15.3 is loaded, and the Data readiness page shows no gap for the four flows.
2. The server answers /health over trusted HTTPS, last night's backup exists, and a restore to a separate database has been proven once.
3. One real email of each kind reached a branch inbox: the email code, a Surat Tugas reminder and a Cashier email (Q-017).
4. The gate phone is paired, every officer's PIN works, and the Pos has been checked outdoors at midday and at night.
5. Every participant has an account and has logged in once.
6. The fallback SOPs are printed where they are used: at the post (phone the approver, write in the post book) and at the Cashier's desk.
7. The pre-pilot database holds no fixture or demo data; "data simulasi" appears only on training material.
8. Going back to the previous tag has been rehearsed once on the server.
9. Feedback dan bug opens from every page, and every participant has sent one test item.
10. The lawful basis sign-off of section 13 is in hand, and the sponsor has booked the exit review for Fri 26 Feb.

### 16.6 Daily checks and who does them

Cryo runs these checks at 08.00 and 13.00 WIB on every working day of the pre-pilot. The IT Officer joins them in week 2 and owns them after the handover (15.5). Each round should take about 15 minutes; that is an estimate.

| Check | Healthy when | If not |
| --- | --- | --- |
| operational\_heartbeats | Both heartbeats are less than 5 minutes old (portal:heartbeat runs every minute, so five misses rule out one slow minute) | Restart the stalled worker or scheduler, then log an issue; reminders and emails depend on both |
| Pengiriman email | No failed or stuck delivery since the last round | Retry once; a second failure is critical, because a missed reminder breaks V4 |
| portal:diagnose | Every check passes | Save the output, without secrets, as evidence and log an issue |
| Feedback dan bug | Every new item has a severity | Triage it now; a critical item starts the same-day fix |
| Backup | Last night's backup exists and its size is in line with the night before | Run it by hand and tell the operator |
| Surat Tugas reminders | Every open request has a next\_at, and the last dispatches sit in the V4 slots | Compare with section 11 and log an issue |

A critical issue reaches Cryo by phone as well as through Feedback dan bug. Cryo decides within the hour between a fix and a rollback to the previous tag, and tells the sponsor the same day.

### 16.7 Exit criteria, reviewed on Fri 26 Feb

These come from docs/10-pilot-readiness.md, unchanged:

- Every critical scenario passes: the critical UAT rows and the 95 critical human ADM scenarios. not\_run and blocked never count as a pass.
- No critical issue is open in docs/pilot/issue-register.csv.
- A restore on the target server proves RPO 24 hours and RTO 8 hours (UAT-024).
- The capacity test with 20 active users on the target server is recorded against a target agreed beforehand (UAT-023). The October laptop runs had no errors but a p95 of 2.8 and 7.6 seconds, so this line is a real risk (section 17).
- All 18 usability sessions are run and recorded. Their findings feed the fix week; they do not pass or fail.
- The daily checks ran on every working day.

The charter's 95 percent pass target was proposed but never approved, so the plan does not use it. The sponsor's go or no-go comes in the fix week, after the fixes are retested (15.1).

## 17. Risks and open questions

The largest risks sit outside the code: inputs, people and time. Each risk names the early sign that it is happening and what the plan does then. The decisions in 17.2 are Cryo's; the questions in 17.3 belong to the branch, and each names the step it blocks.

### 17.1 Risks

| Risk | How likely | Impact | Early sign | Response |
| --- | --- | --- | --- | --- |
| Branch inputs miss Thu 4 Feb | High. Q-001 to Q-008 have been open since at least October 2026, and docs/open-questions.md records no owner for any of them | The pre-pilot moves to 16 to 24 Mar, and the pilot passes to the next owner (15.3) | A request from step 0 still has no named owner on Fri 8 Jan | Chase at every Friday review, keep building on fictional data, and apply the scope cut (15.4) |
| No authorized email sender | Medium. The Gmail App Password was still missing in October (Q-017) | No email code, so the public door cannot confirm anyone; no reminder emails, so V4 is only half tested | No real inbox test by Fri 22 Jan | Ask for a transactional email account (the hosting plan proposes one); without it, reminders run in Kotak masuk only and the exit review says so |
| Slow pages on the target server | Medium. The October laptop load runs had no errors but a p95 of 2.8 and 7.6 seconds (ADM-A-0B1B4B695D, ADM-A-F4B880DCA4) | Budgets of 14.1 missed, and participants blame the redesign for the server | Lighthouse CI fails on gz-shell, or UAT-023 misses its target | Measure on the target server in step 4, fix the slowest routes before adding anything, and resize the server only inside the office's monthly cap |
| Reminder noise in the parallel run | Medium | Participants learn to ignore reminders before the pilot starts | Feedback that calls reminders wrong or late, or reminders on settled requests | Same-day mirroring (16.2) and the daily reminder check (16.6) |
| One person holds all the knowledge | High. Cryo builds, runs and checks everything, and the internship ends in March | After March nobody can fix, deploy or restore | The IT Officer has not joined the daily checks by Mon 22 Feb | The IT Officer shadows from week 2; the handover pack (15.5) and the specs and CLAUDE.md of section 18 let the next person, or an AI assistant, continue |
| A shared proof screenshot travels | Low. The 30 minute window chosen at Checkpoint A gives it time | A vehicle leaves on someone else's proof | An exit where the officer's check of name, NRP or plate failed | The officer's identity and plate check is the main guard (section 5); gate records are reviewed every Friday |
| The Pos fails outdoors | Medium. Glare, night and the real phone's camera are untested (Q-018) | Officers fall back to the post book and stop trusting the Pos | The outdoor check in step 4 fails | Day and night themes (section 10), the fallback SOP printed at the post, and fail-closed never bends |
| Two looks at once after a scope cut | Medium, and only if 15.4 is used | Participants read old page bodies as broken | Feedback about pages that look different | Tokens restyle every page, and the kickoff names which pages are new |
| Real data without a sign-off | Low while 16.5 holds | A personal data breach under UU PDP | Data loading starts before the sign-off is in hand | No real data before the sign-off (16.5, line 10) |
| The design system decays after March | High without an owner | Components fork, yellow spreads, and the look drifts back to a template | A raw hex value or a new button style in a pull request | CI rejects raw hex and checks contrast (12.4), and an owner is named (17.3) |

### 17.2 Decisions for Cryo

| Decision | Recommendation | Reason | Needed by |
| --- | --- | --- | --- |
| The branch the build starts from: the original, or ux-plan (not merged; last tag ux-p3-speed) | ux-plan at its last tag, tagged again as gz-step0 | It already holds DEC-067 to DEC-069, and its test debt is listed in 14.2; starting from the original means redoing or cherry-picking that work | Step 0, Mon 14 Dec |
| Yellow: #FFD500, sampled from the official logo, or #F4C400 from DEC-067 | #FFD500 until a vector logo says otherwise | The logo is what the brand will be checked against, and DEC-067 picked its value without the logo file | Step 1, Mon 21 Dec |
| The grouped Cashier email, new in section 11 | Yes | Four requests due in one slot become one email, and each request keeps its own delivery record | Step 3, Mon 25 Jan |
| An amount field on kas keluar: V4 10.2 allows the actual amount "if supported by company policy", and the code has none | Leave it out until the cash-out SOP asks for it | It is a migration and a new money field, and nothing asks for it yet | Step 3 |
| Emails in the kamu voice (9.7), or formal | kamu | One voice everywhere, as decided at Checkpoint A | Step 2, Mon 11 Jan |
| The English option: the portal ships an English locale today (lang/en, i18n.ts), and UAT-011 and UAT-021 test it | Keep it, with Indonesian as the source and the default | The files win over the brief; English strings change in the same commit as the Indonesian ones | Step 1 |
| The officer PIN at the Pos is a memorized secret, which WCAG 3.3.8 counts as a cognitive test | Keep it, allow showing the digits while typing, and record it as a known gap | On a shared phone the PIN is what ties an exit to one officer | Step 4, Mon 8 Feb |

### 17.3 Questions for the branch

| Question | Who answers | Needed by | Blocks |
| --- | --- | --- | --- |
| Which cuti bersama days does the branch observe, and what are its working hours? | HR or the ADH (Q-019) | Thu 4 Feb | The V4 reminder windows and the roadmap's dates |
| Does {request\_day} in the V4 emails mean the age in days or the request date? | The Surat Tugas process owner | Step 2 | Email copy; 9.7 shows both until then |
| Is the order assumed in V4 section 17 right, with the ST processed before cash goes out? | The Surat Tugas process owner | Step 3 | The Cashier checkpoints |
| Where is the official vector logo? | The brand owner at head office or the branch | Step 1 | Tokens and the shell; the official PNG files are used until then |
| Who signs off the lawful basis and the data location under UU PDP? | The branch's legal or HR owner | Thu 4 Feb | Any real data (16.1) |
| A UT subdomain on Cloudflare, or a new domain? | IT and the sponsor (Q-006) | Thu 4 Feb | HTTPS, the email sender and the Pos |
| Who holds the backup encryption key? | The sponsor and the IT operator (Q-008) | Thu 4 Feb | Real data (UAT-024) |
| Is VAT added to the hosting invoice, and does the total stay inside the monthly cap? | Finance | Before purchase | The hosting plan |
| Who sponsors the pilot, and when does the internship end? | The mentor (Q-015) | Step 0 | The go or no-go and the handover date |
| Who owns the design system after March 2027? | The sponsor | Wed 24 Mar | The handover (15.5) |
| Approve or drop the charter's 95 percent UAT target | The sponsor | Fri 26 Feb | Nothing; the exit criteria already work without it (16.7) |

In step 0, every question here goes into docs/open-questions.md with an owner and a date, so the repo keeps the one list.

## 18. Build specs

Five Markdown files turn this plan into work that a person or an AI assistant can build and check without asking. They sit in the project files, in the folder ground-zero-plan, and move into the repository at gz-step0: the specs to docs/specs/ and CLAUDE.md to the repository root, where it replaces today's file and keeps its text. Each spec was checked against the code, read only, on 11 Dec 2026: branch ux-plan at 39580c1, tag ux-p3-speed. Re-check a spec against the code before its step starts, because the code keeps moving.

### 18.1 The files

| File | What it holds | Lands in |
| :-- | :-- | :-- |
| feature-spec-template.md | The shape every spec follows: header, job, success, rules kept with their sources, scope, screens and states, copy, data contract, interaction, accessibility, performance, tests, rollback, done and open questions | Every later spec |
| spec-01-tokens-and-app-shell.md | Tokens from the design system with type in rem, the three layouts, navigation and its two counts, Pengaturan, the 301 map, and the old UI decisions it replaces | gz-tokens and gz-shell (step 1) |
| spec-02-workspace-home.md | The Pekerjaan read model, Beranda, Kotak masuk, the short display reference, and the test that the holder match always agrees with the policy | gz-home (step 2) |
| spec-03-surat-tugas-flow.md | The form in both doors, the Detail template, Setujui and Tolak, tracking for the requester, the Cashier views and the two confirmations | gz-st (step 2) and gz-cashier (step 3) |
| CLAUDE.md | Rules for an AI assistant building the redesign: today's file kept, then steps and tags, what a UI step never changes, design, copy, accessibility, budgets, commands and done | The repository root at gz-step0 |

Specs still to write, each from the template before its step: Pekerjaan with filters and saved views, and search (step 2); the public door with Lacak, the Pos and Kelola (step 4); Dasbor after the pre-pilot, since it waits under the scope cut of 15.4.

### 18.2 What writing the specs found

Reading the code line by line for the specs turned up places where this plan and the files disagreed. The files win, as the brief says, and the plan was corrected in the same pass.

| Find | Source | What changed |
| :-- | :-- | :-- |
| Approving needs a confirmation and allows a note | V4 section 7; StTaskController requires confirmed on every decision | "Setujui" opens a short sheet that states the consequence and holds "Catatan (opsional)". Sections 8.1, 8.3, 6.3 and 6.5 updated; gap G15 |
| Text size is set per account | DEC-055 | Type in rem, nothing under 12 px, inputs at 16 px or more; spec 01 keeps it and 7.3 says so |
| Fictional data is marked on the sign-in page and the profile only | DEC-028 | "Data simulasi" stays on design files, slides and handouts; 6.6 updated; gap G16 |
| Dialog rules learned on Safari | DEC-048, DEC-056 | No transform animation, viewport geometry, one guard for a dirty dialog; in spec 01 and CLAUDE.md |
| Surat Tugas has no draft state | st\_requests starts at pending (create\_st\_workflow migration) | Removed from sections 4 and 8.4 and from the whiteboard; answers stay in the tab until sent |
| One word, two meanings | "waiting" is a future step in the code and the active step in the design system | The design system's ApprovalStep states become active and upcoming at gz-st |
| The Cashier's order | V4 10.1 asks for urgency indicators, not an order; the query sorts by departure or submission only | "Lewat target first" is a new sort option, with a test |
| Old POST paths | A 301 turns a POST into a GET | Old POST endpoints stay as aliases for one release; GET paths answer 301 |
| A CLAUDE.md already exists | Repository root; it points to AGENTS.md and names an old folder path | The new file keeps its text, corrects the path and adds the rules for the redesign |
| Surat Tugas should not look different | V4 section 13 | Kept in intent: Surat Tugas uses the same templates as every service; gap G17 |
| Performance work is frozen | DEC-050 | The budgets of 14.1 apply once a DEC lifts the freeze for the gz steps |
| The canvas implied an amount on kas keluar | Decision 17.2 recommends no amount field | Canvas copy corrected |
