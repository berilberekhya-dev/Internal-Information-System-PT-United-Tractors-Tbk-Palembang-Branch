# Spec 02: Workspace home (Beranda and Kotak masuk)

## 0. Header

| Field | Value |
| :- | :- |
| Spec | 02, workspace home |
| Tag | gz-home (roadmap step 2, Mon 11 to Fri 22 Jan 2027) |
| Plan sections | 4 (Pekerjaan, statuses, navigation per role, Kotak masuk), 6.3 (screens 1 and 5), 8 (states), 11 (notifications) |
| Sources | Key screens canvas (Main, KotakMasuk), design system (WorkItemRow, StatusChip, Flag, EmptyState, InlineAlert, NavBar), V4 sections 3.2, 7 and 10.1, AGENTS.md |
| Owner | Cryo until the handover |
| Status | Ready to build after spec 01 |
| Checked against the code | 11 Dec 2026, read only: branch ux-plan at 39580c1 (tag ux-p3-speed) |

## 1. Job

When I open the portal, often from a reminder email, I want to see what is waiting for me, the most urgent first, so I can act on it without hunting through modules. When nothing waits for me, I want to see where my own requests are. This is the first page after Masuk for everyone with a workspace account; Security starts in the Pos instead.

## 2. What success looks like

- Turn goal (plan 16.3): in USAB-014 the participant finds the item that waits for them and opens it without help.
- Holder goal: every row names who holds the item now, so no one has to ask.

## 3. Rules kept

| Rule | Source |
| :- | :- |
| It is the viewer's turn only when a server policy allows the viewer an action now | Plan section 4 (my_turn), server policies |
| Approvers see decisions ordered by the nearest departure, then by waiting time | V4 section 7 |
| The Cashier sees past target first, then the nearest departure | Plan 6.3 screen 7, a new sort option on the existing StTaskController query (V4 section 10.1 asks for urgency indicators, not an order) |
| Everywhere else: Giliran kamu first, then oldest first, so nothing old starves | Plan section 4 |
| Heads read across departments and act only where a policy allows | AGENTS.md (Aturan utama) |
| An item leaves Perlu tindakan when the work is done, not when it is read; it is marked read after its destination opens | Plan section 4, NOTIF-004 |
| Previews carry no sensitive detail | V4 section 3.2 |
| Lists refresh by polling every 15 seconds while the tab is visible | Layout.tsx |

## 4. Scope

In:

- The read model: one projector per module and a SQL view, `work_items_v`, as a UNION ALL over the module tables (plan section 4). No business table, policy or migration history changes; the view arrives in its own migration with a working down().
- The short display reference (for example TK-2612-0318): a counter per type and month, issued with the same row lock as letter numbers. It is the one backend addition in this spec, with its own commit, migration, test and DEC entry.
- /beranda: Perlu tindakan, Sedang berjalan and the block for the person's role.
- /kotak-masuk with the tabs Perlu tindakan and Info.
- The counts that spec 01 shows in the navigation.

Out: /pekerjaan with filters and saved views (its own spec), the Detail template (spec 03 builds it for Surat Tugas first), search, and Dasbor.

## 5. Read model

| Column | Meaning | Comes from |
| :- | :- | :- |
| nomor | Short display reference | The new counter (section 4 above) |
| jenis | tiket-it, temuan, pinjam-kendaraan, surat-tugas, nomor-surat, klaim-aset, feedback | The module |
| judul | One line, for example "Rudi Hartono ke site Muara Enim" | The module's title fields |
| pemohon | Name snapshot at submission | Existing snapshots |
| pemegang | The account, the team, or the route step that must act next, plus its display name | Written by the same code paths that assign or route the work |
| status | One of the eight statuses | Mapped from the module state (plan section 4) |
| tahap | A stage code and its parameters, for example step 2 of 3, role SDH | Mapped from the module state |
| diajukan, berangkat, target | Clock fields | submitted_at, the departure date (V4 section 9.1) |
| diperbarui | Last change | The module |
| departemen | For head reads across departments | The module |

