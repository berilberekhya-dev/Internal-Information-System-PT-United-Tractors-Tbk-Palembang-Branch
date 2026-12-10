# Feature Specification — Pengajuan Surat Tugas (ST)

**Target:** Existing United Tractors branch web portal  
**Document:** Implementation requirements for Codex — revision 4 (supersedes all previous drafts)  
**Interface language:** Bahasa Indonesia  
**Business timezone:** Asia/Jakarta (WIB)  
**Scope:** Public employee service, sequential approval, notifications, hybrid request-age/departure-based reminders with age-dependent sending windows, printable approved request PDFs, and pre-departure Cashier processing and cash-out confirmation.

## 1. Objective and implementation mandate

Implement a complete, production-oriented **Pengajuan Surat Tugas** (Assignment Letter Request) service in the existing application, replacing the paper-based request process with a verified, trackable digital workflow.

Employees must be able to submit and track requests without a web portal account. Assigned approvers must review requests through the authenticated portal. Cashier must monitor the complete workflow, process finally approved requests in the separate internal company application, complete cash-out before departure, and have access to a printable PDF of the approved request. Printing is not a completion prerequisite.

This is an implementation specification, not a request for a standalone prototype, a new application, or a redesign of the existing portal. Implement directly in the existing codebase, subject to the project's permissions and deployment constraints.

### 1.1 Inspect the existing project first

Before writing code, inspect the repository and relevant instructions (including AGENTS.md where present), then identify:

- The current stack, architecture, route structure, database schema, migrations, coding conventions and test commands.
- The existing public landing page, carousel cards, image assets, and the public service flows, especially the current Name/NRP/Gmail verification process and session or token lifecycle.
- Authenticated portal navigation, role and permission management, employee master data, departmental hierarchy, and current account provisioning mechanism.
- Existing **Tugas Saya** or equivalent personal task navigation, shared service navigation, notifications, real-time infrastructure, email sending integration, and background scheduling capabilities.
- Existing design tokens, typography, spacing, reusable form components, tables, dialogs, and accessibility patterns.

Reuse these mechanisms rather than introducing a parallel authentication system, notification center, design system or application architecture. Do not assume particular frameworks, tables, infrastructure providers, API routes, Gmail credentials, or employee identities before inspecting the repository. Preserve unrelated functionality and existing navigation behavior.

## 2. Entry points and navigation

### 2.1 Public landing page and carousel

Add **Pengajuan Surat Tugas** as a new card in the existing public landing-page carousel, using the same layout, interactions, sizing, overlay treatment, and responsive behavior as the existing cards.

Suggested copy (adapt to the established copy style):

- Title: Pengajuan Surat Tugas
- Description: Ajukan surat tugas perjalanan dinas dan pantau proses persetujuannya secara online.
- CTA: Ajukan Surat Tugas (or the existing carousel CTA convention).

The destination is a public service entry point, not a portal login page. Offer the two actions **Ajukan Surat Tugas** and **Lacak Pengajuan** in a manner consistent with existing public services. Neither requires a portal account, but both require the identity verification described in Section 3.

### 2.2 Carousel visual asset

Generate an original image for the new service card. **The existing carousel images are the primary visual reference**, not an arbitrary new art direction.

Inspect several existing images and their actual rendering before generating the asset. Match their visual style, color palette, saturation, lighting, composition, subject scale, visual density, crop, aspect ratio, and overlay readability. The new image should look as though it belongs to the same existing asset collection.

The subject should communicate assignment-letter requests, field assignments or business travel. Depending on the existing imagery, appropriate elements may include a field-service employee, work documents, a clipboard, a device, or an industrial setting. Do not force photographic realism if existing images use a different medium. Avoid unnecessary embedded text, invented corporate marks, or a visual style that conflicts with the current cards. Preserve negative space where the existing overlay requires it.

Use an actual image-generation capability if available. Optimize and save the resulting asset using the repository's image formats and naming conventions, then integrate it into the carousel. Verify desktop and mobile crops. If image generation is unavailable, explicitly report that blocker; a temporary, clearly identified existing-style placeholder is acceptable for development only. Do not claim a generated asset exists when it does not.

### 2.3 Authenticated portal: Tugas Saya and Layanan Untuk Saya

Do **not** create or label a separate navigation section called “Cashier Module.” Integrate the feature as personal tasks and services within the existing portal.

| Audience | Navigation | Feature behavior |
| --- | --- | --- |
| Public employee, no portal login | Landing-page carousel | Verified submission and tracking of own requests |
| Authenticated non-Cashier portal user | Layanan Untuk Saya | Pengajuan Surat Tugas as an employee service, including submission and own request history |
| Authorized SPV, SDH, PDH, BM/BOH, ADH | Tugas Saya (reuse existing equivalent where applicable) | Assigned approval queue and authorized decision history |
| Cashier | Tugas Saya | Pengajuan Surat Tugas: branch-wide monitoring, ready-to-process queue and completion actions |

For all authenticated non-Cashier users, add **Layanan Untuk Saya** if it does not already exist. Place the service there even when the user is not an approver. Approvers must be able to distinguish their personal requests from tasks assigned to them. Do not expose the Cashier monitoring view to ordinary portal users.

Cashier's requested navigation placement is **Tugas Saya**. Do not automatically add a separate Cashier-specific service menu. If Cashier also needs to submit a personal request, the existing public verified service remains available unless an established portal pattern provides otherwise.

If navigation labels or layout already have a shared implementation, extend it consistently. Respect multi-role permissions; menu visibility alone must never determine access rights.

## 3. Public identity verification and privacy

### 3.1 Public submission: verify before showing the full form

Follow the established verification UX and backend flow of the other public carousel services. The expected sequence is:

1. Open Pengajuan Surat Tugas from the public landing page.
2. Choose the submission action.
3. Enter **Nama**, **NRP**, and **Gmail** (all required at this identity stage).
4. Verify that the submitted identity belongs to the employee. Reuse the existing email verification mechanism (e.g. email OTP or verification link, only if that is what the project currently uses).
5. Once verification succeeds, grant a scoped, time-limited verified session and display the complete ST request form.
6. Carry the verified employee identity into the form and protect it from client-side tampering.
7. Validate that the verification is still valid at submission time, resolve the employee's actual approval route, and create the request.

No portal account creation, portal password, or full portal login should be required for the public path. Do not treat entry of a name, NRP and Gmail address as successful verification by itself.

Email ownership and employee identity are distinct. A successful Gmail OTP proves mailbox access, not the claimed NRP. Bind the verified mailbox to the employee through the existing trusted identity verification or employee mapping. Match employee identity using the project's authoritative records and normalization rules. If there is no reliable NRP-to-email binding, follow the existing approved enrollment/identity validation process or block submission with a safe resolution path. Do not allow arbitrary email ownership to establish a claim on someone else's NRP.

If the existing public services support only Gmail addresses, preserve that rule and normalization convention; do not independently introduce additional aliases or domain rules. If the existing mechanism is different from the requested identity requirements, explicitly identify the gap and extend it safely without weakening other services.

### 3.2 Public tracking: verify the same Gmail again

A public employee returning to check progress must be able to do so without signing into the portal.

1. Open **Lacak Pengajuan**.
2. Enter the same Gmail address used for the original request.
3. Complete the existing verification flow again, including additional fields only when necessary for the established secure identity mechanism.
4. After successful verification, show **Riwayat Pengajuan Saya**, containing only requests associated with that verified employee identity and the verified submission email.
5. Select a request to view its details, timeline, rejection reason where relevant, and processing status.

