# Spec 01: Tokens and app shell

## 0. Header

| Field | Value |
| :- | :- |
| Spec | 01, tokens and app shell |
| Tag | gz-tokens, then gz-shell (roadmap step 1, Mon 21 Dec 2026 to Fri 8 Jan 2027) |
| Plan sections | 4 (navigation per role, URL scheme), 7 (design system), 8 (interaction), 10 (accessibility), 12.3 to 12.6 (where things live, token pipeline, migration) |
| Sources | The design system artifact (tokens.json, README, components/index.d.ts), AGENTS.md, DEC-044, DEC-055 |
| Owner | Cryo until the handover, then the design system owner (plan 17.3) |
| Status | Ready to build once decision 17.2 on the yellow value is made |
| Checked against the code | 11 Dec 2026, read only: branch ux-plan at 39580c1 (tag ux-p3-speed) |

## 1. Job

Everyone who opens the portal, on a phone at the workshop or a desktop in the office, needs to know at once where they are, how much is waiting for them and how to reach it. Every page needs the same colors, type and frame, so that no later screen can drift from the rest.

## 2. What success looks like

- Turn goal (plan 16.3): the counts on Beranda and Kotak masuk always match the server, and a tap on either leads straight to the waiting work.
- Every token pair passes the contrast script, and the shell has zero serious or critical axe findings in both themes and at all three text sizes.

## 3. Rules kept

| Rule | Source |
| :- | :- |
| Navigation shows only what the person's capabilities and assignments allow; a job title never grants approval | AGENTS.md (Aturan utama), plan section 2 |
| Text size per account: Kecil, Sedang or Besar (90, 100 or 120 percent), chosen only in Pengaturan with a preview; text that is 12 px or less does not shrink, nothing else goes under 12 px, inputs stay at 16 px or more; logos, icons, QR codes, emails and exports do not scale | DEC-055 |
| Theme and language are chosen in Pengaturan, Personalisasi only; no quick switch in the header | DEC-044 |
| Two languages ship today (lang/id, lang/en, resources/js/lib/i18n.ts); Indonesian is the source and the default | Repo, decision 17.2 |
| Lists and counts refresh by polling every 15 seconds while the tab is visible | Layout.tsx, plan 12.1 |
| Old paths answer with a 301 for one release | Plan section 4 |
| Fixtures stay fictional with realistic names and are never active in production. In the app the development marker sits on the sign-in page and the profile, not on every screen; "Data simulasi" labels design files, slides and training handouts | AGENTS.md (Aturan utama), DEC-028 |
| Dialogs and sheets use viewport geometry with a 12 px gutter and the safe area, never a transform animation; the body is flex 0 1 auto so it shrinks and scrolls when the keyboard opens; the opener is recorded before mount so focus returns on Safari; one guard covers a dirty dialog on close, footer and Escape; beforeunload stays native | DEC-048, DEC-056 |
| Submission and idempotency keys come from the existing UUID utility with its getRandomValues fallback and stay stable across a resume | DEC-048 |
| The boot and navigation skeleton markup stays identical in PageSkeleton.tsx and partials/page-skeleton.blade.php; only its styling changes | DEC-066 |
| The build keeps the graph check (scripts/check-build-graph.mjs); it is never removed as an optimization | DEC-056, package.json |
| No !important outside the reduced motion block | DEC-069 |
| Performance work stays frozen unless a DEC lifts it; the budgets of plan 14.1 need that DEC for the gz steps | DEC-050, DEC-069 |

The UI parts of DEC-045, DEC-056, DEC-058, DEC-065, DEC-066, DEC-067 and DEC-069 (geometry, navigation catalog, spacing, theme and font, brand intro, CSS layout), and the header geometry of DEC-044, are replaced by this spec; the rules of those entries listed in the table above stay. Each replaced rule is named in one new DEC entry at gz-shell, so AGENTS.md and decisions.md never contradict the code.

## 4. Scope

In:

- tokens.json from the design system, committed unchanged to `design/tokens/`; a style-dictionary build to `resources/css/tokens.css` and a typed token map; Tailwind 4 `@theme` in `resources/css/app.css` reading the tokens.
- A CI step that rebuilds the tokens and fails if the generated files differ from the commit.
- A contrast script over every pair the token notes name (text 4.5:1, large text and control edges 3:1) that fails the build on a miss.
- A lint that rejects raw hex colors outside tokens.css and px font sizes in components.
- Plus Jakarta Sans, variable, self hosted, Latin and Latin Extended subsets, `font-display: swap` with a metric-matched fallback.
- Three layouts in `resources/js/layouts/`: WorkspaceLayout, PublicLayout and PosLayout.
- NavBar (rail and bottom bar), the account menu, the Lainnya sheet, and the two counts.
- Skip link, landmarks, the document title pattern, the focus ring and reduced motion.
- The 301 map for every renamed path in the URL table of plan section 4.
- Pengaturan, Personalisasi (Tema, Bahasa, Ukuran teks) moved into the new frame.