`status.ts` is the one place where a stage code becomes a sentence, using the viewer flags the server sends ("Menunggu persetujuan kamu (SDH, 2 dari 3)" for the holder, "Menunggu persetujuan Hendra Wijaya (SDH, 2 dari 3)" for anyone else).

Giliran kamu in a list is "the pemegang matches the viewer". A PHPUnit test walks every module state in the mapping of plan section 4 and asserts that this match and the module policy agree. If they ever disagree, the policy wins and the row is left out of Perlu tindakan.

## 6. Screens

### Beranda

| Part | Content |
| :- | :- |
| Title | "Perlu tindakan", with the lead sentence for the role (copy table) |
| Perlu tindakan | Up to 20 WorkItemRows where it is the viewer's turn, in the order of section 3, then "Lihat semua di Pekerjaan" when there are more |
| Sedang berjalan | Up to 5 of the viewer's own open requests and reports, then "Lihat semua" |
| Role block | What plan section 4 says each role sees first: Tim IT and Tim GA see team items with no PIC; the Cashier sees the counts of Siap diproses, Menunggu kas keluar and Lewat target, each linking to its queue; the ADH sees a one-line branch summary linking to Dasbor; the Secretary sees today's letter numbers and a secondary button "Daftarkan nomor surat"; Pengelola sistem sees data readiness gaps, new feedback and failed emails |

A row shows the reference and type, the Giliran kamu flag, the title, the stage sentence, the status chip, "Pemegang: ...", the clock (H-n with the departure date for Surat Tugas, otherwise the age), and one quiet action named for the work ("Tinjau", "Proses", "Cek hasil"). No yellow button appears anywhere in a list; the flag is the only yellow. From 720px wide the row becomes four columns, as WorkItemRow specifies.

Why 20 and 5: the first paint stays small on a phone over 4G, and the full lists already live in Pekerjaan.

### Kotak masuk

Two tabs with counts, Perlu tindakan and Info. Items are grouped by WIB day: Hari ini, Kemarin, Minggu ini, Sebelumnya. A row shows the type icon, a one-line title, the reference, the time and "Belum dibaca" while unread. A reminder row says when the next one comes, from `st_streams.next_at` (plan section 11). An item in Perlu tindakan stays until its work item is no longer the viewer's turn. "Tandai semua dibaca" exists on Info only.

### States

| State | What the person sees | Next step |
| :- | :- | :- |
| Loading | The existing skeleton, same markup, restyled through tokens only (DEC-066), shown after 300 ms | Wait |
| Nothing waits, own requests open | Perlu tindakan shows "Tidak ada yang menunggu kamu" in one line; Sedang berjalan stays below | Open an own request |
| Nothing at all | EmptyState: "Belum ada pekerjaan", "Pengajuan dan laporan kamu muncul di sini.", secondary button "Buka Layanan" | Layanan |
| Load failed | InlineAlert error: "Daftar belum bisa dimuat. Pekerjaan kamu tetap tersimpan.", action "Coba lagi" | Retry |
| Three polls failed in a row | InlineAlert warning: "Koneksi terputus. Daftar ini mungkin belum terbaru.", and the time of the last good refresh | Retry, or keep working |
| Someone else acted first | The row leaves Perlu tindakan on the next poll and the count drops; nothing pops up | The detail page handles a 409 (spec 03) |
| Session expired | The shared 419 handling of plan section 8 | Masuk, then back to Beranda |

## 7. Copy

