# Academy desk — multi-tenant SaaS plan

Plan for turning the Academy Management System into a subscription product used by many academies, with a platform admin who runs the service.

Source of the tenant product: [tech-masters-software-proposal.pdf](tech-masters-software-proposal.pdf) (7 November 2026, prepared for Tech Masters Software Services Private Limited). The clickable prototype in `front-end` is the current single-academy walkthrough of that scope. This plan does not replace that proposal as a customer agreement. It is the product plan for how the same academy desk is built and sold.

## What changes from the proposal

The proposal describes one internal application for one academy. Staff of Tech Masters sign in, and every enquiry, admission, fee, expense, and placement belongs to that academy. The commercial terms recover a custom build: a one-time setup fee plus a 24-month subscription that includes hosting, backups, and support.

This plan keeps that academy workflow and changes who the software is for.

| | Proposal | This plan |
| --- | --- | --- |
| Customer | Tech Masters only | Any academy that subscribes |
| Data | One academy in one system | One academy per tenant, isolated from the others |
| Who runs the service | The vendor, for that one deployment | A platform admin, over a shared service |
| Subscription | The fee Tech Masters pays for its custom system | A plan each academy subscribes to |
| First academy | The whole product | The first tenant |

Tech Masters can still be the first tenant. Its enquiry, admission, fee, expense, placement, and consultancy workflow stays the tenant product.

## Who uses it

Two separate kinds of account. A platform login is never a staff role inside an academy.

**Platform admin.** Works for the operator of the service. Creates academies, assigns plans, watches subscription status, and supports a tenant when asked. Does not appear in an academy’s staff list.

**Tenant staff.** Work for one academy. The proposal roles stay inside the tenant: Administrator, Admissions, Finance, Placement, and Management. The tenant Administrator runs that academy (staff, roles, settings). They cannot see another academy and cannot change the platform plan catalog.

A person who works at two academies has two staff logins. Email is unique inside a tenant, and may be reused in another tenant.

## Tenancy

Every academy record belongs to one tenant: courses, batches, enquiries, admissions, fee lines, expenses, placements, consultancy candidates, staff, permissions, and the tenant audit trail.

Rules:

- A request is always for one tenant, taken from the signed-in staff member.
- Lists, search, reports, exports, and the dashboard read that tenant only.
- Ids are unique inside the tenant. They do not need to be unique across the platform.
- A staff member deactivated in one academy can still be active in another.
- Deleting or exporting a tenant touches that tenant’s records only.

The prototype’s in-memory store is one academy with no tenant id. Production adds a tenant on every academy table and refuses a query that has no tenant.

Suggested address: `https://{academy-slug}.…` for the academy desk, and a separate platform host for the platform admin. The installable PWA stays as in the proposal (browser app, no native iOS or Android). Each academy installs its own copy, scoped to its host.

## Subscription

An academy pays the platform to use the desk. That subscription is separate from the fees an academy collects from students.

Student and consultancy fees stay as in the proposal: staff type them in. There is no payment gateway on those collections.

The academy’s own subscription is the SaaS billing relationship. The platform records the plan, the term, and the status. Collecting that subscription (invoice, or a billing provider later) is platform work. It is not part of the enquiry-to-fee workflow.

### Plan catalog

Platform admin maintains the plans. A plan states:

- Which tenant modules are included
- How many active staff logins are included
- Storage included for bill images and photos
- Whether CSV export is available
- The price and billing period

The proposal’s figures (INR 2,00,000 setup and INR 25,000 per month for 24 months, excluding GST) were the price of one dedicated build for Tech Masters. They are not automatically the price of every tenant. If that agreement is signed, Tech Masters is onboarded on those terms as a named subscription. Other academies take a plan from the catalog. Prices in the catalog are set before the first public sale.

### Subscription status