Out: search (its own spec), the content of Beranda (spec 02), the body of any other page (each page moves in its own commit, plan 12.6), and the Pos screens beyond PosLayout (gz-pos).

## 5. Tokens

The design system's tokens.json is the source; the names below are the names code uses.

| Group | Tokens |
| :- | :- |
| Grounds | kanvas, panel, cekung |
| Text | teks, teks-redup, teks-di-kuning, teks-di-bahaya, teks-di-verdik |
| Lines | garis (decorative only), garis-kontrol (every control edge) |
| Act here | kuning, kuning-tekan |
| Danger | bahaya, bahaya-tekan |
| Chrome | bingkai, bingkai-teks, bingkai-teks-redup |
| Focus | fokus |
| Status | status-netral-bg, status-netral-teks, status-menunggu-garis, status-diproses-bg, status-diproses-teks, status-selesai-bg, status-selesai-teks, status-ditolak-bg, status-ditolak-teks, status-ditahan-bg, status-ditahan-teks |
| Gate verdict | verdik-sah, verdik-tidak-sah, verdik-netral |
| Charts | grafik-seri, grafik-sorot |
| Scrim | tirai |

Type is written in rem so that the text size setting of DEC-055 scales it from the root.

| Style | Size and line | Weight | Use |
| :- | :- | :- | :- |
| judul-halaman | 1.5rem / 2rem | 700 | One page title |
| judul-bagian | 1.125rem / 1.625rem | 600 | Section, panel and dialog titles |
| judul-item | 1rem / 1.5rem | 600 | Work item titles |
| isi | 1rem / 1.5rem | 400 | Body and input text |
| isi-kecil | 0.875rem / 1.25rem | 400 | Metadata, help, times |
| label | 0.875rem / 1.25rem | 600 | Field labels, chips, flags |
| angka | 1rem / 1.5rem | 600, tabular figures | References, amounts, dates, times |
| mikro | max(0.75rem, 12px) / 1rem | 500 | Navigation labels, chart axes, the Data simulasi tag |
| pos-verdik | 2rem / 2.5rem | 700, uppercase | The gate verdict band only |
| pos-plat | 2.5rem / 3rem | 700, tabular figures | The plate at the gate |
| pos-tombol | 1.25rem / 1.75rem | 700 | Gate button labels |
| pos-isi | 1.125rem / 1.75rem | 500 | Gate details |

Inputs use `max(1rem, 16px)`, so phones never zoom and the Kecil setting never shrinks a field.

Space runs space-1 (0.25rem) to space-12 (3rem) and scales with text. Radius is fixed: radius-chip 6px, radius-kontrol 8px, radius-panel 12px, radius-lembar 16px, radius-penuh 999px. shadow-lapis is only for layers above the page. Fixed sizes: target-sentuh 44px, target-pos 64px, lebar-baca 680px, lebar-rel 88px, tinggi-bilah 64px, lebar-panel-aksi 360px.

Themes: light is the default. Ikuti perangkat follows prefers-color-scheme. The server writes the account's choice on `<html>` before first paint, so a page never flashes the wrong theme.

## 6. The shell

| Width | Workspace | Public door |
| :- | :- | :- |
| Under 1024 px | One column, page margin space-4, bottom bar of tinggi-bilah plus the safe area | One column, a header with ut-logo.png on kanvas, and help in the same place on every page (WCAG 3.2.6) |
| 1024 px and up | The bingkai rail (lebar-rel) with ut-icon.png at the top, then the main column; detail pages add the Langkah berikutnya column (lebar-panel-aksi) | The same header, content within lebar-baca |

Decision in this spec: the rail starts at 1024 px. Reason: the Cashier and Secretary work on desktops of 1366 to 1920 px (an assumption in plan section 2), and a tablet held upright keeps the bottom bar within thumb reach. At 200 percent zoom a 1366 px desktop drops under 1024 px and gets the phone frame, which is the reflow WCAG 1.4.10 asks for.

Navigation: at most five destinations per person, chosen by the server from capabilities, as in the table "Navigation per role" of plan section 4. Everything else sits under Lainnya; Pengaturan, Bantuan and Keluar sit in the account menu. Security uses the Pos, not this bar.

