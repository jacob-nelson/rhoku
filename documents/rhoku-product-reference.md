# rhoku — product reference

Working reference for the academy platform. It restates the platform architecture in one place and adds the academy workflow, first-tenant decisions, and subscription behaviour already written down in the other documents in this folder.

| Source | What it contributes here |
| --- | --- |
| [rhoku_Platform_Architecture.pdf](rhoku_Platform_Architecture.pdf) | How rhoku is built, hosted, and operated. Version 1.1, 11 December 2026. Draft for discussion. This document follows it. |
| [tech-masters-software-proposal.pdf](tech-masters-software-proposal.pdf) | The 7 November 2026 proposal for Tech Masters Software Services Private Limited. Single-academy workflow, roles, and commercial terms offered to that customer. |
| [prototype-vs-proposal.md](prototype-vs-proposal.md) | What the clickable app in `front-end` shows today, and the field rules it uses where the proposal left a choice open. |
| [saas-plan.md](saas-plan.md) | Subscription states, plan limits, platform-admin duties, and a build order for a shared service. |

Where the architecture and the November proposal describe different products, the architecture is the product. The proposal remains the record of what was offered to Tech Masters. Prices are not in the architecture and are not set here. They belong in each academy’s subscription agreement. The November figures (INR 2,00,000 setup and INR 25,000 per month for 24 months, GST excluded) are the price of that one proposal, not the price of every tenant.

Prepared from those sources on 14 December 2026. Jacob Indian Technologies Private Limited builds, hosts, and operates rhoku (www.rhoku.com). Contact: hello@rhoku.com.

---

## 1. Product

rhoku is academy management software for training institutes, IT and software-testing academies, coaching centres, and skill-development and placement institutes in India.

It replaces spreadsheet tracking of enquiries, admissions, fee instalments, attendance, placements, and Google reputation with one web application. The application includes a staff desk, a student portal, WhatsApp messages from each academy’s own number, online fee collection through each academy’s own Razorpay account, and an optional Google reviews add-on.

It is a multi-tenant SaaS product from the start. Every academy is a tenant on one shared platform, with its own data, branding, integrations, and settings. A large tenant can later move to its own database without a rewrite.

The November proposal described one internal application for Tech Masters, with staff-typed payments and no messaging. That workflow is the core of the first tenant. The platform around it is the architecture: many academies, a student portal, WhatsApp, Razorpay, GST receipts, attendance, and optional Google reviews.

---

## 2. Who uses it

Two kinds of account. A platform login is never a staff role inside an academy.

**Platform administrator.** Works for Jacob Indian. Creates academies, assigns plans, watches subscription status, and supports a tenant when asked. Sees tenant data only in a support session, and every such access is audited. Does not appear in an academy’s staff list.

**Tenant staff.** Work for one academy. A person who works at two academies has two staff logins. Email is unique inside a tenant and may be reused in another.

**Student or candidate.** Uses the portal for their own profile, fees, receipts, payments, attendance, and notices. A consultancy candidate is not a course admission.

Target staff roles, from the architecture:

| Role | Typical access |
| --- | --- |
| Academy administrator | Full access inside the tenant: settings, integrations, users, and roles. |
| Branch manager | Operations and reports for assigned branches. |
| Counsellor | Enquiries, follow-ups, and admissions for assigned branches. |
| Accounts | Fees, payments, receipts, refunds (with approval), reconciliation, and GST reports. |
| Trainer | Assigned batches, classes, and attendance. |
| Placement officer | Placement drives, candidates including external candidates, and placement fee collection. |
| Reviews manager (optional) | View, search, and reply to Google reviews for assigned branches. Connecting Google needs `reviews.manage_connection`. |

The clickable prototype uses a smaller set: Administrator, Admissions, Finance, Placement, Management, and an extra Faculty role. Those map roughly onto academy administrator, counsellor, accounts, placement officer, and a read-heavy management view. Branch manager, trainer, reviews manager, and the student portal are part of the product and are not separate sign-ins in the prototype. Faculty is a prototype extra. It is not an architecture role and is not on the base plan.

Permissions are checked on every API call, together with branch scope and tenant isolation in the database. Refunds, discounts, receipt cancellation, integration changes, and (if the academy turns it on) public replies to Google reviews can require a second approver.

---

## 3. Tenancy

All tenants share one application deployment and one PostgreSQL database. Isolation is enforced by PostgreSQL row-level security, not only by application filters.

Rules:

- Every tenant-owned table has a non-null `tenant_id`, included in primary and unique keys and as the leading column of indexes. Receipt numbers are unique per tenant, GSTIN, and financial year.
- Row-level security is enabled and forced. The policy is `tenant_id = current_setting('app.tenant_id')::uuid` for reads and writes.
- Each request or job opens a transaction and runs `SET LOCAL app.tenant_id`. The setting lasts for that transaction, so it is safe with connection pooling.
- The application role does not own the tables and has no `BYPASSRLS`. If the tenant is not set, queries return no rows.
- Platform tables (tenant registry, plans, platform users) are separate and are reachable only from the platform administration service.
- Automated tests check that every new table has `tenant_id` and a row-level security policy, and that a cross-tenant read fails.
- Ids are unique inside the tenant. They do not need to be unique across the platform.
- A staff member deactivated in one academy can still be active in another.
- Deleting or exporting a tenant touches that tenant’s records only.