| Status | What the academy can do |
| --- | --- |
| Trial | Full access to the modules on the plan, until the trial end date |
| Active | Full access. The subscription is paid for the current period |
| Past due | Access continues through a grace window the platform sets. Platform admin sees the academy as past due |
| Suspended | Staff cannot change records. The tenant Administrator can sign in to view the subscription and export data |
| Cancelled | Sign-in stops after the notice period. The tenant export remains available to the platform admin for the retention window, then the tenant data is removed |

Platform admin can move a tenant between these states and can extend a grace window. Every change is written to the platform audit trail.

Hitting a plan limit (staff seats or storage) blocks the next create. Existing records stay. The tenant Administrator sees which limit was reached.

### What a subscription includes

Carried from the proposal’s monthly subscription, now as the platform’s duty to every active tenant:

- Hosting of the shared application
- Off-server backups of tenant data, encrypted, retained on the schedule agreed for the service (the proposal suggested daily database and weekly full backups, about 30 days, in a separate object store)
- Restore of a tenant from backup, tested on a schedule the operator sets
- Support as defined on the plan

Exit, in line with the proposal’s open commercial terms: on cancellation the tenant Administrator, or the platform admin acting for them, can export that tenant’s data.

## Tenant product

These modules are the academy desk from section 3 of the proposal. Each one is stored and shown per tenant. The prototype already walks through them for a single academy; the work here is to scope them to the signed-in tenant and to enforce the plan.

| Module | From the proposal | Plan gate |
| --- | --- | --- |
| Enquiries | Search, enquiry date, name, contact, group added, source, course, status, remarks, follow-up date, next-action date | Included on the base plan |
| Admissions and collections | Joined enquiry becomes the admission without re-entry. Batch, source, referral bonus, agreed fee. Instalments with no hard cap. Paid total and balance calculated. Manual payments | Included on the base plan |
| Expenses | Date, purpose, amount, debited by | Included on the base plan |
| Internal placements | Joining a placement course opens a placement. Name, contact, and email come from the student. Staff set rank, company, and salary | Included when the plan allows placements |
| Consultancy | External candidates, progress, and fee collections, added without a course admission | Included when the plan allows consultancy |
| Dashboard | Admissions, internal placements, consultancy, and payments received, by day, week, month, or a custom range | Follows the modules on the plan |
| Reports | Collections, admissions, and placements for the same periods. CSV export for roles the tenant allows | Export only if the plan includes it, and only for roles the tenant Administrator has marked |
| Staff access | One login per person, password reset, deactivation | Seat count comes from the plan |
| Audit trail | Who changed what, including fee corrections, inside that academy | Included on the base plan |

Still one student record inside the tenant: enquiry, admission, collections, and internal placement share it. Consultancy candidates stay outside that record, as the proposal says.

Date rules the prototype already uses, until an academy needs different ones:

- Admissions use the joining date
- Internal placements use the last update
- Consultancy uses the date the candidate was added
- Payments use the date the money was received

Assumptions the prototype made, kept as the default tenant behaviour and still adjustable per academy later:

- Enquiry statuses: New, Contacted, Follow-up, Interested, Joined, Not interested, Closed
- Follow-up date drives the due list. Next-action date is a separate date plus a short note
- Referral bonus is an amount; a referrer name is required when the amount is above zero
- “Debited by” is the staff member who approved or paid the expense
- A refund is a ledger line. It cannot exceed the amount collected. The original payment stays in the ledger and in the audit trail

## Platform admin

A separate application area, signed in with a platform account.

The platform admin can:

- Create an academy: name, slug, first tenant Administrator, plan, and trial or start date
- Open the academy list and see status, plan, staff seats in use, and storage in use
- Change plan, status, trial end, and grace
- Suspend and restore an academy
- Reset the tenant Administrator’s access when that academy asks
- Read platform-level counts (academies by status, subscriptions due, seats, storage). Student names and fee lines are not on this screen
- Enter an academy as that tenant’s Administrator when support requires it. The session is marked as platform support, expires with the support session, and is written to both audit trails
- Edit the plan catalog
- Read the platform audit trail: tenant lifecycle, plan changes, billing status, and support sign-ins