| Key | Text | Where |
| :- | :- | :- |
| title | Perlu tindakan | Beranda h1 |
| lead.approver | {n} pekerjaan menunggu keputusan kamu. Yang paling dekat waktunya ada di atas. | Approvers and the ADH |
| lead.other | {n} pekerjaan menunggu kamu. Yang paling lama menunggu ada di atas. | Everyone else |
| lead.none | Tidak ada yang menunggu kamu. | When the list is empty |
| running | Sedang berjalan | h2 |
| running.lead | Pengajuan dan laporan kamu yang belum selesai. | Under the h2 |
| holder | Pemegang: {nama} | Row; "kamu" when it is the viewer |
| clock.st | H-{n}, berangkat {hari tanggal} | Surat Tugas rows |
| clock.age | Umur {n} hari, or Diajukan {waktu} | Other rows |
| more | Lihat semua di Pekerjaan | Under Perlu tindakan |
| more.running | Lihat semua | Under Sedang berjalan |
| empty.title | Belum ada pekerjaan | EmptyState |
| empty.text | Pengajuan dan laporan kamu muncul di sini. | EmptyState |
| empty.action | Buka Layanan | EmptyState |
| error | Daftar belum bisa dimuat. Pekerjaan kamu tetap tersimpan. | InlineAlert |
| retry | Coba lagi | InlineAlert |
| offline | Koneksi terputus. Daftar ini mungkin belum terbaru. | InlineAlert |
| updated | Diperbarui {jam} WIB | Under the title after a failed poll |
| inbox.tabs | Perlu tindakan, Info | Kotak masuk |
| inbox.groups | Hari ini, Kemarin, Minggu ini, Sebelumnya | Kotak masuk |
| inbox.unread | Belum dibaca | Row |
| inbox.rule | Pekerjaan keluar dari tab ini setelah tindakannya selesai, bukan setelah dibaca. | Foot of Perlu tindakan |
| inbox.markall | Tandai semua dibaca | Info tab only |
| inbox.empty.action | Tidak ada yang perlu kamu tindak lanjuti. | Empty Perlu tindakan |
| inbox.empty.info | Belum ada kabar baru. | Empty Info |

## 8. Data and server contract

`GET /beranda` returns:

- `perluTindakan`: up to 20 rows in the WorkItemRow shape of the design system (nomor, type, title, stage, status, holder, myTurn, overdue, clock, href, action) and a total.
- `sedangBerjalan`: up to 5 rows and a total.
- `blokPeran`: the role block, already filtered by capability.
- `counts` and `diperbarui` (ISO time).

The page reloads only those props every 15 seconds while the tab is visible. `GET /kotak-masuk?tab=tindakan` or `tab=info` returns the grouped items; opening an item marks it read after the destination loads (NOTIF-004). Every row the server sends has passed the policy for the viewer, and every preview follows V4 section 3.2.

## 9. Interaction and accessibility

- Each list is a `ul` under its own h2; the title is the row link and the quiet action sits above it, as WorkItemRow specifies, so each row has two clear tab stops.
- Status and flags always carry their words; the clock uses tabular figures.
- A count change is not announced on every poll. The count in the navigation carries hidden text, and the title area has a polite live region that speaks only when the number of items waiting for the viewer goes up.
- The tabs in Kotak masuk follow the tabs pattern (arrow keys between tabs, the panel in the tab order).

## 10. Performance

`work_items_v` must use the indexes of each module table in every branch of the UNION ALL; `EXPLAIN` on the pre-pilot data is part of done. Beranda loads no chart, scanner or table library.

## 11. Tests

| Layer | Test | Tool |
| :- | :- | :- |
| Rules | The holder match agrees with the policy for every module state in plan section 4 | PHPUnit 12 |
| Rules | Ordering for an approver, the Cashier and a requester matches section 3 | PHPUnit 12 |
| Rules | A notification leaves Perlu tindakan when the work is done, not when read | PHPUnit 12 |
| Rules | The short display reference is unique under concurrent issue | PHPUnit 12 with the existing concurrency helpers |
| Flow | An SDH opens Beranda from a reminder link, opens the first item, approves it, comes back, and the count has dropped | Playwright |
| Accessibility | Beranda and Kotak masuk in both themes and all text sizes | @axe-core/playwright |
| Look | Screens 1 and 5 of the canvas at 390 px; Beranda at 1440 px | Playwright screenshots |

## 12. Rollback

The tag before this spec is gz-shell. The view and the counter arrive in their own migrations with working down() methods; old pages keep working because they do not read the view.

## 13. Done when

The definition of done in plan 14.4, plus: the agreement test passes for every module state; `EXPLAIN` shows index use; the canvas screens 1 and 5 match the build at 390 px.

## 14. Open questions

| Question | Who answers | Blocks |
| :- | :- | :- |
| Whether the ADH summary line on Beranda shows counts or only a link to Dasbor | Cryo, after the first usability sessions | Nothing; the link ships first |
