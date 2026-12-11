# Spec 03: Surat Tugas, from request to kas keluar

## 0. Header

| Field | Value |
| :- | :- |
| Spec | 03, the Surat Tugas flow |
| Tag | gz-st (roadmap step 2, Mon 11 to Fri 22 Jan 2027): the form in both doors, the Detail template, the two decisions and the tracking. gz-cashier (step 3, Mon 25 Jan to Thu 4 Feb): the Cashier views, the two confirmations, PDF and print, and the grouped Cashier email if decision 17.2 says yes |
| Plan sections | 4 (statuses, URL scheme), 5 (Surat Tugas edge cases), 6.1 (Detail, Formulir bertahap and Hasil templates), 6.3 (screens 2, 3, 4, 7, 8, 10, 11 and 12), 8 (interaction and states), 9.4 and 9.7 (errors and notices), 11 (reminder lines, grouped email), 17.2 (decisions) |
| Sources | V4 spec (docs/features/pengajuan-surat-tugas-spec-v4.md) sections 3 to 14; routes/st.php; StEmployeeController; StTaskController; app/Services/St/Workflow.php; GuestIdentityController; PrivateStResponse; config/st.php; the key screens canvas; the design system (ActionBar, ApprovalRoute, Timeline, ReminderLine, ReasonDialog, StatusChip, Flag, Field, InlineAlert, Button) |
| Owner | Cryo until the handover |
| Status | gz-st is ready to build after spec 02. gz-cashier waits for two answers in 17.2: the grouped email and the amount field |
| Checked against the code | 11 Dec 2026, read only: branch ux-plan at 39580c1 (tag ux-p3-speed) |

## 1. Job

Three people move one request.

- The employee (mekanik, staff part, staff adm or business consultant) needs a Surat Tugas before a trip. They want to send it once from a phone, often without an account, and then see who holds it without asking anyone.
- Each approver on the route (the assigned SPV, the SDH, PDH, BM or BOH, and the ADH last) wants to decide with the trip, the money and the earlier decisions in view, and to know that the decision is recorded.
- The Cashier wants every request in the branch in one table, the urgent ones first, and a place to record two real actions done outside the portal: the ST processed in the internal application, and the kas keluar.

Access comes from the route snapshot and the Cashier duty in the employee directory, never from a job title (AGENTS.md, Workflow.php).

## 2. What success looks like

- Turn goal (plan 16.3): in USAB-014 and USAB-015 the approver finds the request, decides it and reaches the next item without help; in USAB-016 the Cashier records both confirmations in order without help.
- Holder goal: at the end of USAB-013 the requester can say who holds the request now.
- Reminders goal: every "Pengingat berikutnya" on screen equals `st_streams.next_at` for that request.
- Rules goal: every V4 section 9.4 scenario and every Surat Tugas row of the UAT sheet passes unchanged.

## 3. Rules kept

| Rule | Source |
| :- | :- |
| The route follows the classification: Mekanik SPV, SDH, ADH; Staff Part PDH, ADH; Staff Adm ADH; Business Consultant BM or BOH, ADH. ADH is always last; the Cashier is never an approver | V4 5.1 |
| A mechanic goes to one assigned SPV, never to both | V4 5.2 |
| The route is a snapshot taken at submission. If the assignment changed after the form loaded, Kirim is refused with "Penugasan berubah. Muat ulang dan tinjau kembali rute persetujuan." | V4 5.3, Workflow.php line 33 (route_token) |
| Only the assignee of the active step, in the same branch and with the matching duty, may decide; a step that is already decided answers 409 "Tahap ini sudah diputuskan." | Workflow.php lines 69 to 71 |
| Approving is confirmed and may carry a note of up to 500 characters; rejecting needs a reason of 30 to 500 characters after trimming; both send `confirmed` | V4 7, StTaskController decision() |
| A decision is final: there is no revoke step | V4 5.3, Workflow.php |
| A rejection ends the request: later steps become not_reached, execution becomes not_applicable, reminders stop, the employee is told with the reason, and the Cashier sees it in monitoring without a notification | V4 7, Workflow.php lines 75 to 80 |
| A rejected request is never revived. Ajukan ulang creates a new request linked by previous_id, owned by the same person and email | V4 7, StEmployeeController lines 62 to 64, Workflow.php line 36 |
| Public identity: Nama, NRP and Gmail; a 6 digit code valid for 10 minutes with 5 tries; at most 3 sends per 10 minutes and 1 minute between Surat Tugas codes; the mailbox must match the employee directory; the verified grant lasts 2 hours; a reference, NRP or email alone never opens a request | V4 3.1 and 3.2, GuestIdentityController lines 54 to 90, StEmployeeController, DEC-062 |
| An account without a verified employee mapping completes the existing enrollment before it can submit or view | V4 3.3, StEmployeeController (StEnrollment) |
| Form: berangkat and kembali dates, kembali on or after berangkat; tujuan up to 255 characters; keperluan up to 5000; customer, SR nomor and beban optional; uang muka in whole rupiah, zero allowed; the rough estimate needs uang muka above Rp0; six optional categories (UPD, BBM, HOTEL, TIKET, TAXI, LAIN-LAIN) where blank is not zero; one request per submission_key | V4 4, StEmployeeController lines 78 to 90, Directory::CATEGORIES |
| A past departure date is warned about, not refused | V4 4.4, StEmployeeController (no date floor) |
| Menunggu persetujuan means the step is active, not that it was read. "Sedang ditinjau" is never shown, because no review-start event is recorded | V4 6 |
| Reminders follow V4 9.1 to 9.5 and are computed on the server; only the current holder is reminded; the Cashier's 3 hour cycle starts at final ADH approval and stops only when administration is complete | V4 9, Workflow.php, config/st.php |
| Two Cashier confirmations in order, ST diproses then kas keluar. Kas keluar first answers 409 "Konfirmasikan pemrosesan ST terlebih dahulu."; a repeated confirmation records nothing new; the portal never issues an ST and never moves money | V4 10.2 and 10.3, Workflow.php lines 98 to 117 |
| PDF and print: Cashier only, from final ADH approval; 409 "Formulir tersedia setelah persetujuan akhir ADH." before it; 503 when the renderer is missing; the PDF follows the paper form, not the portal look | V4 10.4, StTaskController pdf() |
| Every Surat Tugas response is private: Cache-Control private, no-store; Referrer-Policy no-referrer; Inertia history encrypted | PrivateStResponse |
| Previews and email subjects carry no sensitive detail | V4 3.2 and 12 |