A valid existing service-scoped verified session may be reused within the current session lifetime if this is consistent with the existing public flow. A return visit without a valid session requires verification again. A request reference number, NRP, or email string alone must never grant access. Email links should lead to the verification flow if an authorized session is not active.

Apply secure expiry, attempt limits, resend cooldowns, rate limiting, generic error responses to prevent identity enumeration, and the existing secure session/cookie conventions. Scope access to the verified employee and the permitted service. Avoid logging OTPs, tokens, or other secrets. Do not expose sensitive request details in public URLs, page source, unauthenticated API responses, or notification previews.

### 3.3 Authenticated portal users

For **Layanan Untuk Saya**, reuse the authenticated portal identity and verified employee mapping. Prefill trusted identity data. If the account does not have a verified employee/Gmail association, complete the established verification requirement before creating or viewing employee requests. Never create a second identity merely because the request was initiated from the portal instead of the carousel.

Public and portal submissions must share the same database records, workflow engine, and employee ownership rules. Avoid a separate copy of request history for each entry point.

## 4. Employee submission form

Use the supplied paper form, **PERMOHONAN PEMBUATAN ST**, as the business-field reference. The following updated requirements take precedence over earlier drafts and the paper layout.

### 4.1 General fields

| Label | Input | Requirement |
| --- | --- | --- |
| Nama | Verified employee name | Required; prefilled from verified identity |
| NRP | Verified employee identifier | Required; prefilled from verified identity |
| Tanggal Berangkat | Date picker | Required |
| Tanggal Kembali | Date picker | Required |
| Tujuan | Text | Required |
| Customer | Text or existing customer master data | Optional |
| SR. Nomor | Text | Optional |
| Beban | Text or existing cost allocation master data | Optional |
| Keperluan | Multiline text | Required |
| Uang Muka | IDR currency input | Required; zero is valid |

The verified Gmail is required identity metadata, not an arbitrary editable form field. Retrieve department, job classification, branch, and assigned hierarchy from trusted organizational data. Do not add unnecessary required employee-facing business fields.

### 4.2 Estimated expenses: every field is optional

Always show the **Estimasi Biaya Perjalanan Dinas** section with these six categories:

| Category | Meaning |
| --- | --- |
| UPD | Uang Perjalanan Dinas / Uang Makan |
| BBM | Bahan Bakar Minyak |
| HOTEL | Accommodation |
| TIKET | Transportation tickets |
| TAXI | Taxi / related transportation |
| LAIN-LAIN | Miscellaneous expenses |

**All six fields may be left blank. A submission with no itemized expenses must be accepted.** No minimum number of filled categories and no positive expense requirement apply.

Calculate **Total Estimasi Biaya (Rincian)** as the sum of entered itemized values. Preserve the distinction between an empty estimate and an explicitly entered zero when supported by the data model. If no category is entered, display a clear label such as **Belum dirinci** rather than implying that the trip has no cost. If some categories are filled, indicate that the total represents the entered details, not necessarily the complete trip cost.

### 4.3 Advance payment as optional rough expense estimate

The advance payment and total cost estimate are separate business concepts by default. Add an unchecked-by-default checkbox near Uang Muka:

**Gunakan nominal uang muka sebagai estimasi kasar total biaya perjalanan dinas.**

Suggested helper text: “Centang jika nominal uang muka juga merupakan perkiraan kasar seluruh biaya perjalanan dinas. Rincian biaya tetap dapat diisi jika tersedia.”

Rules:

- When unchecked, Uang Muka is only the requested advance; do not infer a trip cost from it.
- When checked, the requested advance also becomes the declared rough total cost estimate.
- Keep the itemized fields visible, editable and optional in both modes.
- Display the rough estimate and any itemized subtotal separately. The rough estimate is the declared overall estimate when opted in; the itemized subtotal is supplementary and may be partial.
- Never add Uang Muka, rough estimate and itemized total together. They may represent overlapping amounts.
- If the itemized subtotal exceeds the declared rough estimate, display a non-blocking consistency warning asking the employee to review the amounts. Do not silently change values or introduce an unapproved financial rule.
- When the checkbox is enabled, require a positive Uang Muka to represent a meaningful rough total. Zero Uang Muka remains valid with the checkbox off. Make this explicit in the UI; this is a proposed validation default, not a confirmed company policy.
- Changing Uang Muka before submission updates the derived rough estimate. Unchecking the option removes its rough-estimate meaning without deleting itemized values.
- Persist the explicit opt-in flag and the submitted financial values. Compute the displayed totals consistently on the server.

Illustrative display cases:

| Uang Muka | Opt-in | Itemized subtotal | Displayed cost interpretation |
| --- | --- | --- | --- |
| Rp500.000 | No | Not provided | No expense estimate provided; advance Rp500.000 |
| Rp500.000 | No | Rp700.000 | Itemized subtotal Rp700.000; advance Rp500.000 |
| Rp500.000 | Yes | Not provided | Rough total Rp500.000; advance Rp500.000 |
| Rp500.000 | Yes | Rp300.000 | Rough total Rp500.000; itemized subtotal Rp300.000; advance Rp500.000 |
| Rp0 | No | Not provided | No advance requested; expense estimate not provided |

Cashier and approvers must be able to distinguish the requested advance, the optional rough estimate, and any itemized expenses. Do not label these estimates as actual disbursements or final settled costs.

### 4.4 Validation, review and submission

- Validate required fields on both client and server. Trim inputs; reject invalid amounts, negative monetary values, and invalid dates. Tanggal Kembali must be on or after Tanggal Berangkat.
- Store monetary values using the project's exact numeric/decimal or integer-rupiah representation, never floating-point arithmetic for money or formatted strings as the source of truth.
- H-7 is a typical submission pattern, not a mandatory minimum lead time. Support legitimate short-notice requests, surface urgency, and do not invent a rule rejecting requests based solely on lead time. For past departure dates, show a warning and follow existing company validation policy; do not silently invent a prohibition or approval exception.
- Resolve the assigned route on the server; if the hierarchy is incomplete, block submission with a recoverable message and alert authorized configuration owners without silently skipping stages.
- Present a clear review/confirmation step including trip dates, employee identity, purpose, advance, optional estimated expenses, estimate mode, and expected approval route.
- Preserve form values if a recoverable error occurs. Prevent duplicate submission using server-side idempotency and appropriate UI feedback.
- On success, generate a unique request reference using existing conventions or a collision-safe alternative, record the immutable submission snapshot, activate the first approval step, and persist notification events for the employee, first approver, and Cashier.
- An internal request reference (e.g. ST-202611-00001) is not the official ST number created in the external application.
- Do not allow submitted financial details or approval routes to be silently edited. If correction/resubmission is needed, use a new request linked to the previous one or an existing formally authorized revision process that invalidates affected approvals. No implicit cancellation or withdrawal capability should be introduced without a defined company policy.

## 5. Sequential approval workflow and supervisor accounts

### 5.1 Required routing

| Employee classification | Ordered approval stages |
| --- | --- |
| Mekanik | Assigned SPV → SDH → ADH |
| Staff Part | PDH → ADH |
| Staff Adm | ADH |
| Business Consultant | Branch Manager / Branch Operation Head (BM/BOH) → ADH |