### How a request finds its academy

Each academy gets a subdomain, for example `<academy>.rhoku.com`, covered by a wildcard DNS record and TLS certificate. The subdomain is looked up in the tenant registry, cached in Redis, before login. A sign-in on the main domain resolves the tenant from the account and redirects to that subdomain.

Webhooks are routed by a tenant key in the URL, or by a provider identifier (WhatsApp phone number ID, Razorpay account, connected Google Business Profile account). They are never routed from user input alone.

A custom domain such as `portal.<academy-domain>` can be added later by registering the domain and issuing a certificate. The prototype is one academy with no tenant id. Production adds a tenant on every academy table and refuses a query that has no tenant.

### Branches

Branches are a level inside the tenant. Batches, enquiries, admissions, collections, and staff carry a `branch_id`. A user can be limited to one or more branches. Reports can be filtered to a branch or consolidated. A branch in another state can carry its own GSTIN, GST details, and receipt number series.

### Settings stored per tenant

| Area | What is configured |
| --- | --- |
| Branding | Name, logo, colours, receipt and portal header and footer, email sender name, subdomain. |
| GST | Legal name, GSTIN, address and state, SAC code and GST rate, receipt number format and series per financial year. |
| Fee rules | Fee plans, instalment patterns, discounts and approvals, late-fee rules, reminder schedule, payment-link expiry. |
| Message templates | WhatsApp template names, languages, and variable mapping per event; opt-in wording; each event on or off. |
| Integrations | WhatsApp WABA ID, phone number ID, and access token. Razorpay key ID, key secret, and webhook secret. Google account, linked locations, and OAuth refresh token. Secrets are encrypted. |
| Roles | Custom permissions, branch access, password and session policy. |

Typed settings live in tables. Flexible settings, such as template variable mappings, live in JSONB and are validated on save.

### A large tenant on its own database

The tenant registry records where each tenant’s data lives. The default is the shared database. It can point at a dedicated database without code changes. Because every row carries `tenant_id`, one tenant can be exported, checked, and cut over in a short planned window. Files in Spaces sit under `tenants/<tenant_id>/...` and can be copied to another bucket. The application is packaged as containers and depends only on PostgreSQL, Redis, and S3-compatible storage. A dedicated deployment is possible on that basis. Its scope and terms are agreed separately.

### Backups that can restore one academy

- Platform: DigitalOcean Managed Databases daily backups with point-in-time recovery, within the retention of the selected plan.
- Tenant: a scheduled job exports each tenant’s data, compresses and encrypts it, and stores it in Spaces under that tenant’s prefix. One academy can be restored, or handed its data, without touching the others.
- Files: receipt PDFs and documents are copied to a separate backup bucket, with lifecycle rules for retention.

The November proposal suggested daily database and weekly full backups, about 30 days, encrypted, in DigitalOcean Spaces in Bangalore, with restore tests on a schedule still to be confirmed. On the shared service that becomes one platform backup policy, plus the per-tenant export above. Recovery point and recovery time are agreed with each academy and written into the service terms.

---

## 4. Academy desk

These modules are the product in section 1.1 of the architecture. Behaviour that the prototype already demonstrates is the default until an academy confirms a different rule at onboarding. Consultancy candidates stay outside the student record, as both the proposal and the architecture describe.

### Enquiries

Capture from walk-in, phone, website, and WhatsApp. Follow-ups, counsellor assignment, and conversion to admission.

Default fields, from the prototype:

- Enquiry date, student name, 10-digit mobile, email
- Group added (yes or no)
- Source: Walk-in, Website, Referral, Instagram, Google, WhatsApp
- Course, from the catalogue
- Status: New, Contacted, Follow-up, Interested, Joined, Not interested, Closed
- Remarks
- Follow-up date, next-action date, and a short next-action note

Follow-up date drives the “due” list. Next-action date is separate. Marking an enquiry **Joined** creates the admission from the same record and does not ask for name, phone, email, source, or course again.

An inbound WhatsApp message with no matching student or enquiry creates an enquiry with source WhatsApp and assigns a counsellor by branch rules. A match updates the existing enquiry and notifies the counsellor. Staff can read the thread and reply inside the 24-hour customer-service window.

### Admissions and fees

A joined enquiry becomes the admission without re-entry. The record holds the student profile, documents, course and batch, source, referral bonus, and agreed fee.

Default fee behaviour, from the prototype, extended by the architecture:

- Fee plan name and a percentage schedule with due dates. Four instalments is usual, not a hard limit.
- Paid total and balance are calculated. A payment cannot exceed the balance. A refund cannot exceed what has been collected.
- Offline payments (cash, UPI, bank transfer, card, cheque) are entered by accounts staff, with date, who received the money, and a note. The same receipt and ledger steps apply as for online payment.
- Online dues use Razorpay. See section 6.
- Discounts, late fees, partial payments, and reminder days are tenant settings. Partial payment is off unless the academy turns it on.
- Referral bonus is a rupee amount. If the amount is above zero, the referrer’s name is required.
- Schedule parts show paid, due soon, or overdue.
- Corrections stay in the ledger and in the audit trail. Receipts are cancelled with a reason and a reversing entry. They are not deleted, so numbering stays consecutive.