Conflict with the files, flagged and not guessed (files win):

- V4 7 asks for a confirmation on Setujui and allows an optional note, and StTaskController requires `confirmed` on every decision. Plan 8.1 and 8.3 said approving needs no dialog. This spec follows V4: Setujui opens a short sheet that states the consequence and holds the optional note. It is not a "Yakin?" dialog in the sense of plan 8.3, because it does real work: the note is shown to the employee in the route (V4 6). Plan 8.1, 8.3 and canvas screen 2 are updated to match.
- V4 13 says "use the existing portal's visual language; do not redesign the application". Its intent is that Surat Tugas gets no look of its own. That intent is kept: Surat Tugas uses the same templates and components as every other service, and the whole portal changes look in the same release. Listed in the plan's table of gaps.
- Plan section 4 listed a Draf status for Surat Tugas and plan 8.4 said Surat Tugas already has a draft state. The code has none: st_requests starts at pending (create_st_workflow migration, line 50). This spec adds no draft; answers stay in the tab until Kirim.

## 4. Scope

In, gz-st:

- The Detail template of plan 6.1, built for Surat Tugas first, at /pekerjaan/{nomor}, with a view for each viewer in section 5.
- The Setujui sheet, the Tolak sheet and the "Keputusan tersimpan" state.
- The form in both doors. Public: /ajukan/surat-tugas, then /identitas, /langkah/1 (Perjalanan), /langkah/2 (Biaya), /cek, and /terkirim/{nomor}. Workspace: /layanan/surat-tugas/baru, one page with two groups, then the same Periksa jawaban, because V4 4.4 asks for a review step in every door.
- The tracking view of a request (route, milestones, history), used by /pekerjaan/{nomor} for a signed-in requester and by /lacak/{nomor}. The /lacak search page itself lands with the public door in gz-public.
- An idempotency key on the decision request (plan 8.1): a small backend addition with its own commit, test and DEC entry.
- Copy changes in server messages to the kamu voice, word for word otherwise (G13).
- The 301 map for the Surat Tugas paths in section 7.

In, gz-cashier:

- The Cashier's views of /pekerjaan?jenis=surat-tugas: the counts, filters, saved views and the table.
- The Cashier detail with the two confirmations, Unduh PDF and Cetak formulir ST.
- The grouped Cashier email, only if decision 17.2 says yes.
- Tries left in the email code response, shared with the other public services (plan 15.1 step 3).

Out:

- The PDF layout. V4 10.4 fixes it to the paper form PERMOHONAN PEMBUATAN ST, and the renderer stays as it is.
- An amount field on kas keluar (decision 17.2: left out until the cash-out SOP asks for it).
- Delegation or reassignment of approvers (V4 5.3: not added).
- Email wording beyond the strings in plan 9.7, which this spec uses as written.

## 5. Screens and states