ADH is always the final approver. Cashier is an administrative processor after ADH approval, not an additional approver. Resolve the actual individual assigned to each stage using the trusted employee hierarchy. Use existing role codes and terminology; do not create duplicate roles if the project already has equivalent roles.

### 5.2 Two Service Department supervisors

There are two supervisors in the Service Department. Provide web portal accounts for both supervisors using the existing account provisioning and RBAC mechanism.

- Represent each supervisor as a distinct user account with a distinct identity, appropriate Service Department assignment and SPV approval permissions.
- Use actual names, NRP values, verified email addresses, and reporting assignments from trusted employee master data or administrator-provided configuration. These details are not supplied in this specification; do not invent real identities, credentials, or employee-to-supervisor mappings.
- If existing project data identifies the two supervisors, provision or prepare the accounts using the approved invitation/password activation process, idempotently and without duplicate users. Never reset existing credentials unexpectedly.
- If the required data is absent, implement the provisioning mechanism and document precisely which two identity records and mechanic assignments are needed. Do not create fictitious active production accounts or hardcode passwords. Test fixtures may use clearly labeled synthetic identities only.
- Each mechanic request goes to **one assigned supervisor**, based on the mechanic's trusted reporting assignment; it must not require approval from both supervisors or be broadcast as a shared approval race. This single-assignee routing is the proposed default because the supplied route contains one SPV stage.
- Each supervisor sees only requests assigned to that supervisor, subject to explicit existing delegation permissions. If a mechanic has no valid supervisor mapping, report the configuration problem and do not auto-route to either supervisor.
- The assigned supervisor approves first, followed by SDH, then ADH. The other supervisor cannot approve that request unless a formally authorized, audited reassignment/delegation mechanism exists.

### 5.3 Approval integrity

Store a snapshot of the ordered approval route and assigned approver identities at submission. A subsequent master-data change must not silently reroute an in-flight request.

Only one step is active at any moment. The assigned approver may act only when that step is active. Future approvers cannot approve early, completed decisions are immutable, and Cashier cannot approve on behalf of a department head. Multi-role users remain subject to request-level authorization and existing self-approval policies. Missing or inactive approvers must produce an actionable configuration issue, never an automatic bypass. If the existing system supports delegation, require authorization, retain the original route and audit the reassignment; otherwise do not add unrestricted reassignment.

Use a single authoritative server-side workflow service, atomic transactions, state/version checks, and idempotency to prevent repeated approval, race conditions, double transitions, and notification duplication.

## 6. Employee tracking and notifications

Provide **Riwayat Pengajuan Saya** with search by request reference, date and status filters, and a detailed view. Show only the verified employee's own authorized records.

The progress indicator should resemble package tracking: chronological, immediately understandable and updated without a manual refresh when real-time infrastructure is available.

Example for a mechanic:

```text
Pengajuan diterima       ✓  25 Nov, 08.30 WIB
SPV — [Assigned name]    ✓  Disetujui, 25 Nov, 10.10 WIB
SDH                      ●  Menunggu persetujuan
ADH                      ○  Belum mencapai tahap ini
Cashier                  ○  Menunggu persetujuan akhir
```

Dynamically render the actual route. Do not show SPV for Staff Adm, for example. For each stage, show role, authorized approver name, activation time, decision time, status, waiting duration, optional notes and applicable rejection reason. Include separate external ST processing, pre-departure cash-out and final administrative completion milestones after final approval. The return date remains a trip information field only, not an execution prerequisite. Do not imply that administrative completion proves the trip has occurred. Distinguish pending, completed, rejected and upcoming stages by text and accessible indicators, not color alone.

**Menunggu persetujuan** means the step is active, not proof that an approver has opened or read it. Only show **Sedang ditinjau** if the project records a meaningful review-start event; do not fabricate that state from notification delivery or email open tracking.

Employee lifecycle notifications must cover submission, approval stage transitions, rejection with reason, final ADH approval, external ST processing completion, pre-departure cash-out completion, and final Cashier completion. Notify employees via the verified Gmail using the approved email integration so that a public user who closes the browser can still learn about meaningful status changes. Also persist these events in their verified request history/notification view. Combine approval and next-stage activation into a single understandable message when appropriate; avoid redundant emails for the same transition.

Email links must require the matching verified session or trigger verification again. Do not attach sensitive documents or include unnecessary employee or financial data in messages. The application record remains the authoritative source of status.

## 7. Approver experience: Tugas Saya

Provide a personal approval inbox under **Tugas Saya** for each authorized SPV, SDH, PDH, BM/BOH and ADH. Reuse the existing task shell and dashboard components.

Show actionable requests assigned to the authenticated user, plus authorized decision history. Provide counts for pending, approved, rejected, overdue and near-departure requests. Include search, filtering, pagination and sorting. Default sorting should prioritize imminent departure and then time waiting, without hiding older requests. Show request reference, employee name and NRP, department, destination, purpose, trip dates, advance, rough estimate (if opted in), itemized estimate, activation time, departure countdown and preceding approval history.

Provide a detailed review view and two actions:

- **Setujui Pengajuan:** confirm the action, allow optional notes, persist the decision and approver identity, activate the next assigned step or mark final ADH approval, and notify the appropriate parties.
- **Tolak Pengajuan:** require a specific, actionable reason of **30–500 characters**, after trimming whitespace. Confirm the decision, record the reason and decision time, terminate the workflow, stop pending reminders and notify the employee. Cashier sees the rejection in monitoring without receiving a notification. Character length is only a baseline validation, not proof of meaningful content; guide the reviewer with an example and require genuine business justification.

Suggested rejection helper: “Jelaskan alasan penolakan secara jelas agar karyawan dapat mengetahui hal yang perlu diperbaiki.”

If the employee needs to correct a rejected request, they may create a new submission under the same verified identity. A previous rejected request must remain auditable. Do not automatically revive rejected approvals.

## 8. Persistent real-time notifications

Reuse the portal's existing notification infrastructure. If none exists, add a persistent event-backed notification center consistent with the existing UI. Support unread counts, read/unread states, mark as read, mark all as read, chronological history, event timestamps, secure deep links, real-time updates and recovery of missed events after reconnecting.

Use existing WebSockets, server-sent events or database subscriptions as appropriate. Efficient polling is an acceptable fallback only when the hosting architecture cannot support a push mechanism; disclose that limitation instead of claiming real-time push is implemented. Authorize subscriptions and every event payload at the recipient/request level, including verified public sessions.

### 8.1 Notification distribution

Separate workflow/audit events and real-time dashboard state synchronization from recipient notifications. Cashier can monitor all branch requests and inspect their detailed histories, but must NOT receive a bell notification, email, unread-count increment, toast or push alert for every event.

| Event | Employee | Active or next approver | Cashier |
| --- | --- | --- | --- |
| Request submitted / first step activated | Gmail + verified history | In-app + Gmail task notice within sending window | In-app once per request |
| Intermediate approval / next step activated | Gmail + verified history | Next approver: in-app + Gmail task notice | None; live monitoring only |
| Rejection | Gmail + verified history | Acting approver: decision history | None; live monitoring only |
| Pending approval reminder | None | In-app + Gmail, per Section 9 | None; reminder log only |
| Missed target / past departure | Timeline status | Urgency indicator and existing applicable reminder cadence | None; monitoring only unless already in Cashier's own actionable reminder cycle |
| Final ADH approval | Gmail + verified history | ADH: decision history | Actionable in-app + Gmail notice within sending window (task visible immediately) |
| Cashier task still incomplete | None | None | In-app + Gmail every 3 hours within sending window, per Section 9.5 |
| External ST processing confirmed | Gmail + verified history | None | No new notification; task and history update |
| Cash-out confirmed / administrative completion | Gmail + verified history | None | No new notification; task and history update; stop reminders when complete |
| PDF generated, downloaded or printed | None | None | No notification; record relevant audit events |