The prototype’s direct **New admission** path creates the enquiry and the admission together and collects a fuller profile (photo, date of birth, gender, blood group, qualification, address, parent, emergency contact) and one or more batches. That path fits the architecture’s student profile and documents.

### Courses, batches, and classes

Course catalogue, fee structures, batches, trainers, schedules, and capacity. The prototype already has a catalogue (name, duration, fee, summary, and a flag for whether joining opens an internal placement), fee plans, syllabus topics and hours, batches with assigned staff, and dated class slots. Syllabus and per-student test marks are in the prototype. The architecture names schedules and classes. It does not name a learning system or course-content delivery. Tests can stay as an optional extra. They are not required for the first release of the architecture scope.

Joining a course flagged “open an internal placement” creates a placement. In the prototype seed data that flag is on Software Testing, which matches the proposal’s rule that a joined Testing course becomes placement-eligible.

### Attendance

Class sessions, attendance marking, and batch and class notices. The prototype records present, absent, or late, with date, batch, and a note, and lets an admission be Active, Completed, or Discontinued. The architecture adds WhatsApp `batch_notice` for a reschedule, batch start, holiday, or general notice. The November proposal listed attendance as out of scope unless agreed. The architecture includes it.

### Expenses

Date, purpose, amount, and who debited it. The prototype also stores an optional invoice number, notes, and up to five bill images, and filters by today, this week, this month, all dates, or a custom range. “Debited by” is the staff member who approved or paid the expense.

The architecture module list does not name expenses. This reference keeps them, because they are in the Tech Masters workflow, the prototype, and the earlier SaaS plan. Confirm whether expenses stay in the platform product or only on the Tech Masters tenant.

### Placements

One module in the architecture: placement drives, companies, a candidate pipeline, and placement fee collection. Staff can add external candidates who have no course admission.

The proposal and the prototype split that into two lists. Keep both inside the tenant until an academy asks for one combined pipeline.

**Internal.** Name, phone, and email come from the student. Staff set mock rank (P1, P2, P3, P4, Unranked), company, salary, notes, update date, and status (Eligible, In process, Offered, Joined company, On hold). Eligibility follows the course flag above.

**Consultancy.** Added directly: name, contact, email, progress (Sourced, Screening, Interview, Offered, Placed, Dropped), company, salary, agreed fee, date added, and notes. Fee collections use the same payment and refund ledger as course fees. The candidate is not linked to an admission.

The placement fee model (fixed, percentage of salary, or instalments) and when it becomes due are confirmed per academy. Those collections follow the same receipt and ledger path as course fees.

### GST receipts

Consecutively numbered GST receipts per GSTIN and financial year, a PDF in Spaces, and delivery on WhatsApp and in the portal. Document type (tax invoice, receipt voucher, or both), numbering format, and whether an existing series continues are confirmed with the academy’s accountant, along with SAC code and GST rate.

### Student portal

The student sees fees due, payment history, receipts, online payment, attendance, class schedule, and notices. Portal payments use Razorpay Orders and Checkout. The server verifies the payment signature before showing success. The webhook remains the source of truth for the ledger.

### Dashboard and reports

The proposal’s dashboard counts admissions, internal placements, consultancy placements, and payments received, by day, week, month, or a custom range. The architecture adds dues and ageing, a GST summary, attendance, and counsellor performance. Google review summaries are part of the optional reviews module.

Default dates, from the prototype, until an academy chooses others:

| Figure | Date used |
| --- | --- |
| Admissions | Joining date |
| Internal placements | Last update |
| Consultancy | Date the candidate was added |
| Payments received | Date the money was received. Refunds reduce the total. Course fees and consultancy fees both count. |

Reports cover collections, admissions, and placements for the same periods, plus the architecture’s dues, GST, attendance, and counsellor views. Export is CSV for roles the tenant allows, and only when the plan includes export. Excel can be added later. The file contains that tenant only. The prototype exports CSV for Administrator, Finance, and Management by default. An academy administrator can change that.

### Google reviews (optional add-on)

Connect the academy’s Google Business Profile, see every branch’s reviews in one list, search and filter, read the rating summary, and reply from inside rhoku. It is a phase-2 add-on, enabled per tenant, and described as early access until Google ships a stable Reviews API. Detail is in section 7.

### One student record

Inside a tenant, an enquiry, its admission, fee ledger, attendance, and internal placement share one student. Consultancy candidates and unmatched external placement candidates stay separate.

---

## 5. Platform shape

