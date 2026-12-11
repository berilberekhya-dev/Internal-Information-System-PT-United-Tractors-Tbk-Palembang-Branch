# Spec 04: the public door, Halaman depan and Lacak pengajuan

Status: draft, not built. Written when the build stopped at the weekly usage cap, so the next session can start from it. It follows `feature-spec-template.md`.

## 0. Header

| Field | Value |
| :- | :- |
| Spec | 04, the public door |
| Tag | `gz-public` (roadmap step 4) |
| Plan sections | 6.3 screens 9 to 12, 8.3 (stepped forms), 13.2 (public door controls), 6.5 (URL table), 11 (public tracking), WCAG 3.2.6 in 10.x |
| Owner | Cryo |
| Status | Draft; waits on the open questions in section 14 |
| Checked against the code | 11 Des 2026, after the `gz-pos` tag |

## 1. Job

Siti Rahma from the Parts department has no account. She wants to report an IT problem or ask for a vehicle, send it, get a reference, and later see who holds it, without learning the portal.

## 2. What success looks like

- The front page lists the five services as a plain left-aligned list, one line each on when to use it, with "Lacak pengajuan" as a peer action and "Masuk" for staff. Help sits in the footer on every public page.
- Each service is a stepped form ("Langkah 2 dari 4"), with Kembali always available, a "Periksa jawaban" page that lists every answer with an Ubah link, then a confirmation with the short reference.
- Lacak asks for the email code once and lists what that mailbox sent, with the same status words and holder as the workspace.

## 3. Rules kept

| Rule | Source |
| :- | :- |
| Email code valid 10 minutes, 5 tries (now shown as tries left, DEC-077), 3 sends per 10 minutes, 1 minute between codes for Surat Tugas | `GuestIdentityController`, plan 13.2 |
| A reference number alone never grants access; the verified session is scoped to the person and service | `GuestSession`, V4 section 3 |
| Errors never say whether an email or NRP exists; an unknown Surat Tugas requester stops with "hubungi admin" and no code is sent | V4 section 3.2, docs/26 G9 |
| Private responses (no-referrer) on guest, gate and ST responses | `GuestSession`, `PrivateStResponse` |
| The server decides who may see a request; the page renders exactly that | AGENTS.md |

## 4. Scope

In: `PublicLayout` (banner, main, footer with Bantuan, new tokens, no navy scene), the new front page, the stepped form shell with Periksa jawaban for the five services, `/ajukan/{jenis}`, `/terkirim/{nomor}`, `/lacak`, `/lacak/{nomor}` with 301 from the old `/public/...` GET addresses (write endpoints keep their paths as aliases, as in `routes/legacy.php`).

Out: any change to who may submit what, to the email code rules (beyond the copy), or to Surat Tugas routing.

## 5. Screens and states

| Screen | Path | Template | The one primary action |
| :- | :- | :- | :- |
| Halaman depan | `/` | Daftar | none; each service row is a link |
| Identitas | `/ajukan/{jenis}/identitas` | Formulir bertahap | Kirim kode |
| Langkah n | `/ajukan/{jenis}/langkah/{n}` | Formulir bertahap | Lanjut |
| Periksa jawaban | `/ajukan/{jenis}/cek` | Hasil | Kirim |
| Terkirim | `/terkirim/{nomor}` | Hasil | Lacak pengajuan (secondary), no primary |
| Lacak | `/lacak`, `/lacak/{nomor}` | Daftar, Detail | Kirim kode |

## 6. Copy

Kamu voice, glossary words only, no em dash. Service lines come from the plan 6.3 screen 9 table. Outage and error sentences are those of plan 9.4 and 9.7.

## 7. Data and server contract

No new tables. `PublicServicesController::SERVICES` keeps its keys (`it`, `vehicle`, `feedback`, `surat-tugas`, `finding`); `jenis` is an Indonesian alias map (`tiket-it`, `pinjam-kendaraan`, `feedback`, `surat-tugas`, `temuan`) kept in one place.

## 8. Interaction

Stepped forms keep drafts (`DraftController`) so Kembali never loses answers. The submission key comes from the existing UUID utility (DEC-048).

## 9. Accessibility

WCAG 2.2 AA. Each step is its own h1. Banner, main and a contentinfo footer with Bantuan on every public page. 44 px targets. Zero serious or critical axe findings in light and dark at three text sizes.

## 10. Performance

Within the gz-shell JavaScript budget plus 10 percent. The carousel and honeycomb chunks, if kept, load only on the front page.

## 11. Tests

| Layer | Test | Tool |
| :- | :- | :- |
| Rules | new 301 map, jenis alias, tries left already covered | PHPUnit |
| Flow | IT ticket from the front page to Lacak; Surat Tugas through the code check | Playwright (rewrite of `public-services.spec.ts` for the plain list) |
| Accessibility | every public page | @axe-core/playwright |
| Look | 390 and 1440 px, light and dark | Playwright screenshots |

## 12. Rollback

`git checkout gz-pos`, then `npm run build`.

## 13. Done when

The four flows in plan 14.4 for the public door pass, the old spec's carousel and honeycomb cases are replaced or consciously kept, and the 301 map has a test.

## 14. Open questions

1. **The carousel.** Plan 6.3 screen 9 removes the carousel and honeycomb because they hide four of five services. Cryo asked about the animated front page with pictures during the build, so this needs an explicit choice: plain list only (the plan), plain list with the service pictures as row thumbnails, or the plain list plus the carousel as a decorative band. The existing `public-services.spec.ts` encodes the carousel behavior and would change with the answer.
2. **Palette of the public flow.** DEC from 9 Dec 2026 chose navy for the public flow; Checkpoint A chose warm grey and yellow for everything. The plan assumes the second.