The only Cashier notification triggers are (1) a new submission, exactly once per request per authorized recipient, and (2) final ADH approval followed by the recurring actionable reminder stream until all required Cashier work is done. Do not mirror approval reminders or intermediate decisions into Cashier's notification center. Cashier retains read access to those events in request details and monitoring logs. Configuration issues may be surfaced through an authorized administrator's existing operational channels, not through extra ST Cashier alerts.

Gmail delivery uses the existing approved sending integration; never request personal Gmail passwords. Do not equate provider acceptance with reading a message. Persist notification records separately from delivery attempts. The channel defaults (in-app only for Cashier submission; in-app + Gmail for actionable approver and Cashier notices/reminders) are proposed configurable defaults. Do not notify future approvers prematurely.

## 9. Hybrid approval reminders, age-dependent sending windows and Cashier reminders

### 9.1 Two urgency dimensions, one reminder stream

Employees typically submit requests H-7 (seven calendar days before departure). Keep the original immutable `submitted_at` as the clock for overall request age. **Never reset it when a request moves between approvers, is reassigned or reaches Cashier.** Step activation age remains a monitoring metric only. Combine overall request age with proximity to the planned departure date; both policies are enabled by default. H-7 is not an admission requirement.

Calculate elapsed age using UTC timestamps: Day 1 = [0, 24h), Day 2 = [24h, 48h), Day 3 = [48h, 72h), Day 4 onward = 72h or more. Calculate `days_until_departure` as the difference between the departure calendar date and the current calendar date in Asia/Jakarta (WIB). Do not assume a departure time for a date-only field. Use the same local timezone for sending windows and all displayed dates.

### 9.2 Required hybrid reminder cadence

| Overall request age | Nominal cadence |
| --- | --- |
| Day 1 (0–24h) | Once daily; initial task notice counts toward this cadence |
| Day 2 (24–48h) | Twice daily |
| Day 3 and subsequent days (48h+) | Every 3 hours |

| Days until departure (WIB calendar days) | Minimum nominal cadence |
| --- | --- |
| H-7 or earlier, through H-6 (6+ days) | Once daily |
| H-5 through H-4 (4–5 days) | Twice daily |
| H-3 through H-2 (2–3 days) | Every 3 hours |
| H-1 and H-0 (0–1 day) | Every 3 hours |
| Past departure (negative days) | Every 3 hours; flag overdue |

Choose the more frequent cadence of the two policies (once daily < twice daily < every three hours). Use a single authoritative scheduling service and one active reminder stream per request/assigned recipient. Do not add two independent streams or send duplicate messages when both triggers apply. Reevaluate when an age threshold is crossed, local calendar day changes, an authorized departure date change occurs (if supported), an approver changes, or a dispatch is due. The departure rule is an enabled business requirement, not an optional disabled enhancement. A late H-2 submission immediately inherits three-hour urgency even on Day 1. It still uses the early-age sending window below.

### 9.3 Mandatory notification sending windows

| Overall request age | Allowed proactive staff notification delivery window (WIB) |
| --- | --- |
| Day 1 through Day 3 (less than 72h) | Existing company working hours/calendar; proposed fallback 08:00–17:00 WIB |
| Day 4 onward (72h or more) | 07:00–21:00 WIB, including weekends by proposed default |

The age threshold for the wider window is 72 elapsed hours from original submission, not the activation of the current step or final approval. The departure urgency policy changes cadence, not the sending window. Use existing company working-hours and working-day settings, including holidays if configured, for Days 1–3. If no such settings exist, use configurable 08:00–17:00 WIB Monday–Friday as a provisional fallback; confirm the actual branch calendar before production. The expanded Day 4+ window is daily by proposed default, configurable to reflect approved company policy. Both endpoints are inclusive (a dispatch exactly at the closing time is permitted; nothing after it). Do not send proactive staff alerts round the clock.

Apply the window to approver and Cashier proactive delivery (email and active in-app notifications such as bell/unread/toast). Persist workflow transitions, audit events, task assignments and dashboard state immediately at all hours. A newly assigned approver or newly actionable Cashier task is immediately visible in the portal; send its active notification immediately if inside the window, otherwise queue it for the next eligible opening and revalidate that it is still relevant. Apply the same delivery gate to the single Cashier submission notification; retain that one-time event durably, never duplicate it. If a queued assignment is resolved before the window opens, suppress the obsolete action alert. Employee verification/OTP and employee lifecycle tracking notices are not approval reminders and retain their existing event-driven delivery behavior.

For once-daily and twice-daily cadence, use distinct slots within the applicable window rather than requiring 24h/12h separation that cannot fit a nine-hour workday. Suggested deterministic slots for a full eligible day: once at opening; twice at opening and a second slot near the latter part of the window (e.g., 08:00 and 16:00 during 08:00–17:00; 07:00 and 17:00 during 07:00–21:00). Count an assignment notice toward the recipient's applicable daily allowance and coalesce nearby reminders. Use WIB calendar dates for these slot limits, while the cadence tier and window still use elapsed request age. For partial days, newly active approvers or a late tier change, send only eligible remaining slots; never backfill a missed slot. A transition to three-hour cadence can increase urgency immediately, subject to cooldown and the sending gate.

For the three-hour cadence, dispatch approximately every three hours from the last actionable notice or reminder within the permitted window. With a fresh opening dispatch, example slots are 08:00, 11:00, 14:00, 17:00 in the fallback early window and 07:00, 10:00, 13:00, 16:00, 19:00 in the expanded window. Actual slots depend on last dispatch, assignment time and window boundaries. If the next due time is outside the window, defer to the next eligible opening, coalesce all missed slots into at most one current reminder, and continue from there. Do not force an extra closing-time reminder if less than three hours have elapsed. Actual daily frequency may be lower on partial days, holidays or short windows.

### 9.4 Scheduling, operational targets and illustrative scenarios

- Only the currently assigned approver receives approval reminders. On approval, rejection, authorized reassignment or termination, stop the former recipient's pending jobs and revalidate before dispatch. A new approver receives an assignment notice under the current gate and inherits the existing hybrid cadence and original request age; no reset.
- Enforce at least three hours between recurring reminders and the last actionable notice for the same request/recipient; coalesce a scheduled slot near a new assignment notice. New assignment events for distinct recipients do not reset the overall escalation clock. Track once/twice-daily slots and cooldown independently from delivery retries. No duplicate notices when multiple triggers coincide.
- Persist nominal slot, next eligible dispatch, last dispatch/attempt and deduplication keys. After an outage or closed window, coalesce missed slots rather than replaying them. Evaluate the gate and request state immediately before dispatch, including retry attempts; do not send queued obsolete reminders.
- Operational targets remain final ADH approval by H-2, external ST processing AND required cash-out by H-1 (suggested cutoff 16:00 WIB). These are monitoring targets, not automatic approval/rejection/expiry rules. Display both overall request age and days to departure, active approver, effective cadence, next eligible reminder, current window and overdue status for authorized monitoring. No extra Cashier notifications arise from urgency changes.
- Continue the hybrid cadence after departure while unresolved, unless an authorized business resolution terminates the request. Flag overdue cases for manual resolution. Never bypass approval or fabricate processing because of urgency. Follow existing authorized delegation/configuration processes if an approver is unavailable.