Counts: Beranda shows the number of items where it is the viewer's turn (spec 02), and Kotak masuk the unread items in Perlu tindakan. The badge is kuning with a 2px bingkai ring, shows "99+" above 99, and is `aria-hidden`; the same number is repeated as hidden text.

## 7. Copy

| Key | Text | Where |
| :- | :- | :- |
| skip | Langsung ke konten | First focusable element |
| nav.label | Navigasi utama | aria-label of the nav |
| nav.items | Beranda, Pekerjaan, Layanan, Kotak masuk, Lainnya, Aset, Kendaraan, Surat, Surat Tugas, Dasbor, Kelola, Feedback | Rail and bottom bar |
| nav.count | {n} perlu tindakan (Beranda), {n} belum dibaca (Kotak masuk) | Hidden text beside each count |
| account | Pengaturan, Bantuan, Keluar | Account menu |
| settings.section | Personalisasi | Pengaturan |
| settings.theme | Tema: Terang, Gelap, Ikuti perangkat | Pengaturan |
| settings.language | Bahasa: Indonesia, English | Pengaturan |
| settings.size | Ukuran teks: Kecil, Sedang, Besar | Pengaturan, with a live preview line |
| title | {Judul halaman}, Portal UT Palembang | Document title |
| demo | Data simulasi | Tag on design files, slides and handouts only; the app follows DEC-028 |

## 8. Data and server contract

Shared Inertia props, built by the server on every response:

- `user`: name, job title, department.
- `nav`: a list of label, Lucide icon name, href, current, and an optional count, already filtered by capability.
- `counts`: beranda and kotakMasuk, refreshed by the 15 second partial reload while the tab is visible.
- `preferences`: tema, bahasa, ukuranTeks.

Each count is one indexed query, measured in the gz-shell build. No migration: the preferences are already stored per account (DEC-044, DEC-055).

## 9. Interaction and accessibility

- Every interactive element shows a 2px fokus ring with a 2px offset; on bingkai the ring is kuning in both themes.
- Landmarks: header, nav with its label, main, and an aside for the Langkah berikutnya panel on detail pages. The skip link jumps to main.
- After an Inertia visit, focus moves to the page title (`tabindex="-1"`) and the new title is announced.
- The bottom bar and the phone ActionBar never cover the focused element (WCAG 2.4.11): `scroll-padding-bottom` equals the bar height plus the safe area.
- The active item has `aria-current="page"`, a kuning pill and weight 700, so color is never the only cue.
- Targets are at least 44px; the page reflows at 320px and at 200 percent zoom; with reduced motion every change is instant.

## 10. Performance

- Only the Latin subset of the font is preloaded; Latin Extended loads through unicode-range when a page needs it.
- The ut-icon.png and ut-logo.png images carry width and height (CLS).
- The size of the first gz-shell build, plus 10 percent, becomes the JavaScript budget for every route (plan 14.1).

## 11. Tests

| Layer | Test | Tool |
| :- | :- | :- |
| Rules | Each role in the plan's navigation table gets exactly its destinations; a job title alone adds none | PHPUnit 12 |
| Rules | The Beranda count equals the items where it is the viewer's turn, for three roles on fixtures | PHPUnit 12 |
| Flow | Every destination by keyboard at 390 and 1440 px; every old path answers 301 and lands on the right page | Playwright |
| Accessibility | The shell in light and dark, at Kecil, Sedang and Besar | @axe-core/playwright |
| Look | The 14 components and the shell at 390 and 1440 px, both themes | Playwright screenshots |
| Tokens | Generated files match; every contrast pair passes; no raw hex; no px font size in components | Token pipeline |

## 12. Rollback

The tag before this spec is gz-step0. The new tokens and layouts live beside the old CSS until the last page moves, so going back to gz-step0 restores the old frame in one command. There is no migration to undo.

## 13. Done when

The definition of done in plan 14.4, plus: the 301 map is complete and tested; the contrast script, the hex lint and the generated-file check run in CI and pass; all three text sizes pass axe and reflow; the DEC entry naming the replaced UI rules is in decisions.md.

## 14. Open questions

| Question | Who answers | Blocks |
| :- | :- | :- |
| Kuning #FFD500 or #F4C400 | Cryo (plan 17.2) | gz-tokens |
| Where the official vector logo is | The brand owner (plan 17.3) | Nothing; the official PNG files are used until then |
| Keep the English option | Cryo (plan 17.2) | gz-shell |