| Component | Technology | Responsibility |
| --- | --- | --- |
| HTTPS edge | DigitalOcean load balancer, TLS | Terminates HTTPS for `*.rhoku.com` and later custom domains. Forwards to application instances. |
| Web app and REST API | Stateless service. TypeScript and Node.js is the recommendation (NestJS or Fastify, with a server-rendered or single-page front end), because the queue library is Node.js. The architecture does not depend on one framework. | Admin UI, student portal, REST API, tenant resolution, authentication, roles, audit. |
| Webhooks | Separate API routes | WhatsApp, Razorpay, and (if reviews are on) Google push. Verify, store the raw event, enqueue work. |
| Database | PostgreSQL 16 or 17, DigitalOcean Managed Databases, Bangalore (BLR1) | System of record. Row-level security. JSONB for flexible tenant settings. Reporting views. |
| Queues | Redis and BullMQ | WhatsApp sends, payment links, webhook processing, receipt PDFs, reminders, reconciliation, reports, backups, Google sync and replies. |
| Files | DigitalOcean Spaces (S3-compatible) | Student documents, receipt PDFs, report exports, encrypted off-server backups. |
| Messaging | Meta WhatsApp Cloud API | Template and session messages from each academy’s own WhatsApp Business number. |
| Payments | Razorpay, each academy’s own account | Payment Links, Orders and Checkout, refunds, settlements. |
| Google reviews | Business Profile Reviews API (v1alpha) and Notifications API with Cloud Pub/Sub | Read reviews and summaries. Post or delete replies. Behind a swappable adapter. |

Staff and students use the browser over HTTPS. The tenant is resolved from the subdomain, then the user is authenticated and authorised by role and branch.

Interactive requests stay synchronous. Anything slow or external (WhatsApp, PDFs, Razorpay, reports) goes on a BullMQ queue. Webhooks are acknowledged after the signature check and raw storage, then processed by workers. Scheduled work (fee reminders, reconciliation, backups, Google sync) uses BullMQ repeatable jobs, so there is one scheduler with history and retries.

Hosting is DigitalOcean in BLR1 for predictable cost and a region close to users in India. The platform uses standard PostgreSQL, Redis, and the S3 API, so it can move to another cloud or to dedicated infrastructure. The clickable front end today is a Next.js progressive web app. The production API and workers are still to be built to this shape. Native Android and iOS apps are not part of the product. Offline academy data is not part of the product.

---

## 6. WhatsApp and Razorpay

Both are called directly. There is no messaging reseller and no payment intermediary. Jacob Indian does not hold or route an academy’s fee money. WhatsApp conversation charges are billed by Meta to the academy’s WhatsApp Business Account. Razorpay fees are deducted by Razorpay from the academy’s settlements. Those charges sit outside the platform subscription unless an agreement says otherwise.

Meta business verification, template approval, and Razorpay activation times are controlled by those companies. Onboarding of the first academies is done by Jacob Indian with the academy. Embedded Signup (WhatsApp) and Razorpay partner OAuth are later options so an academy can connect without handing over keys.

### WhatsApp

Each academy uses its own WhatsApp Business Account and a phone number that is not already on the WhatsApp app. The platform stores the WABA ID, phone number ID, and a long-lived system-user token, encrypted at rest, never shown in full.

Business-initiated messages outside the 24-hour window use templates approved under that academy’s WABA. The starting set:

| Template | When | Typical variables |
| --- | --- | --- |
| `admission_confirmation` | Admission confirmed | Student name, course, batch, start date, portal link |
| `fee_reminder` | Due soon, due today, or overdue | Student name, amount, due date, Razorpay payment link |
| `payment_receipt` | Payment confirmed, online or offline | Student name, amount, receipt number, and the receipt PDF |
| `batch_notice` | Reschedule, batch start, holiday, or general notice | Batch, date and time, message |
| `enquiry_followup` | Counsellor follow-up on an open enquiry | Name, course of interest, counsellor name |

Meta assigns utility or marketing category, which changes price and delivery rules. Enquiry follow-ups may be classed as marketing. Templates and mappings are per tenant. Languages (English, Malayalam, others) are confirmed at onboarding.

Sending rules:

- Every outgoing message is written as `queued`, then a BullMQ job is created with an idempotency key. A retry does not send a second copy.
- A rate limiter per tenant and phone number stays inside Meta’s throughput and messaging tier. Bulk notices are spread out.
- Temporary failures retry with exponential back-off. Permanent failures (invalid number, template rejected, user not on WhatsApp) are not retried and are shown to staff with the reason.
- SMS or email fallback is outside the initial scope unless an academy confirms it.

Webhook rules:

- Answer Meta’s verification challenge. Verify `X-Hub-Signature-256` before accepting an event.
- Route by phone number ID. Store the raw payload. Process on a worker.
- Status events (sent, delivered, read, failed) update the message row.

Consent, for the Digital Personal Data Protection Act, 2023:

- For each contact, store whether they agreed, the source (admission form, enquiry form, portal, or inbound message), the date and time, and the wording shown. Messages go only to opted-in contacts.
- A reply such as STOP, or a manual staff action, opts the contact out of non-essential messages.
- The time of the last incoming message is stored. Free-form replies are allowed only inside 24 hours. Outside that window the screen requires an approved template.

### Razorpay

Each academy connects its own account, with KYC done and live mode on, so settlements reach the academy’s bank. The platform stores key ID, key secret, and webhook secret, encrypted. Test-mode and live-mode keys are stored separately.

| Use | Razorpay feature | Behaviour |
| --- | --- | --- |
| Instalment due | Payment Links | One link per due instalment. `reference_id` is the instalment ID. The link expires. Razorpay’s own notifications are off. The link goes out on the academy’s `fee_reminder` template. |
| Student portal | Orders and Checkout | The server creates an Order for the selected dues. The student pays in Checkout. The server checks the payment signature before showing success. |
| Refund | Refunds API | Authorised staff start a full or partial refund. Status follows refund webhooks. |