| Screen | Path | Template | The one primary action |
| :- | :- | :- | :- |
| Identitas | /ajukan/surat-tugas/identitas | Formulir bertahap | "Kirim kode", then "Lanjut" on the code |
| Perjalanan | /ajukan/surat-tugas/langkah/1 | Formulir bertahap | "Lanjut" |
| Biaya | /ajukan/surat-tugas/langkah/2 | Formulir bertahap | "Lanjut" |
| Periksa jawaban | /ajukan/surat-tugas/cek | Formulir bertahap | "Kirim pengajuan" |
| Terkirim | /terkirim/{nomor} | Hasil | "Lacak pengajuan" |
| Detail, giliran kamu | /pekerjaan/{nomor} | Detail | "Setujui", beside "Tolak dengan alasan" |
| Setujui sheet | The same page | Sheet | "Setujui pengajuan" |
| Tolak sheet | The same page | Sheet (ReasonDialog) | "Tolak pengajuan", in bahaya, never kuning |
| Keputusan tersimpan | /pekerjaan/{nomor} after the decision | Detail with a success alert | "Buka pekerjaan berikutnya", or "Kembali ke Perlu tindakan" when nothing else waits |
| Detail, someone else holds it | /pekerjaan/{nomor} | Detail | None; the foot says "Pemegang: {nama} ({peran}), sejak {waktu}" |
| Tracking, requester | /pekerjaan/{nomor} or /lacak/{nomor} | Detail, read only | None while it moves; "Ajukan ulang" when it was rejected |
| Cashier views | /pekerjaan?jenis=surat-tugas&tampilan=siap-diproses | Daftar kerja, table from 1024 px | None; rows open with "Proses" |
| Cashier detail | /pekerjaan/{nomor} | Detail | "Konfirmasi ST diproses", then "Catat kas keluar" |

The workspace form runs at /layanan/surat-tugas/baru with Perjalanan and Biaya as two groups on one page and "Lanjut ke periksa jawaban" in Langkah berikutnya; Identitas is replaced by the account's verified data shown as read-only text.

### Detail by viewer

| Viewer | Langkah berikutnya shows |
| :- | :- |
| Holder of the active approval step | The consequence line ("Setelah disetujui, lanjut ke Rina Kusuma (ADH)", or "Setelah disetujui, pengajuan siap diproses Cashier" on the ADH step), "Setujui" and "Tolak dengan alasan" |
| Approver whose step is decided or not yet active | Who holds it and since when; their own decision and note when they made one |
| Requester | The route with each step's state, the milestones ST diproses, Kas keluar and Administrasi selesai, and "Ajukan ulang" after a rejection |
| Cashier before final ADH approval | Read only, from submission on (V4 10); no notification for steps in between |
| Cashier after final ADH approval | The two confirmations in order, Unduh PDF and Cetak formulir ST |
| A head who reads across departments | Read only |

The server sends the actions each viewer may take. The page shows exactly those and derives nothing.

### The Setujui sheet

A sheet on phones and a dialog from 1024 px, built on ReasonDialog (section 7). Title "Setujui pengajuan ST-2612-0012?". One sentence on what happens next, the same sentence as the consequence line. "Catatan (opsional)" with a counter to 500 and a hint that the employee will read it. "Batal" and "Setujui pengajuan". Focus starts in the note field, so Enter never approves by accident; Esc and Batal return focus to "Setujui".

Decision in this spec: approving opens this sheet. Reason: V4 7 asks for a confirmation and an optional note, the server requires `confirmed`, and a decision cannot be revoked. The sheet costs one extra tap and replaces nothing else.

### The Tolak sheet

As canvas screen 3: the title names the object; the consequence comes first ("Pengajuan berhenti di sini dan tidak diteruskan ke ADH. Rudi Hartono menerima alasan kamu lewat email dan bisa membuat pengajuan baru."); "Alasan penolakan" with the V4 helper, an example, and a live counter; "Batal" and "Tolak pengajuan" in bahaya. The confirm button stays enabled and the rule is checked on send, so a screen reader user always hears why it was refused. The reason is kept if sending fails.

### The Cashier views

A table from 1024 px and stacked rows below it. Count buttons on top work as filters: Menunggu persetujuan, Siap diproses, Menunggu kas keluar, Lewat target, Selesai 7 hari terakhir, Ditolak. One filter row: Departemen, Tahap, Urgensi (Lewat target, Dekat keberangkatan, Tahap tertunda, Target terlewat), Umur (hari ke-1 to hari ke-4 atau lebih), Berangkat (dates), and search by name, NRP or nomor; every filter maps to a query parameter StTaskController already accepts. Columns: Nomor, Pemohon (name and NRP, then classification), Tujuan, Berangkat (date and H-n or the Lewat target flag), Tahap, Belum selesai, Umur, and "Proses". Order: Lewat target first, then the nearest departure (plan 6.3 screen 7); this needs one new sort option on the existing query, since today it sorts by departure or by submission time only. The age column never wraps.

The flag "Lewat target {n} hari" means the departure date has passed while administration is not complete (the `overdue` facet in StTaskController; V4 9.2 and 10.2). A target missed before departure (ADH approval by H-2, ST and kas keluar by H-1 at 16.00 WIB; the `target` facet) shows in the ReminderLine as "Target terlewat" and in the Urgensi filter, not as a second flag. Reason: one flag keeps the list readable, and the line on the detail says which target was missed.