The platform admin does not post student fees, edit enquiries, or change an academy’s role matrix except by entering that academy through the support session above.

## Access and audit

Two audit trails.

**Tenant audit.** The proposal’s trail: staff of that academy, fee corrections included. Visible to tenant roles that have audit access. A support session appears here under the platform operator’s name, labelled as support.

**Platform audit.** Tenant created, plan changed, status changed, export taken, support session started and ended. Visible only to platform admins.

Tenant roles and the none / read / write matrix stay inside the academy. The prototype’s extra Faculty role is not part of the proposal and is not on the base plan.

Exports follow the proposal: CSV for authorised tenant roles, and only when the plan allows export. Excel can be added later. The file contains that tenant only.

Password reset and deactivation stay as in the proposal, implemented per tenant. A deactivated staff login cannot sign in to that academy.

## Production duties carried from the proposal

These stay in the plan as the operator’s job, now for the shared service rather than one server:

- Security practices fit for a production business application
- Backups stored away from the live application, encrypted, access limited to the backup store
- A tested restore path
- Individual staff passwords, not a shared academy password
- No native mobile apps, no offline academy data, and no SMS, WhatsApp, or email notifications, unless a later plan adds them

The proposal left hosting region, backup retention, restore-test frequency, support hours, and staff-account allowance to be agreed. On the SaaS those become service settings: one backup policy for the platform, and seat allowance per plan.

## Explicitly outside this plan

Carried from section 9 of the proposal, for every tenant:

- A payment gateway for student or consultancy fees
- Accounting software, GST filing, or other statutory integration
- An LMS, course-content delivery, attendance, and payroll as part of the base product
- Messaging and push notifications
- Native Android and iOS apps
- Historical Excel import, until a migration is scoped for a named tenant
- Features beyond the signed-off tenant modules

The clickable prototype also contains courses, batches, classes, syllabus, tests, student attendance, and staff salary. Those screens are useful reference. They are not in the proposal’s base scope, so they are not in the first SaaS release. A later plan can offer them as optional modules.

## Build order

The prototype remains the reference for the academy screens. The SaaS work adds accounts, tenancy, and subscription around them.

**1. Platform and tenant skeleton.** Platform admin login. Create a tenant and its first Administrator. Staff sign-in resolves to one tenant. Subscription status is stored and enforced (active and suspended are enough to prove the gate).

**2. Tenant-scoped academy desk.** Move enquiries, admissions, fees, expenses, placements, consultancy, dashboard, reports, staff, roles, and the tenant audit onto the tenant. Confirm a second academy cannot see the first.

**3. Plans and limits.** Plan catalog, seat and storage limits, export flag, trial, past due, and cancelled. Tenant Administrator can see the current plan and usage.

**4. Operate the service.** Platform counts, support sign-in, both audit trails, backups, and a tenant export.

**5. First tenant.** Load Tech Masters onto a named subscription. Optional historical import stays a separate estimate, as in section 7 of the proposal.

## Acceptance

The academy modules are accepted the way the proposal describes: each phase is reviewed, and the tenant workflow matches the signed-off scope (one student record, manual payments, calculated balances, period reports, role permissions, audit).

In addition, before the service is offered to a second academy:

- Two tenants with data in each, and no screen in one shows the other’s students, fees, staff, or audit
- A platform admin can create, suspend, and restore a tenant, and each action is in the platform audit
- A suspended academy cannot record a payment or a new enquiry
- A plan’s staff-seat limit blocks another active login
- A support sign-in is visible in the tenant audit
- Cancelling a tenant produces an export of that tenant only

## Open points

- Catalog prices, trial length, grace window, and retention after cancel
- Whether Tech Masters’ proposal price is attached to that tenant as a custom subscription
- Subdomain per academy, or a shared host with the academy chosen after sign-in
- Whether support sign-in is available on every plan or only when the academy requests it
- Backup retention and restore-test frequency for the shared service
- Which proposal defaults (statuses, referral bonus, debited by, refunds, dashboard dates) an academy may rename later