Each tenant has its own webhook URL and secret. Every request is checked with `X-Razorpay-Signature` (HMAC-SHA256 of the raw body). Unverified requests are rejected and logged. Events: `payment_link.paid`, `payment.captured`, `payment.failed`, `refund.processed`, `refund.failed`.

On a successful payment the worker, in one database transaction, marks the instalment paid, posts the ledger entry, and allots the next GST receipt number. The receipt PDF is then stored in Spaces and sent on WhatsApp. The event ID is unique. The Razorpay payment ID is unique. A duplicate delivery is acknowledged and not applied again. A payment produces exactly one receipt and ledger entry, or none.

Nightly, per tenant, the worker fetches the previous day’s payments, refunds, and settlements and matches them to the ledger. A payment missed because a webhook never arrived is applied automatically. Amount mismatches, unknown payments, and settlement differences (Razorpay fees and taxes) are flagged for accounts.

### Fee collection, end to end

The same receipt and ledger steps apply to portal payments and to cash, cheque, or bank transfer entered by accounts.

| Step | What happens |
| --- | --- |
| 1. Fee due | A job finds instalments inside the tenant’s reminder window (before the due date, on it, and after it). |
| 2. Payment link | The worker creates or reuses a Payment Link for the outstanding amount. |
| 3. WhatsApp reminder | `fee_reminder` is queued from the academy’s number. Delivery and read status return by webhook. |
| 4. Payment | The student pays by UPI, card, or net banking. |
| 5. Webhook | `payment_link.paid` is verified, stored once, and queued. |
| 6. Receipt and ledger | One transaction marks the instalment paid, posts the ledger, and allots the receipt number. The PDF goes to Spaces. |
| 7. Receipt message | `payment_receipt` is sent with the PDF. The receipt is also in the portal. |
| 8. Reconciliation | The nightly job matches payments and settlements and flags exceptions. |

| Situation | Handling |
| --- | --- |
| Link expired before payment | The next reminder creates a new link and cancels the old one. |
| Student pays twice (link and portal) | The second payment is flagged against an already-paid instalment, for refund or for adjustment against the next instalment, as the academy prefers. |
| Partial payment | Off by default. If the tenant enables it, the balance is reduced and a receipt is issued for the amount paid. |
| Webhook delayed or missed | Nightly reconciliation, and an on-demand status check from the payment screen. |
| Refund | The refund webhook updates the ledger. A credit note or refund voucher follows the academy’s GST practice. |
| WhatsApp delivery failed | Staff see the reason. The receipt stays in the portal and can be resent. |

---

## 7. Google reviews (optional)

Offered as early access. The Business Profile Reviews API (`businessprofilereviews.googleapis.com`, v1alpha) was released on 8 December 2026 in the alpha channel. Alpha has no stability promise. Google advises against alpha features in production integrations and can change or withdraw them with at least 30 days’ notice. v1alpha reads and writes live Business Profile data. It is not a sandbox.

The module is behind a feature flag. Staging uses a dedicated test Business Profile. Replies are tested only on that profile.

What staff can do:

| Capability | Behaviour |
| --- | --- |
| Connect | An academy administrator signs in with the academy’s Google account (OAuth, scope `business.manage` only, and only when the module is enabled), picks locations, and maps each one to a rhoku branch. |
| One dashboard | Reviews from every linked branch, newest first, with branch, rating, reviewer, comment, and reply status. |
| Search and filter | Branch, star rating, date range, replied or not, and text search, on rhoku’s cached copy. |
| Summary | Average rating and review count per branch and across branches. |
| Reply or delete | Write, edit, or remove a reply. A new reply replaces the previous one. The screen shows moderation state: pending, approved, or rejected, with the reason if rejected. |
| Alerts | New or updated reviews appear from Pub/Sub notifications, with scheduled polling if a notification is missed. |

Reviews exist only for locations verified on Google. An unverified location is shown as not verified. Nothing is synced for it.

One Google Cloud project, OAuth client, and consent screen serve every academy. Each tenant authorises with its own Google account, so tokens and locations stay per tenant. The refresh token is encrypted at rest and decrypted only in memory by the worker that needs it. Access tokens are short-lived and are not stored. Tokens are never shown in the UI or written to logs. If Google revokes the grant, the connection is marked “needs reconnection”, sync stops, and the academy administrator is told. Disconnect deletes the tokens and, if the academy asks, the cached reviews.

Sync is a repeatable BullMQ job per tenant. It reads reviews page by page (up to 50), ordered by update time, and stops at reviews already cached. The first connection back-fills. The interval is configurable and is kept modest, because every tenant shares one project quota. An approved project shows 300 queries per minute. An unapproved project has a quota of 0. Jacob Indian applies once for the rhoku project. One rate limiter shares that quota. Interactive replies take priority over background sync. A notification only triggers a sync. The worker then reads current data from the Reviews API.

Cached tables, all under the same forced row-level security and included in per-tenant backups: `google_connections`, `google_locations`, `google_reviews`, `google_review_summaries`, `review_reply_requests`. Reviewer names and review text are public on Google and are still personal data held for the academy. Retention is configurable. The cache can be deleted when an academy disconnects or leaves.