### The Cashier detail

As canvas screen 8. Step 1, "ST diproses di aplikasi internal": "Nomor ST resmi (opsional)" up to 160 characters, "Catatan (opsional)" up to 500, and "Konfirmasi ST diproses", with the line "Konfirmasi hanya setelah ST benar-benar diproses di aplikasi internal. Portal ini tidak menerbitkan ST." above it. Step 2, "Kas keluar": shown but locked until step 1 is recorded, with its reason in text and `aria-disabled`; then "Nomor referensi (opsional)", "Catatan (opsional)" and "Catat kas keluar". No amount field. The estimate panel says "Estimasi dari pemohon, bukan jumlah yang dibayarkan."

The confirmation line above each button is the explicit confirmation the server requires (`confirmed`); there is no extra dialog, because the button names the real action and the line says what it means. Decision in this spec: kas keluar is shown locked rather than hidden. Reason: the Cashier sees both steps and their order from the start.

### States

| State | What the person sees | What is kept | Next step |
| :- | :- | :- | :- |
| Loading | Skeleton after 300 ms (DEC-066 restyled) | Nothing to keep | Wait |
| Sending a decision | The button keeps its size, shows a spinner and "Menyimpan"; after 3 s "Masih menyimpan. Jangan tutup halaman ini." | The note or reason | Wait |
| Decision saved | Alert "Keputusan tersimpan" with the time and the new holder; status, stage, route and history update in one 200 ms change; focus moves to the Langkah berikutnya heading; the ReminderLine says the reminders for this person stopped | Nothing to keep | "Buka pekerjaan berikutnya" |
| Connection lost while sending | "Keputusan belum terkirim karena koneksi terputus. Alasan yang kamu tulis masih ada. Kirim lagi, keputusan kamu tidak akan tercatat dua kali." | The note or reason, and the idempotency key | "Kirim lagi" |
| Already decided (409) | "Tahap ini sudah diputuskan. Diputuskan oleh {nama} pada {jam} WIB." The actions disappear | Nothing | "Buka pekerjaan berikutnya" |
| Route changed at Kirim | "Penugasan berubah. Muat ulang dan tinjau kembali rute persetujuan." plus "Jawaban kamu tetap tersimpan." | Every answer | "Muat ulang rute", then Kirim again |
| Kas keluar out of order (409) | "Konfirmasikan pemrosesan ST terlebih dahulu." and the page refreshes | The typed reference and note | Confirm step 1 |
| PDF before final approval (409) | "Formulir tersedia setelah persetujuan akhir ADH." | Nothing | Back to the detail |
| PDF renderer missing (503) | The server's sentence, word for word ("Perender PDF tidak tersedia. Hubungi pengelola portal.") | Nothing | Hubungi pengelola portal; the confirmations still work |
| Verified grant ended (public) | "Sesi verifikasi berakhir. Verifikasi lagi identitas kamu sebelum mengirim." | Every answer, in memory | "Kirim kode baru" opens the code in a sheet over Periksa jawaban, then Kirim |
| Workspace session ended (419) | The shared handling of plan 8.9 | The note or reason | Masuk, then back to the same page |
| Rejected, seen by the requester | InlineAlert "Pengajuan ditolak" with the approver, the time and the reason | The old request, as evidence | "Ajukan ulang" |
| Nothing for the Cashier to do | "Tidak ada pengajuan yang siap diproses." in the Siap diproses view | Nothing | The other counts stay one tap away |
| Offline | Plan 8.9: "Kamu sedang offline. Perubahan belum bisa dikirim." on every write button | The page as loaded | Wait for the connection |

Decision in this spec: Surat Tugas answers are never written to browser storage; they stay in memory for the visit, and a public re-verification happens in a sheet so the page is never left. Reason: PrivateStResponse encrypts the history of these pages on purpose, and the form holds money and identity.

## 6. Copy

Bahasa Indonesia, kamu voice. Strings marked "server" exist in code and keep their words; the rest are new. Names and numbers are the canvas's data simulasi.