Illustrative H-7 submission: assume an employee submits at 08:00 WIB, exactly seven calendar days before departure. The table assumes the request remains unresolved and each day is eligible under the working calendar. These are examples, not guaranteed counts.

| Overall age / departure proximity | Effective cadence | Allowed window |
| --- | --- | --- |
| Day 1 / H-7 | Once daily (initial task notice) | Working hours |
| Day 2 / H-6 | Twice daily (age rule is faster) | Working hours |
| Day 3 / H-5 | Every 3 hours (age rule is faster) | Working hours |
| Day 4 / H-4 | Every 3 hours | 07:00–21:00 |
| Day 5 / H-3 | Every 3 hours (both rules agree) | 07:00–21:00 |
| Day 6 / H-2 | Every 3 hours; approval target | 07:00–21:00 |
| Day 7 / H-1 | Every 3 hours; Cashier completion target | 07:00–21:00 |

Additional examples:

| Scenario | Expected behavior |
| --- | --- |
| SPV approves at 50h, SDH becomes active | Cancel SPV jobs; SDH inherits 3h cadence in working hours; notify now if eligible or defer to next opening |
| SDH approves at 100h, ADH becomes active | ADH inherits 3h cadence and 07:00–21:00 window |
| New request on H-5 | Twice-daily cadence immediately, working-hours gate |
| New request on H-2 or H-1 | Three-hour cadence immediately, working-hours gate until 72h age |
| Day 4 pending task reaches 21:30 | No proactive staff alert; next eligible opening is 07:00 WIB, subject to state and cooldown |
| Final ADH approval | Stop approval reminders; start separate Cashier action cycle below |

### 9.5 Cashier notification and reminder lifecycle

Cashier receives exactly one new-submission notification per request and no approval-stage reminder copies. At final ADH approval, immediately create the actionable Cashier task and durable notification event, and start a separate recurring **three-hour** reminder cycle from final approval, regardless of age tier or departure proximity. Apply the same age-dependent sending window in Section 9.3 based on original `submitted_at`, not time since ADH approval. Dispatch the initial alert immediately if inside the window, otherwise defer it; use the last delivered actionable alert and cooldown for subsequent three-hour reminders. The dashboard and task state always update immediately.

Repeat every three hours within the applicable window while external ST processing or required pre-departure cash-out remains incomplete. Do not create parallel reminder streams for the two checkpoints. Completing ST only does not stop reminders while cash-out remains pending; update the reminder to identify the outstanding action. Completing both applicable checkpoints stops reminders immediately. PDF print/download, reading a notification or opening a task does not complete work. Never start Cashier processing reminders before final ADH approval or for rejected requests. No post-return reminders or return-confirmation actions are part of this feature.

Group Gmail reminders per Cashier recipient where appropriate, retaining per-request event/delivery records and authorized links. Dashboard state and history remain visible at all hours. Continue the gated three-hour cycle after missed departure while work remains unresolved, with an overdue label, unless an authorized business resolution terminates the request. Never falsely record cash-out or ST processing.

### 9.6 Scheduler and email reliability

Reuse the existing cron, background worker, scheduled function or equivalent deployment-supported infrastructure. Scheduling must run independently of active browser sessions. Use durable jobs/events and a transactional outbox or equivalent. Claim jobs safely across workers, use stable idempotency keys per request/step or Cashier task/recipient/slot, recheck state before dispatch, use bounded retries for transient errors, and record permanent failures. Do not claim exactly-once external email delivery where the provider cannot guarantee it. Respect rate limits, store timestamps consistently, and never hardcode credentials. If deployment scheduling or approved email credentials are unavailable, implement a safe integration boundary, use an explicitly labeled test transport and report the required production setup; never simulate successful production delivery.

Suggested centralized configuration (adapt to actual stack):

```yaml
business_timezone: Asia/Jakarta
approval_target_days_before_departure: 2
cashier_target_days_before_departure: 1
cashier_target_cutoff_local: '16:00'
approval_age_day1_cadence: once_daily
approval_age_day2_start_hours: 24
approval_age_day2_cadence: twice_daily
approval_age_day3_start_hours: 48
approval_age_day3_repeat_hours: 3
departure_urgency_override_enabled: true
departure_urgency_rules:
  - { min_days_before_departure: 6, cadence: once_daily }
  - { min_days_before_departure: 4, cadence: twice_daily }
  - { min_days_before_departure: 0, cadence: every_3_hours }
  - { past_departure: true, cadence: every_3_hours }
effective_approval_cadence: more_frequent
cashier_repeat_hours: 3
minimum_repetitive_notification_cooldown_hours: 3
use_existing_business_calendar: true
early_window_fallback_start: '08:00'
early_window_fallback_end: '17:00'
early_window_fallback_days: [Mon, Tue, Wed, Thu, Fri]
expanded_window_start_age_hours: 72
expanded_window_start: '07:00'
expanded_window_end: '21:00'
expanded_window_days: [Mon, Tue, Wed, Thu, Fri, Sat, Sun]
allow_24_hour_reminders: false
staff_initial_alerts_follow_sending_window: true
coalesce_missed_slots: true
```

### 9.7 Email copy examples

**Approval reminder subject:** [Pengajuan ST] Persetujuan diperlukan — {request_number}

> Yth. Bapak/Ibu {approver_name},
>
> Pengajuan Surat Tugas {request_number} dari {employee_name} masih menunggu persetujuan Anda. Tanggal keberangkatan: {departure_date}. Hari pengajuan: {request_day}. Durasi menunggu pada tahap Anda: {step_wait_duration}.
>
> Mohon tinjau pengajuan dan berikan keputusan melalui Tugas Saya.
>
> [Tinjau Pengajuan]

**Cashier action/reminder subject:** [Pengajuan ST] Siap diproses Cashier — {request_number}

> Pengajuan Surat Tugas {request_number} telah disetujui ADH. Mohon selesaikan tugas berikut sebelum keberangkatan: {outstanding_actions}. Tanggal keberangkatan: {departure_date}.
>
> [Buka Tugas Saya]

Use existing branded email layout, secure portal links, and minimal personal/financial information. Employee emails link to verified tracking.

## 10. Cashier: centralized monitoring under Tugas Saya

Cashier can monitor all authorized requests within the branch from the moment they are submitted, including requests that are not yet ready for processing. Cashier does not become an approval stage and cannot change an approver's decision.

### 10.1 Monitoring dashboard

Use a table-first layout with compact counts/filters for total, awaiting approval, request age, delayed steps, approaching departure, missed targets, finally approved, ready to process, ST processed/cash-out pending, completed and rejected.

Show request reference, employee name, NRP, department/position, destination, submission/departure/return dates, advance, rough estimate and itemized subtotal (or not provided), current approver/stage, overall request age, stage waiting time, departure proximity, approval status, ST processing status, cash-out status, execution status and action links. Support searching by name/NRP/reference; filters by department, approver, stage, statuses, urgency and date ranges; sorting and pagination. Provide focused queues for **Siap Diproses** and **Menunggu Cash-out**. Keep complete branch monitoring available.