Permissions: `reviews.view`, `reviews.reply`, and `reviews.manage_connection`. Academy administrators have all three. A reviews manager has view and reply. Branch scope applies. Every reply, edit, deletion, connect, disconnect, and location mapping is audited with user, time, IP, tenant, review, and the before and after text. Google shows the reply as coming from the academy’s connected account. rhoku’s audit log is what records which staff member asked for it. An academy can require a second approver before a reply is public.

All Google calls go through a `ReviewsProvider` adapter (list, search, summary, reply, delete) and a normalised review model. It has a v1alpha implementation and a v4.9 implementation (the older Google My Business API, which Google has not deprecated). The client ignores unknown fields and enum values. The dashboard, tables, and queues do not change if the stable API is selected later.

Operational constraint from Google: from 15 December 2026, Business Profile notifications are delivered only to a Cloud Pub/Sub topic verified as belonging to the same Google Cloud project as the OAuth client. rhoku keeps its topic and OAuth client in one project, which meets that rule. A topic in another project has to follow Google’s guide for cross-project notifications.

---

## 8. Subscription

The academy pays the platform to use the desk. That subscription is separate from fees the academy collects from students. Student and consultancy fees settle in the academy’s own Razorpay account or are typed in by staff. Collecting the academy’s subscription (invoice, or a billing provider later) is platform work.

Platform admin maintains a plan catalog. A plan states which modules are included, how many active staff logins, how much storage for documents and photos, whether CSV export is available, and the price and billing period. Catalog prices are set before the first public sale. If the Tech Masters agreement is signed, that academy is onboarded on those terms as a named subscription. Other academies take a plan from the catalog.

| Status | What the academy can do |
| --- | --- |
| Trial | Full access to the modules on the plan, until the trial end date. |
| Active | Full access for the paid period. |
| Past due | Access continues through a grace window the platform sets. Platform admin sees the academy as past due. |
| Suspended | Staff cannot change records. The tenant administrator can sign in to view the subscription and export data. |
| Cancelled | Sign-in stops after the notice period. The tenant export remains available to platform admin for the retention window, then the tenant data is removed. |

Platform admin can move a tenant between these states and can extend grace. Every change is written to the platform audit trail. Hitting a staff-seat or storage limit blocks the next create. Existing records stay. The tenant administrator sees which limit was reached.

Included for every active tenant, as the operator’s duty:

- Hosting of the shared application
- Off-server encrypted backups, and a tested restore, including a single-tenant restore
- Support as defined on the plan
- On cancellation, an export of that tenant’s data for the tenant administrator, or for platform admin acting for them

The architecture’s monthly duty is this shared service. It is not the November proposal’s INR 25,000 line item.

### What platform admin can do

- Create an academy: name, slug, first tenant administrator, plan, and trial or start date
- See status, plan, staff seats in use, and storage in use
- Change plan, status, trial end, and grace
- Suspend and restore an academy
- Reset the tenant administrator’s access when that academy asks
- Read platform counts (academies by status, subscriptions due, seats, storage). Student names and fee lines are not on this screen
- Enter an academy as that tenant’s administrator for support. The session is marked as platform support, expires with the support session, and is written to both audit trails
- Edit the plan catalog
- Read the platform audit trail: tenant lifecycle, plan changes, billing status, and support sign-ins

Platform admin does not post student fees, edit enquiries, or change an academy’s role matrix except through that support session.

Suggested modules on a plan:

| Module | Plan gate |
| --- | --- |
| Enquiries, admissions and collections, courses and batches, attendance, expenses, GST receipts, student portal, staff access, tenant audit | Base plan |
| Internal placements and consultancy | When the plan allows placements |
| Dashboard and reports | Follow the modules on the plan. CSV export only if the plan includes it, and only for roles the tenant administrator has marked |
| WhatsApp and Razorpay | Base plan. Each academy still brings its own Meta and Razorpay accounts |
| Google reviews | Optional add-on, feature-flagged |

---

## 9. Security and operations

### Secrets and data

Integration secrets (WhatsApp tokens, Razorpay keys and webhook secrets, Google refresh tokens) use AES-256-GCM envelope encryption. Each secret is encrypted with a data key. Data keys are encrypted with a master key held outside the database. Secrets are decrypted only in memory, never logged, and masked in the UI. Keys can be rotated without downtime.

Managed PostgreSQL and Spaces encrypt data at rest. Database connections use TLS. Spaces buckets are private. Files are served with short-lived signed URLs. Passwords are hashed with Argon2id or bcrypt.

### Audit

Two trails.

**Tenant audit.** Append-only. Who did what, when, from which IP, and the before and after values, for students, fees, payments, receipts, roles, settings, and Google review replies. Financial rows are never deleted. Raw webhook payloads are kept for investigation and reconciliation. Visible to tenant roles that have audit access. A support session appears here under the platform operator’s name, labelled as support.

**Platform audit.** Tenant created, plan changed, status changed, export taken, support session started and ended. Visible only to platform admins.

The prototype’s audit trail (who, when, module, action, detail, filterable by module) is the clickable version of the tenant trail. It has no IP address, no platform trail, and no webhook store.

### Application and network

HTTPS only, with HSTS and secure HTTP-only session cookies. Database and Redis accept connections only from the platform’s private network. Login is rate-limited, with account lockout. Optional OTP two-factor authentication for administrators and accounts staff. Input validation, OWASP Top 10 protections, dependency scanning, and regular security updates. Personal data follows the Digital Personal Data Protection Act, 2023, including retention and support for access and deletion requests.