| Key | Text | Where |
| :- | :- | :- |
| form.title | Ajukan Surat Tugas | Public form, h1 |
| form.lead | Untuk karyawan yang terdaftar di cabang. Siapkan nama, NRP dan Gmail yang terdaftar. | Identitas |
| form.step | Langkah {n} dari 3 | Identitas, Perjalanan, Biaya |
| id.fields | Nama lengkap, NRP, Alamat Gmail | Identitas |
| id.send | Kirim kode | Identitas |
| code.title | Masukkan kode dari email | Code |
| code.lead | Kode sudah dikirim ke {email} dan berlaku 10 menit. | Code |
| code.hint | Tempel atau ketik 6 angka dari email. | Code |
| code.wrong | Kode tidak cocok. (server) Sisa {n} kali percobaan. (from gz-cashier) | Code error |
| code.expired | Kode berakhir. Minta kode baru. (server) | Code error |
| code.wait | Tunggu satu menit sebelum meminta kode baru. (server) | Code error |
| code.limit | Terlalu banyak permintaan. Coba lagi dalam 10 menit. (server) | Code error |
| code.mail | Kode belum dapat dikirim. Coba lagi beberapa saat. (server) | Code error |
| code.actions | Kirim ulang kode, Ganti email, Lanjut | Code |
| trip.fields | Tanggal berangkat, Tanggal kembali, Tujuan, Customer (opsional), SR nomor (opsional), Beban (opsional), Keperluan | Perjalanan |
| trip.return | Tanggal kembali harus sama dengan atau setelah tanggal berangkat. (server) | Perjalanan error |
| trip.past | Tanggal berangkat sudah lewat. Pengajuan tetap bisa dikirim dan langsung ditandai Lewat target. | Perjalanan warning |
| trip.near | Keberangkatan sudah dekat ({h}). Penyetuju akan diingatkan lebih sering. | Perjalanan, H-3 and closer |
| cost.advance | Uang muka; hint: Rupiah bulat. Boleh Rp0. | Biaya |
| cost.advance.error | Isi uang muka dengan rupiah bulat. (server) | Biaya error |
| cost.rough | Gunakan nominal uang muka sebagai estimasi kasar total biaya perjalanan dinas. | Biaya checkbox (V4 4.3) |
| cost.rough.hint | Centang jika nominal uang muka juga merupakan perkiraan kasar seluruh biaya perjalanan dinas. Rincian biaya tetap dapat diisi jika tersedia. | Biaya (V4 4.3) |
| cost.rough.error | Estimasi kasar memerlukan uang muka lebih dari Rp0. (server) | Biaya error |
| cost.items | Estimasi biaya perjalanan dinas (opsional): UPD (uang perjalanan dinas atau uang makan), BBM, Hotel, Tiket, Taxi, Lain-lain | Biaya |
| cost.total | Total rincian {Rp}. Total ini hanya dari rincian yang diisi. Or: Belum dirinci | Biaya |
| cost.warn | Total rincian lebih besar dari estimasi kasar. Periksa lagi nominalnya; pengajuan tetap bisa dikirim. | Biaya, non-blocking (V4 4.3) |
| check.title | Periksa jawaban | Periksa jawaban |
| check.lead | Pastikan semuanya benar sebelum dikirim. | Periksa jawaban |
| check.identity | Identitas dari verifikasi email tidak bisa diubah di sini. | Periksa jawaban |
| check.route | Rute persetujuan: Andi Saputra (SPV), lalu Hendra Wijaya (SDH), lalu Rina Kusuma (ADH) | Periksa jawaban |
| check.above | Setelah dikirim, pengajuan masuk ke Andi Saputra (SPV) dan bisa kamu lacak dengan Gmail ini. | Above the button |
| check.send | Kirim pengajuan | Periksa jawaban |
| check.edit | Ubah | Each group |
| sent.title | Pengajuan terkirim | Terkirim |
| sent.keep | Simpan nomor ini. Kamu bisa melacaknya dengan Gmail yang sama. | Terkirim |
| sent.next | 1. Andi Saputra (SPV) menerima pengajuan kamu. 2. Setelah semua menyetujui, Cashier memproses ST dan kas keluar. 3. Kamu menerima email di setiap tahap. | Terkirim |
| sent.track | Lacak pengajuan | Terkirim |
| session.ended | Sesi verifikasi berakhir. Verifikasi lagi identitas kamu sebelum mengirim. | Periksa jawaban (server sentence with kamu) |
| detail.stage | Menunggu persetujuan kamu (SDH, 2 dari 3) | Holder; "Menunggu persetujuan Hendra Wijaya (SDH, 2 dari 3)" for others |
| detail.consequence | Setelah disetujui, lanjut ke Rina Kusuma (ADH) | ActionBar |
| detail.consequence.final | Setelah disetujui, pengajuan siap diproses Cashier | ActionBar, ADH step |
| detail.actions | Setujui, Tolak dengan alasan | ActionBar |
| approve.title | Setujui pengajuan ST-2612-0012? | Setujui sheet |
| approve.text | Pengajuan diteruskan ke Rina Kusuma (ADH). Keputusan ini tidak bisa diubah. | Setujui sheet |
| approve.text.final | Pengajuan selesai disetujui dan diteruskan ke Cashier untuk diproses. Keputusan ini tidak bisa diubah. | Setujui sheet, ADH step |
| approve.note | Catatan (opsional); hint: Rudi bisa membaca catatan ini di riwayat pengajuan. | Setujui sheet |
| approve.confirm | Setujui pengajuan | Setujui sheet |
| reject.title | Tolak pengajuan ST-2612-0012? | Tolak sheet |
| reject.text | Pengajuan berhenti di sini dan tidak diteruskan ke ADH. Rudi Hartono menerima alasan kamu lewat email dan bisa membuat pengajuan baru. | Tolak sheet |
| reject.label | Alasan penolakan | Tolak sheet |
| reject.hint | Jelaskan hal yang perlu diperbaiki agar Rudi bisa mengajukan ulang. Tulis 30 sampai 500 karakter. | Tolak sheet (V4 7 helper) |
| reject.example | Contoh: Tanggal berangkat bentrok dengan stock opname cabang 12 Des. Ajukan ulang untuk berangkat 16 Des. | Tolak sheet |
| reject.short | Alasan masih kurang {k} karakter. | Tolak sheet, on send |
| counter | {n} dari 500 karakter | Both sheets |
| cancel | Batal | Both sheets |
| reject.confirm | Tolak pengajuan | Tolak sheet |
| discard | Buang teks yang sudah kamu tulis? Buttons: Buang teks, Lanjut menulis | Closing a sheet with text in it |
| saved.title | Keputusan tersimpan | Result alert |
| saved.approved | Kamu menyetujui pada Kam 10 Des 2026, 14.05 WIB. Sekarang menunggu Rina Kusuma (ADH). | Result alert |
| saved.rejected | Kamu menolak pada Kam 10 Des 2026, 14.05 WIB. Rudi Hartono akan menerima alasan kamu lewat email. | Result alert |
| saved.stopped | Pengingat untuk kamu: Berhenti setelah keputusan Kam 10 Des, 14.05 WIB | ReminderLine |
| next | Buka pekerjaan berikutnya, or Kembali ke Perlu tindakan | Result |
| decided | Tahap ini sudah diputuskan. (server) Diputuskan oleh {nama} pada {jam} WIB. | 409 alert |
| reminder | Diajukan {waktu} (hari ke-{n}); Berangkat {tanggal} (H-{n}); Target {target}; Pengingat berikutnya {jam} WIB | ReminderLine, values from the server |
| reminder.missed | Target terlewat: {target} | ReminderLine |
| route.states | Disetujui {waktu}; Menunggu persetujuan sejak {waktu}; Belum sampai tahap ini; Ditolak {waktu}; Tidak dilanjutkan | ApprovalRoute |
| milestones | Pengajuan diterima; ST diproses di aplikasi internal; Kas keluar; Administrasi selesai; before final approval: Menunggu persetujuan akhir | Tracking |
| rejected.alert | Pengajuan ditolak oleh {nama} ({peran}) pada {waktu}. Alasan: "{alasan}" Kamu bisa memperbaiki lalu mengajukan ulang; pengajuan baru akan tersambung dengan yang ini. | Tracking |
| resubmit | Ajukan ulang | Tracking |
| cq.title | Surat Tugas | Cashier views, h1 |
| cq.lead | Semua pengajuan Surat Tugas di cabang, dari diajukan sampai administrasi selesai. | Cashier views |
| cq.counts | Menunggu persetujuan, Siap diproses, Menunggu kas keluar, Lewat target, Selesai 7 hari terakhir, Ditolak | Count buttons |
| cq.filters | Departemen, Tahap, Urgensi, Umur, Berangkat, Cari pengajuan (Nama, NRP atau nomor), Simpan tampilan ini | Filter row |
| cq.columns | Nomor, Pemohon, Tujuan, Berangkat, Tahap, Belum selesai, Umur, Langkah | Table |
| cq.order | Urutan: lewat target dulu, lalu yang paling dekat berangkat. Pengingat berhenti setelah dua konfirmasi selesai. | Under the table |
| cq.row | Proses | Row action |
| cq.empty | Tidak ada pengajuan yang siap diproses. | Siap diproses view |
| cd.panel | Langkah berikutnya; Catat dua hal sebelum keberangkatan, berurutan. | Cashier detail |
| cd.step1 | 1. ST diproses di aplikasi internal; Nomor ST resmi (opsional); Catatan (opsional); Konfirmasi ST diproses | Cashier detail |
| cd.step1.line | Konfirmasi hanya setelah ST benar-benar diproses di aplikasi internal. Portal ini tidak menerbitkan ST. | Above the button |
| cd.step2 | 2. Kas keluar; Nomor referensi (opsional); Catatan (opsional); Catat kas keluar | Cashier detail |
| cd.step2.locked | Bisa dicatat setelah ST diproses. | Locked reason |
| cd.step2.line | Catat hanya setelah kas benar-benar keluar. Portal ini tidak memindahkan uang. | Above the button |
| cd.states | Belum; Terkunci; Tercatat {waktu} oleh {nama} | Step state |
| cd.estimate | Estimasi dari pemohon, bukan jumlah yang dibayarkan. | Estimate panel |
| cd.done | Administrasi selesai. Pengingat berhenti {waktu}. | After step 2 |
| cd.order | Konfirmasikan pemrosesan ST terlebih dahulu. (server) | 409 alert |
| pdf | Unduh PDF, Cetak formulir ST | Cashier detail |
| pdf.early | Formulir tersedia setelah persetujuan akhir ADH. (server) | 409 |