Detail view includes submitted form, financial interpretation, route snapshot, decisions/timestamps/rejection reason, reminder history and delivery state, processing checkpoints and audit trail. Update the dashboard and detail view in real time without generating Cashier notifications for intermediate events.

### 10.2 External ST processing and cash-out (before departure)

After final ADH approval, create a Cashier task with status **Disetujui ADH — Siap Diproses Cashier**. Both external ST processing and cash-out are pre-departure operations. The actual ST is processed in the separate internal company application and funds are handled through existing company procedures. This portal records manual confirmations only; it must not issue an official ST or initiate a payment or transfer.

Record two independent milestones:

1. **ST diproses di aplikasi internal:** Cashier confirms the actual external processing, optionally records the official ST/reference and notes, and stores actor and timestamp. If cash-out is incomplete, show **ST Telah Diproses — Menunggu Cash-out**. Notify the employee of ST processing.
2. **Cash-out selesai:** Cashier confirms the actual external cash-out before departure, with actor and timestamp, optional reference, notes and actual amount if supported by company policy. By default, require ST processing confirmation first; if an established verified SOP permits a different ordering, adapt with explicit documentation. Never assume actual cash-out equals the approved advance or estimated expenses.

Cash-out does not depend on Tanggal Kembali or employee return. Do not create a return-confirmation checkpoint, wait-for-return state or post-return jobs. The planned return date remains an original form field. Do not automatically exempt cash-out solely because Uang Muka is zero: use an explicit verified company policy and auditable exception if applicable. Default to requiring both checkpoints until such a rule is confirmed.

When ST processing and required cash-out are complete (or a verified policy permits an audited exception), set execution status **Selesai**, record completion time and responsible actor, stop all Cashier reminder streams, update timelines and queues, notify the employee and append audit events. Administrative completion is not proof that the journey occurred. If departure has already passed, flag the missed target; allow truthful authorized recording of actual external activity instead of falsely backdating it.

Example employee completion message: “Surat Tugas Anda telah diproses dan cash-out telah dikonfirmasi oleh Cashier.” Adapt wording for any authorized exception; never claim a disbursement that was not confirmed.

### 10.3 Execution restrictions

Only authorized Cashier accounts in the relevant branch may confirm checkpoints. Final ADH approval is required; rejected requests cannot be executed. Require explicit confirmations of actual external actions, not intentions. Enforce prerequisite ordering, server-side authorization, idempotency and immutable audit records. Duplicate clicks must not create multiple confirmations. Do not change earlier approvals or submitted financial data. Do not claim automatic verification of official ST issuance or payment without a separately approved integration.

### 10.4 Printable approved request PDF

Provide **Download PDF** and **Cetak Formulir ST** actions for authorized Cashier users on finally approved request details and appropriate task rows. These actions are available immediately after final ADH approval, including before external ST processing/cash-out, and remain available after completion. They do not complete either checkpoint. Reject direct PDF requests for pending or rejected submissions and unauthorized or cross-branch users.

Generate a real, populated, print-ready PDF from the authoritative submitted snapshot and persisted approval records, not a screenshot of the portal. Use the supplied paper form image, **PERMOHONAN PEMBUATAN ST** (original reference attachment: `image(6).png`), as the primary layout reference. Inspect it if supplied to the repository; if unavailable, follow this explicit transcription and document the visual verification gap. Match the restrained black-on-white paper appearance, rounded outer frame, bold underlined centered title, aligned labels/colons and values, two-column expense section, Palembang/date line and bottom approval area. No modern dashboard cards, promotional text, decorative color or unnecessary redesign. Use real text and a readable embedded/available font with Indonesian text support.

Preserve the paper field order and labels: NAMA, NRP, TGL. BERANGKAT, TGL. KEMBALI, TUJUAN, CUSTOMER, SR. NOMOR, BEBAN, KEPERLUAN, UANG MUKA. Then render **ESTIMASI BIAYA (RP)** in two columns: left 1. UPD, 2. BBM, 3. HOTEL; right 4. TIKET, 5. TAXI, 6. LAIN-LAIN. Optional blank values may be shown as an empty line or dash, never falsely as zero. Show the itemized subtotal when provided, and a separate labeled rough total only if the employee explicitly opted in. Do not double-count advance and estimates. Display trip dates in `dd/mm/yyyy`, Rupiah consistently and the original submission date on the Palembang/date line as a proposed convention. Include the internal request reference discreetly; it must not be confused with the official external ST number.

Replace handwritten signature lines with textual approval attestations, in actual chronological workflow order, e.g.:

```text
Approved by SPV at 25/11/2026
[Actual approver name]

Approved by SDH at 26/11/2026
[Actual approver name]

Approved by ADH at 27/11/2026
[Actual approver name]
```