The prototype compares passwords in the browser against seed data. Forgot-password sets a new password in the tab and sends no email. That is a demonstration of the screens, not production authentication.

### Scale and running the service

- Stateless application instances behind the load balancer. Sessions and caches live in Redis.
- Workers are separate processes. Concurrency is set per queue. PDFs, reports, and bulk messages are isolated so they do not delay payment processing.
- Per-tenant rate limits and job priorities stop one academy’s bulk work delaying another.
- Database connections go through the managed pooler. A standby and a read-only replica for heavy reports can be added as usage grows.
- Redis uses persistence and the `noeviction` policy BullMQ requires, so queued jobs are not dropped.

Monitoring covers external uptime of the web app, API, and webhooks; CPU, memory, disk, database connections, and storage; application errors and logs tagged with tenant and request id; queue depth, failed and stalled jobs; WhatsApp failures and template rejections; Razorpay signature failures and reconciliation exceptions; Google connections that need re-authorisation, API errors, and quota; and success or failure of each backup and restore test.

Development, staging, and production are separate. Staging uses Razorpay test mode and a WhatsApp test number. Builds and deploys are automated. Migrations, including row-level security checks, are reviewed before production. Releases are scheduled outside academy peak hours, with a rollback plan. Planned maintenance is notified in advance.

---

## 10. What the prototype shows today

The app in `front-end` is a responsive progressive web app. Records live in the browser tab and reset on refresh. Any demo account signs in with the password `demo1234`.

| Demo login | Role |
| --- | --- |
| admin@gotechmasters.com | Administrator |
| admissions@gotechmasters.com | Admissions |
| finance@gotechmasters.com | Finance |
| placement@gotechmasters.com | Placement |
| management@gotechmasters.com | Management |
| former@gotechmasters.com | Deactivated. Sign-in is refused. |

It can be clicked through for enquiries, admissions, fee ledgers and refunds, expenses with bill images, internal and consultancy placements, a period dashboard, CSV reports, courses, batches, classes, tests, student attendance, staff profiles and salary, a role matrix, and an audit list. It has colour themes and seeded data so every screen opens with records.

It does not have a server, database, tenant id, real authentication, backups, WhatsApp, Razorpay, GST receipt numbers, a student portal, branches, Google reviews, or a platform admin. Excel export is CSV only. The service worker does not keep academy records.

Default prototype permissions (an administrator can change every role except Administrator):

| Module | Administrator | Admissions | Finance | Placement | Management | Faculty |
| --- | --- | --- | --- | --- | --- | --- |
| Dashboard | write | read | read | read | read | read |
| Enquiries | write | write | read | read | read | read |
| Courses | write | write | read | read | read | read |
| Admissions | write | read | write | read | read | read |
| Expenses | write | none | write | none | read | none |
| Internal placements | write | read | none | write | read | none |
| Consultancy | write | none | write | write | read | none |
| Reports | write | read | write | read | write | none |
| Staff | write | none | none | none | read | none |
| Audit trail | read | none | read | none | read | none |
| CSV export | yes | no | yes | no | yes | no |

Recording a course fee needs write access on Admissions. Consultancy fee entry uses that same rule. Production replaces this matrix with the architecture roles in section 2, still editable per academy, with Administrator locked to full access inside the tenant.

---

## 11. Tech Masters as the first tenant