## 7. Data and server contract

Paths. New GET paths replace the old ones, which answer 301 for one release: /public/services/surat-tugas to /ajukan/surat-tugas; /public/st/new to /ajukan/surat-tugas/langkah/1; /public/st/history to /lacak; /public/st/history/{id} and /st/mine/{id} and /st/tasks/{id} to /pekerjaan/{nomor} or /lacak/{nomor}; /st/tasks to /pekerjaan?jenis=surat-tugas; /st/new to /layanan/surat-tugas/baru. The POST endpoints keep their paths as aliases for the same release. Reason: a 301 turns a POST into a GET, and an open form must not lose its submission. PrivateStResponse and the existing throttles (120 per minute public, 12 submissions per minute) move with every route.

`GET /pekerjaan/{nomor}` for a Surat Tugas returns:

- `item`: nomor, title, status, stage sentence parts, myTurn, holder and since, flags (overdue with its day count), and the request fields of V4 6 and 7 (identity snapshot, trip, purpose, uang muka, the rough estimate flag, the six categories with blank kept apart from zero, the itemized subtotal).
- `route`: the ApprovalRoute steps from the snapshot, each with role, person, state, activated and decided times, the note or reason, and `mine`.
- `milestones`: ST diproses, kas keluar and completion, each with time, actor, reference and note.
- `timeline`: events newest first, actor first, past tense.
- `reminder`: the ReminderLine values computed by the existing reminder policy (StTaskController display(): age day, tier, interval, window and the next `st_streams.next_at`), or `stoppedAt` for a viewer whose reminders ended.
- `actions`: the list the policy allows this viewer now, for example `approve`, `reject`, `confirmProcessed`, `confirmCashOut`, `pdf`, `resubmit`. The page renders exactly this list.
- `next`: the href of the viewer's next item in Perlu tindakan, or none.