Use actual decision dates in WIB and actual recorded approver names, not PDF generation time, placeholders or assumed identities. The bracketed text above is illustrative only. Render only route-specific approved stages: Mekanik = SPV, SDH, ADH; Staff Part = PDH, ADH; Staff Adm = ADH; Business Consultant = BM/BOH, ADH (use the project's actual role label). Final ADH attestation always appears last. Preserve authorized delegation history when applicable; show the actual decision-maker. Do not fabricate signature images, cryptographic signature claims, stamps or approvals. A textual attestation is a representation of recorded workflow decisions, not a certified digital signature or official ST issuance.

Use a print size consistent with the existing physical form if known; otherwise propose A5 portrait as a configurable starting point, with appropriate margins and fit-to-page/A4 printing support where needed. Keep a typical request on one page. Long destinations, customer names, purpose and approval names must wrap without clipping, truncation or overlap; add continuation pages if required, repeating request reference and relevant headers. Do not shrink text to illegibility. Generate a stable filename such as `Permohonan-ST-ST-202611-00001.pdf`. Use existing PDF generation infrastructure or a suitable server-side renderer consistent with the stack. Serve a correct `application/pdf` response, safe filename, and private/no-store caching or equivalent protected delivery; never publish PDFs at guessable public URLs. Avoid untrusted HTML injection or external network dependencies in the renderer. The print action opens a print-ready PDF/browser print flow; do not claim physical printing succeeded merely because a dialog was opened.

Audit authorized generation/download/print initiation as appropriate under the existing policy; no notification or financial state change is triggered by these actions. Test document contents and authorization, visually inspect a rendered sample for each route and long-text/blank-expense scenarios, and compare with the supplied form image. Explicitly report any unavailable reference or renderer dependency. This PDF is the approved **request form**, not an official Surat Tugas produced by the separate internal application.

## 11. State machine and conceptual data model

Adapt names to the existing project. Keep independent state dimensions, with transitions controlled centrally rather than editable status text.

| Dimension | Suggested values |
| --- | --- |
| Overall approval | PENDING_APPROVAL, APPROVED, REJECTED |
| Individual approval step | WAITING, PENDING, APPROVED, REJECTED, NOT_REACHED |
| External ST processing | NOT_READY, READY, PROCESSED, NOT_APPLICABLE |
| Cash-out | NOT_READY, PENDING, COMPLETED, NOT_REQUIRED, NOT_APPLICABLE |
| Overall execution | NOT_READY, READY, IN_PROGRESS, AWAITING_CASHOUT, COMPLETED, NOT_APPLICABLE |

Use NOT_REACHED for downstream steps terminated by rejection; never bypass required stages. On final ADH approval, set external ST processing to READY and cash-out to NOT_READY until ST processing is confirmed (unless verified SOP permits independent ordering). Once ST processing is confirmed, activate cash-out PENDING unless an authorized policy permits an audited NOT_REQUIRED exception. Derive overall execution from both milestone states. No employee-return state or actual-return gate exists. On rejection, future steps and processing cannot proceed. Derive urgency from original submission age and departure date, independently of workflow state. PDF availability is derived from final approval and authorization, not a separate completion milestone.

Conceptual entities (reuse and extend existing tables where appropriate):

- **ST requests:** ID/reference, branch, verified employee ID and identity snapshot, verified submission email, department/job classification, trip dates, destination, customer, SR number, cost allocation, purpose, requested advance, rough-estimate opt-in, optional itemized subtotal, approval/execution state, active stage, submission and final approval times.
- **ST estimated expenses:** request ID, category, optional entered amount. Unique category per request; preserve missing versus zero. No requirement for an expense record when all categories are blank.
- **Approval steps:** request ID, ordered sequence, original and current assigned approver identities when authorized delegation exists, role, status, activation/decision times, actual decision-maker identity and name/role snapshot, notes/rejection reason, version for concurrency.
- **Cashier execution checkpoints:** request ID, checkpoint type, status, responsible user, confirmed time, optional external reference, notes and optional actual amount where applicable; prevent duplicate terminal confirmations.
- **Notifications:** recipient identity (portal account or verified employee as appropriate), event type, request reference, read state, timestamps and safe deep-link data.
- **Reminder/job logs:** request, step/checkpoint, recipient, urgency, reason, scheduled/attempted/sent time, provider result, retry state, deduplication key and error category.
- **Audit events:** append-only request, actor, event, previous and next state, timestamp and minimal relevant metadata.
- **Employee hierarchy/account assignments:** reuse existing authoritative organizational data, including the two separate Service Department supervisor accounts and mechanic-to-SPV mapping.

Use foreign keys, uniqueness constraints, branch scoping, transactional writes, relevant indexes for dashboards and pending jobs, and reversible/non-destructive migration practices consistent with the project. Do not duplicate authoritative identity records unnecessarily. Compute financial derivations and completion state consistently; if derived values are persisted, update them atomically and test invariants.

## 12. Authorization and security

| Capability | Verified employee / portal service user | Assigned approver | Cashier |
| --- | --- | --- | --- |
| Create own request | Yes | Yes, as employee | Yes, via public service or existing policy |
| Read own requests | Yes | Yes, through service | Yes, via verified employee path |
| Read assigned approval tasks | No | Yes | Through authorized monitoring |
| Approve or reject active assigned step | No | Yes | No, unless separately authorized as a distinct approver under existing policy |
| Monitor all branch requests | No | No, except separately granted permissions | Yes |
| Confirm external ST processing and cash-out | No | No | Yes |
| Download/print finally approved request PDF | No | No | Yes |

Apply access control to routes, server actions, API endpoints, database queries, subscriptions, notification recipients, file accesses and audit data. Do not depend on hidden buttons or frontend role checks. Protect against IDOR, impersonation, workflow bypass, injection, XSS, CSRF as applicable, token misuse, replay and cross-branch leakage. Use existing framework protections and secure configuration management. Avoid leaking employee data in logs, email subject lines, unverified tracking pages, or analytics. Enforce existing retention and privacy policies. Any privilege or account provisioning changes must be auditable.

## 13. UI/UX and accessibility

Use the existing portal's visual language; do not redesign the application. Match the typography, color palette, spacing, card styles, button hierarchy, table controls and mobile behavior already in use.

- Public verification: simple sequential flow, clear validation and recovery, no portal-login requirement, no employee details exposed before verification.
- Employee form: group identity, trip details, advance and optional expenses, and review; make required/optional labels obvious; show the rough-estimate checkbox and financial interpretation near the advance amount.
- Employee tracking: package-style timeline, active step clearly indicated, history and final Cashier checkpoints visible.
- Approver task queue: prioritize meaningful decisions and trip urgency, with financial context and preceding approvals readily available.
- Cashier task queue: table-first layout, clear waiting/urgency indicators, partial completion visibility, actionable processing queue and print/download actions after final approval.
- Reuse existing colors; communicate status using labels and icons as well as color. Support keyboard navigation, focus management, readable contrast, touch-friendly controls and mobile layouts.
- Include loading, empty, error, verification-expired, unavailable-integration and success states. Do not show fake data or report successful actions before the transaction succeeds.
- Avoid visual AI clichés and unnecessary new visual patterns; matching the existing portal takes priority over generic design prescriptions.

## 14. Reliability and auditability

Record significant lifecycle events: verification outcome where safe (never secrets), submission, approval route initialization, step activation, decision, rejection, reminder generation and delivery outcome, final approval, external ST processing, pre-departure cash-out activation and confirmation, authorized PDF generation/download/print initiation, completion and authorized account/configuration changes. Historical decisions must be immutable to ordinary users. Include actor or SYSTEM, event time, request ID, relevant previous/next state and appropriate metadata.

Handle identity mismatches, expired verification, invalid NRP/email binding, ambiguous supervisor mapping, inactive approvers, unsupported employee classification, simultaneous decisions, duplicate submissions, network interruptions, subscription reconnects, scheduler restarts, email delivery errors, overdue requests, and unauthorized processing attempts. A notification failure must not roll back an otherwise legitimate decision or lose the corresponding durable notification event. Provide recoverable feedback and operational visibility instead of silently swallowing errors.

## 15. Acceptance criteria and testing

Use existing test tooling and test environments. Cover the following with automated tests where feasible, and document any manual validation separately. Never report unexecuted tests as passing.

### Public entry, navigation and identity

- New carousel card follows existing visual/navigation patterns and uses an appropriately styled generated asset, or explicitly documented development placeholder when generation is blocked.
- Public submission and tracking work without a portal account or password.
- Submission requires Name, NRP, Gmail and successful trusted identity verification before the full form appears.
- An unrelated Gmail owner cannot claim another person's NRP. Expired or forged verification cannot submit or read requests.
- Tracking requires verification of the same Gmail and returns only the matching authorized employee's records. Knowing a reference number alone is insufficient.
- Authenticated non-Cashier users see Layanan Untuk Saya; assigned approvers and Cashier see their authorized Tugas Saya tasks; Cashier is not exposed as a new module.

### Financial form

- All required original fields are validated; all six expense categories are visible and can be left blank.
- Empty expenses do not block submission and are not misrepresented as a confirmed zero-cost trip.
- Zero advance is accepted with rough-estimate opt-in off. Negative/invalid amounts and invalid return dates are rejected.
- Opt-in is unchecked by default. Enabled mode treats advance as rough total while retaining itemized entries. No double-counting. Itemized subtotal greater than rough total produces a review warning.
- Financial calculations and stored values are consistent between form, detail, approval and Cashier views.

### Workflow and SPV accounts

- All four routes follow the exact specified order and end with ADH.
- Two distinct SPV accounts can be provisioned safely from real configured data; synthetic fixtures validate mechanic A routes to SPV A and mechanic B to SPV B.
- SPV A cannot approve SPV B's request; missing mechanic mapping cannot silently choose an SPV.
- Approvers cannot skip stages, approve prematurely or repeat a completed decision. Rejection requires a valid-length reason and stops progression. Route snapshot remains intact if employee metadata changes.

### Notifications and hybrid approval reminders

Use a fake clock or deterministic time control, never wait real days for tests.

- Initial task notices and employee lifecycle events are durable; Cashier receives exactly one submission notice and one final ADH action notice plus applicable recurring reminders. No Cashier notifications, unread increments, toasts or emails are generated for intermediate approvals, rejection, approval reminders or PDF actions; monitoring still updates live.
- Test age boundaries at 24h, 48h and 72h; departure boundaries H-6/H-5, H-4/H-3, H-1/H-0 and overdue. Verify the faster cadence wins with no duplicate streams. An H-2 submission on Day 1 uses 3h cadence in working hours. A normal H-7 submission uses age-driven 1x, 2x, then 3h cadence even when the departure rule is slower.
- Verify Day 3 handoff inherits the 3h cadence with early working-hours gate; Day 4+ handoff inherits 3h cadence and 07:00–21:00 WIB gate. Verify exact threshold transitions, timezone/local midnight, closing boundaries, next opening, working-day/holiday configuration, weekends and cooldown. Verify once/twice-daily slots fit inside the gate without forcing 12h separation or backfilling. Three-hour reminders never send outside the applicable gate, including retries.
- Test outside-window initial staff alerts: task and audit state visible immediately, proactive notification deferred; obsolete pending assignment notices suppressed; employee OTP remains unaffected. Verify one coalesced reminder on reopening rather than a burst of missed slots. No default round-the-clock dispatch.
- Approval/rejection stops the prior step's jobs. Final ADH approval starts Cashier's three-hour cycle using the original request-age sending window, not a reset window from final approval. Test both early and expanded windows, ST-only completion, both applicable milestones complete, stale jobs, and no return-date jobs. PDF print/download does not stop reminders.
- Past departure is flagged without automatic decisions or silent cadence changes. Restart, concurrent workers, retries, stale jobs, rate limits, authorization and failed delivery are tested. Test transport is not represented as production email.

### Cashier processing and PDF

- Cashier can monitor all authorized requests from submission, including active approver, request age, step timestamps, expenses, and delivery history, without notification flooding.
- Final ADH approval unlocks external ST processing and printable approved request PDF. Cashier cannot approve or execute before final approval.
- External ST processing and cash-out are separately recorded before departure with actor/time. Cash-out can be confirmed before the employee's planned return and is never gated by a return event. No post-return state/action exists. Default ST-first prerequisite and any approved exception are enforced server-side.
- Zero advance does not automatically exempt cash-out; only documented policy can authorize an audited exception. Completion requires both applicable milestones, duplicate actions are idempotent and employees see accurate completion status. No official external ST issuance or actual funds transfer is attempted by the portal.
- PDF is a valid printable document based on immutable request data and recorded decisions, with original form field order and two-column expenses. All four routes render only their actual approved roles in order, using actual dates in `dd/mm/yyyy` and actual decision-maker names. ADH is last. Verify blanks, rough estimate opt-in, currency, long text wrapping, page boundaries and visual consistency with the reference image. No fake signatures or official ST claims.
- PDF endpoints enforce final approval, Cashier permission and branch scoping, even when invoked directly. Download/print does not alter execution state or trigger notifications. Validate content type, filename, access protection and rendered print quality.

### Regression and deployment

- Existing public services, identity verification, carousel cards, portal navigation, notifications and unrelated features remain functional.
- Validate responsive behavior, accessible status indicators, secure deep links and permission boundaries.
- Run available migrations in a safe development/test environment, relevant tests, lint/type checks and build commands. Do not run destructive operations or production migrations without appropriate authorization.

## 16. Implementation sequence and deliverables

1. Inspect repository instructions, existing public verification services, carousel images, navigation, identity and organizational mappings. Record actual integration points and missing configuration.
2. Implement non-destructive schema changes, financial validation, identity binding, two-SPV provisioning/configuration support, state machine, routing and audit trail.
3. Implement public service entry, generated carousel visual, verified submission/tracking, and portal Layanan Untuk Saya integration.
4. Implement assigned approval tasks and Cashier monitoring under Tugas Saya, including external ST, pre-departure cash-out checkpoints and approved request PDF generation/printing.
5. Integrate persistent notifications, authorized live updates, approved Gmail/email sender and hybrid request-age/departure-based approval reminders and age-dependent notification windows plus Cashier three-hour reminders. Use durable processing independent of browser sessions.
6. Test the complete workflow with synthetic employee/approver data, test email transport and controlled time. Verify responsive UI and regressions. Fix discovered issues within scope.
7. Provide a final implementation report with actual files changed, migrations, routes/actions, integration points, new accounts provisioned or required identity inputs, reminder configuration, PDF rendering and print validation, external execution limitations, required environment variables by name (no secrets), deployment dependencies, commands run and their results, known blockers and any assumptions that differ from this specification.

The expected result is working integrated code, not merely an implementation plan. Do not invent production credentials, actual employee identities, SPV assignments, existing code behavior, available image-generation tools, or successful email delivery. Complete what the environment supports and explicitly identify anything that cannot be implemented or validated safely. Do not silently relax requirements to work around missing infrastructure.

## 17. Explicit assumptions requiring business confirmation

These defaults fill gaps in the request and should remain configurable or easy to revise; none are asserted as current United Tractors policy:

- Each mechanic has exactly one assigned SPV for this workflow; the two supervisors are not consecutive approvers.
- The existing public verification mechanism will be reused, but its actual implementation and trusted NRP/Gmail mapping must be inspected before coding.
- Authenticated users with approval responsibilities receive their decision tasks under Tugas Saya, while non-Cashier portal users also receive Layanan Untuk Saya for personal services.
- Rejection reasons use a 30–500-character baseline.
- A positive advance is required when it is explicitly declared as a rough total; zero advance is otherwise permitted. Itemized estimates may be partial, and all may be absent.
- Approval target H-2 and both Cashier checkpoints target H-1 (suggested 16:00 WIB). Cash-out is before departure. The proposed ST-first ordering and cash-out exception rules require confirmation against the actual SOP; no return-confirmation checkpoint is required.
- Approval reminders combine immutable request age (Day 1 once, Day 2 twice, Day 3 onward every 3h) with departure proximity (H-6 or earlier once, H-5/H-4 twice, H-3 through departure and overdue every 3h). Use the faster cadence, no parallel streams or age reset. Cashier receives only one submission notice, a final approval action notice and gated three-hour reminders until both applicable milestones are complete.
- Mandatory delivery gate: working hours on Days 1–3, then 07:00–21:00 WIB from 72h overall age. Proposed fallback for unconfigured working hours/calendar is 08:00–17:00 WIB Monday–Friday; verify against actual branch working hours, weekends and holidays. Expanded window applies every day by proposed default. Both windows and daily slot times are configurable. Apply the gate to approver/Cashier proactive notifications, including initial notices, with immediate task/audit visibility and deferred alert delivery outside the window. Employee OTP/lifecycle notices retain normal delivery. Proposed channels: in-app + Gmail for actionable staff notices/reminders; Cashier submission in-app only. No automatic escalation decision or expiry.
- PDF uses the original physical request layout, actual approval role/date/name text and no signatures. A5 portrait if physical size is unknown, and original submission date for the Palembang line, are proposed print conventions; verify against the physical form and existing SOP. The PDF is not an official ST or certified digital signature.

- The existing repository, carousel assets, employee records, supervisor names and production integrations have not been inspected by the author of this specification. Codex must inspect them rather than assume implementation details.

---

**End of specification.**