Tech Masters Software Services Private Limited (https://www.gotechmasters.com/) is the academy the November proposal was written for, and the natural first tenant. Its day-to-day workflow stays: one student record from enquiry to admission, collections, and internal placement; consultancy candidates added without a course admission; expenses with a “debited by” staff member; individual staff logins, deactivation, and an audit trail.

The proposal’s format was a responsive installable web app, with no native apps and no offline data. That still holds. Each academy installs its own copy of the progressive web app, scoped to its host.

What the proposal excluded, and the architecture now includes for the platform: online fee collection, GST receipts, WhatsApp, a student portal, attendance and class notices, and optional Google reviews. Those are product scope. They are not automatically inside the November commercial offer. If Tech Masters is onboarded on that proposal, the written agreement decides which of these modules that tenant receives. Historical Excel import stays a separate estimate after sample files are inspected, for up to about ten years, with cleaning and reconciliation. It is not in the base timeline.

The proposal’s indicative delivery was about 4–5 months from scope sign-off: discovery (2–3 weeks), core build of enquiries, admissions, fees, and expenses (6–8 weeks), placements, dashboard, security, audit, and reports (4–5 weeks), then testing, UAT, training, and go-live (3–4 weeks). That schedule was for one custom build. The platform build order below replaces it for the shared service. Tech Masters data migration, if wanted, is still planned beside that work, not inside it.

Open choices the prototype already made, and that Tech Masters can keep or change at onboarding, are listed in section 13.

---

## 12. Build order

The prototype remains the reference for the academy screens. Production adds accounts, tenancy, queues, and the integrations around them.

1. **Platform and tenant skeleton.** Platform admin login. Create a tenant and its first administrator. Staff sign-in resolves to one tenant and one subdomain. Subscription status is stored and enforced. Active and suspended are enough to prove the gate. PostgreSQL row-level security is in place and tested.

2. **Tenant-scoped academy desk.** Enquiries, admissions, fees, expenses, courses and batches, attendance, placements, consultancy, dashboard, reports, staff, roles, and the tenant audit, all scoped to the signed-in tenant. A second academy cannot see the first. Offline payments, calculated balances, and the one-student record work before Razorpay is connected.

3. **WhatsApp, Razorpay, and GST receipts.** Queued sends, signed webhooks, payment links, portal checkout, receipt PDFs, and nightly reconciliation. Staging uses test keys and a test WhatsApp number.

4. **Plans and limits.** Plan catalog, seat and storage limits, export flag, trial, past due, and cancelled. The tenant administrator can see the current plan and usage.

5. **Operate the service.** Platform counts, support sign-in, both audit trails, per-tenant encrypted exports, and a tested single-tenant restore.

6. **First tenant.** Load Tech Masters on a named subscription. Optional historical import stays a separate estimate.

7. **Google reviews.** After the Google Cloud project is approved, behind the feature flag, on the test Business Profile first.

Before the service is offered to a second academy:

- Two tenants with data in each, and no screen in one shows the other’s students, fees, staff, or audit
- A missing `app.tenant_id` returns no tenant rows
- A platform admin can create, suspend, and restore a tenant, and each action is in the platform audit
- A suspended academy cannot record a payment or a new enquiry
- A plan’s staff-seat limit blocks another active login
- A support sign-in is visible in the tenant audit
- Cancelling a tenant produces an export of that tenant only
- A repeated Razorpay webhook does not create a second receipt
- A WhatsApp retry does not send a second message

Academy modules are accepted the way the proposal described for its scope, and the way section 4 describes for the wider product: one student record, calculated balances, period reports, role permissions, and an audit trail that includes fee corrections. Online payments are accepted when the webhook, not the browser redirect, is what posts the ledger.

---

## 13. Confirm with each academy

Assumptions already in the architecture:

- The academy provides, or creates with Jacob Indian, its own Meta Business account, WhatsApp Business Account, and a phone number not already used on the WhatsApp app.
- The academy provides its own Razorpay account with KYC completed and live mode on.
- WhatsApp and Razorpay charges are outside the platform subscription unless agreed otherwise.
- GST rate, SAC code, and receipt format are confirmed by the academy’s accountant.
- For Google reviews, the academy connects the Google account that manages its Business Profile, and locations are verified on Google.
- Data is hosted in India (DigitalOcean BLR1).

| # | Item | Why it matters | Default until the academy says otherwise |
| --- | --- | --- | --- |
| 1 | Number of branches, and whether any branch has its own GSTIN | Receipt series, GST reports, branch access | One branch. One GSTIN. |
| 2 | Receipt document type, numbering format, and whether an existing series continues | GST compliance | Consecutive numbers per GSTIN and financial year. Exact format from the accountant. |
| 3 | Reminder days, late fees, and partial payments | Fee jobs and ledger | Partial payments off. Reminder days set at onboarding. |
| 4 | WhatsApp template wording and languages | Submission to Meta | The five templates in section 6. Language list from the academy. |
| 5 | How existing WhatsApp consent was captured, and wording on new forms | Opt-in records and DPDP | No send without a stored opt-in. |
| 6 | Placement fee model and when it is due | Placement receipts | Collected on the same ledger as course fees once the model is chosen. |
| 7 | Spreadsheet migration and cut-over date | Opening balances | None, until a named tenant is estimated. |
| 8 | Subdomain, and whether the portal needs a custom domain | DNS and TLS | `<academy>.rhoku.com`. Custom domain later. |
| 9 | Accounting software (for example Tally) and whether an export is required | Report formats | CSV for authorised roles when the plan allows it. |
| 10 | Recovery point, recovery time, support hours, maintenance window | Service terms and backup schedule | Platform backup policy in section 3. Targets written into the agreement. |
| 11 | Google reviews: wanted or not, how many locations, which Google account, who may reply | Connection, permissions, approval | Off. Early access only after the academy asks. |
| 12 | Enquiry statuses, follow-up versus next-action, referral bonus, and “debited by” | Desk defaults | The prototype rules in section 4. |
| 13 | Dashboard dates | Reports | Joining date, placement update, consultancy added date, payment received date. |
| 14 | Whether expenses are in the platform product | The architecture module list does not name them | Kept, from the Tech Masters workflow. |
| 15 | Catalog prices, trial length, grace window, retention after cancel | Subscription | Set before the first public sale. |
| 16 | Whether Tech Masters’ proposal price is a custom subscription on that tenant | First tenant only | Decided in that agreement, not in the catalog. |
| 17 | Support sign-in on every plan, or only when the academy asks | Platform access | Available, always audited, session expires with the support session. |

---

## 14. Outside the product until a later agreement

- Native Android and iOS applications
- Offline use of academy records
- SMS or email as a fallback when WhatsApp fails, unless that academy confirms it
- A learning system or course-content delivery
- Payroll
- Filing GST returns, or a live link to accounting software, beyond an export the academy asks for
- Holding or routing student fee money through Jacob Indian
- Historical Excel import, until it is scoped for a named tenant
- Google reviews as a default module. It stays an optional early-access add-on while the Reviews API is in alpha