State mapping. The code and the design system both use the word "waiting" for different things: in the code it is a future step, in the design system's ApprovalStep it is the active step. Decision in this spec: at gz-st the design system's ApprovalStep states become `approved`, `active`, `upcoming`, `rejected` and `not-reached`, and status.ts is the only place that maps them. Reason: one word with two meanings in one flow is how a step gets drawn wrong.

| Code step status | ApprovalStep state | Text |
| :- | :- | :- |
| pending | active | Menunggu persetujuan sejak {waktu} |
| waiting | upcoming | Belum sampai tahap ini |
| approved | approved | Disetujui {waktu}, with the note when there is one |
| rejected | rejected | Ditolak {waktu}, with the reason |
| not_reached | not-reached | Tidak dilanjutkan |

Writes keep today's validation and add one field:

- `POST` decision: decision approved or rejected, step, note (required with min 30 when rejected, otherwise nullable, max 500), confirmed accepted, and a new `idempotency_key` (uuid, from the existing UUID utility with its getRandomValues fallback, DEC-048), created when the sheet opens and kept until the server answers. A repeat of the same key returns the first result instead of a 409.
- `POST` checkpoint: kind processed or completed, confirmed accepted, external_reference up to 160, note up to 500. It is already idempotent per kind.
- `POST` submission: unchanged (submission_key, route_token, previous_id and the form fields).

ReasonDialog gains `fieldLabel`, `hint` and `optional`, so the Setujui sheet uses it with minLength 0 and `confirmVariant` primary. The change lands in the design system first and is recorded in its changelog (plan 7.11).

The Cashier's counts come from the query StTaskController index() already runs (total, pending, approved, rejected, ready, awaiting_cashout, completed, near, overdue, delayed, target); "Selesai 7 hari terakhir" adds a completion date filter on the completion event, tested.

Grouped Cashier email (only if 17.2 says yes): when several requests are due for one Cashier in the same slot, one email lists them, overdue first, as plan 9.7 item 3 words it. Every request keeps its own delivery record and its own Kotak masuk item.

## 8. Interaction

- The handover of plan 8.1: the screen changes only after the server confirms, a second tap while sending does nothing, and success is one 200 ms change, then focus on the Langkah berikutnya heading with the same sentence in a polite live region.
- Sheets: focus moves into the sheet, Tab stays inside it, Esc and Batal close it and return focus to the button that opened it. If the note or reason has text, closing asks once through the shared dirty guard of DEC-056, so typed work is never lost by accident. On phones the sheet sits at the foot of the viewport and fades in over 150 ms, never with a transform animation (DEC-048); with reduced motion it appears at once.
- The counter is `aria-describedby` on the field and speaks only when sending is refused, not on every keystroke.
- The bottom ActionBar never covers the focused field (`scroll-padding-bottom`, plan 8.8).
- The detail polls every 15 s while visible. If the item changes under the viewer, an alert offers "Muat ulang" and nothing typed is replaced (plan 8.5).
- Cashier table: the count buttons are toggle buttons with `aria-pressed`; one tab stop per row link plus "Proses"; the filter row works by keyboard and is reflected in the URL so a view can be shared and saved.
- The code field accepts paste, uses `autocomplete="one-time-code"` and `inputmode="numeric"`, and has no puzzle (WCAG 3.3.8).

## 9. Accessibility

| Criterion | Risk here | Test |
| :- | :- | :- |
| 1.4.1 Use of color | Route states, the Lewat target flag and the Tolak button | Each carries a word and an icon; screenshots in grayscale |
| 2.4.3 Focus order and 2.4.11 Focus not obscured | Sheets, the sticky ActionBar | Playwright keyboard runs at 390 px with the sheet open and closed |
| 3.3.1 and 3.3.3 Errors | The reason length, the date order, the rough estimate | Error summary on send, message under the field, focus to the summary |
| 3.3.7 Redundant entry | Identity typed twice | Verified identity shown read only in Periksa jawaban and in the workspace form |
| 3.3.8 Accessible authentication | The email code | Paste works, no cognitive test, limits stated |
| 4.1.3 Status messages | "Keputusan tersimpan", "Menyimpan", new counts | Live regions checked with NVDA and TalkBack in USAB sessions |
| 1.3.1 Info and relationships | The Cashier table | Real `th` with scope, a caption naming the view |

## 10. Performance

Budgets of plan 14.1. The detail loads no chart library. The form loads no date library beyond the native date input. The Cashier table renders the current page only (StTaskController already paginates). PDF and print open the server's file in a new tab and load nothing into the page.

## 11. Tests

| Layer | Test | Tool |
| :- | :- | :- |
| Rules | Every scenario row of V4 9.4, unchanged, on the redesigned endpoints | PHPUnit 12 |
| Rules | Decision validation: reason under 30 after trimming refused, 500 accepted, 501 refused; note optional on approve; `confirmed` required | PHPUnit 12 |
| Rules | The same idempotency key twice records one decision and returns the first result; a different key on a decided step returns 409 | PHPUnit 12 |
| Rules | Kas keluar before ST diproses returns 409; a repeated checkpoint records nothing new; completion stops the Cashier stream and processing alone does not | PHPUnit 12 |
| Rules | The `actions` list matches the policy for the holder, another approver, the requester, the Cashier before and after final approval, and a head | PHPUnit 12 |
| Rules | Each old GET path answers 301 to the right new path; each old POST still works | PHPUnit 12 |
| Flow | Public: identity with a wrong code then the right one, Perjalanan, Biaya with the rough estimate, Periksa jawaban, Kirim, Terkirim, Lacak | Playwright |
| Flow | SPV approves with a note, SDH rejects with a reason, the requester sees the reason and starts Ajukan ulang | Playwright |
| Flow | ADH approves; the Cashier confirms ST diproses, then kas keluar; the request shows Administrasi selesai | Playwright |
| Flow | Route changed at Kirim keeps every answer; the verified grant ends at Periksa jawaban and the sheet re-verifies without losing answers | Playwright |
| Accessibility | Every screen above in both themes and all three text sizes, sheets open | @axe-core/playwright |
| Look | Canvas screens 2, 3, 4, 7, 8, 10, 11 and 12, and the Setujui sheet, at their canvas widths | Playwright screenshots |
| Copy | The copy lint of plan 9.8 over the Surat Tugas strings | CI |

## 12. Rollback

gz-st rolls back to gz-home and gz-cashier to gz-st. The idempotency key column arrives in its own migration with a working down(); the old POST endpoints keep working, so rolling back loses no request. The 301 map is a route file that reverts with the tag.

## 13. Done when

The definition of done in plan 14.4, plus: every V4 9.4 scenario passes; the Surat Tugas flow and the Cashier flow pass end to end on fictional ST master data in QA; the emails of plan 9.7 are checked in the test mailer; the ApprovalStep rename and the ReasonDialog props are in the design system and its changelog; the DEC entry for the idempotency key is in decisions.md.

## 14. Open questions

| Question | Who answers | Blocks |
| :- | :- | :- |
| Group the Cashier's reminder emails | Cryo (17.2) | The grouped email only |
| An amount field on kas keluar | Cryo with finance (17.2) | Nothing; it stays out |
| Should Ajukan ulang fill the new form with the rejected request's answers? Today the form only carries previous_id, so filling it needs the server to send the old answers | Cryo, after USAB-013 | Nothing; the form ships empty and linked |
| The real ST master data: SPV assignments, the SDH, PDH, BM or BOH, ADH and Cashier accounts and emails | The branch (Q-019) | The pre-pilot, not the build |
