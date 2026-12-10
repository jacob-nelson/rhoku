# Clickable prototype vs Tech Masters proposal

Comparison of what the clickable prototype in `front-end` does today, against [tech-masters-software-proposal.pdf](tech-masters-software-proposal.pdf) (Academy Management System, 7 November 2026, prepared for Tech Masters Software Services Private Limited).

The prototype is a responsive progressive web app you can click through in the browser. Records live in the tab and reset on refresh. Sign in with any demo account using the password `demo1234`. It shows the agreed workflow. It is not the production system: there is no server, database, hosting, backup, or real authentication.

| Demo login | Role |
| --- | --- |
| admin@gotechmasters.com | Administrator |
| admissions@gotechmasters.com | Admissions |
| finance@gotechmasters.com | Finance |
| placement@gotechmasters.com | Placement |
| management@gotechmasters.com | Management |
| former@gotechmasters.com | Deactivated (sign-in is refused) |

---

## How to read the status

| Status | Meaning |
| --- | --- |
| **In the prototype** | The screen and the workflow exist and can be clicked through with seeded data. |
| **Assumed in the prototype** | The proposal left this open. The prototype picks one working rule so the screen can be demonstrated. |
| **Beyond the proposal** | Built in the prototype, and listed as out of scope in the proposal unless separately agreed. |
| **Not in the prototype** | In the proposal as production, commercial, or operational work. A clickable prototype does not include it. |

---

## Proposal modules

### 1. Enquiry management — in the prototype

Proposal: search; enquiry date; student name; contact number; group-addition status; source; course; status; remarks; follow-up and next-action dates.

The enquiry register searches by student, phone, course, or status, and filters by status and course. A new enquiry records:

- Enquiry date, student name, 10-digit mobile, email
- Group added (yes or no)
- Source: Walk-in, Website, Referral, Instagram, Google, WhatsApp
- Course, chosen from the course catalogue
- Status: New, Contacted, Follow-up, Interested, Joined, Not interested, Closed
- Remarks
- Follow-up date, next-action date, and a short next-action note

Follow-up date and next-action date are separate fields. The dashboard lists open enquiries whose follow-up date is today or earlier. Marking an enquiry **Joined** creates the admission from the same record and clears the follow-up fields. The enquiry page links through to that admission, and to the placement when one was opened.

**Assumed in the prototype.** Status list and the split between follow-up date and next-action date were left open in the proposal. Email is collected as well, because placements share it from the student record.

### 2. Admissions and collections — in the prototype

Proposal: a Joined enquiry becomes a collection record without re-entry. Student, batch, source, referral bonus, agreed course fee. Instalments with amount and date (four is usual, not a hard limit). Paid total and balance calculated automatically. Collection reports by day, week, month, and custom range. Payments are entered by staff. No payment gateway.

Joining from an enquiry copies the student, source, and course, then asks for joining date, batch, agreed fee, referral bonus, and referrer name. A direct **New admission** path also exists: it creates the enquiry and the admission together, and asks for a fuller student profile (photo, date of birth, gender, blood group, qualification, address, parent, emergency contact, optional other contact) and one or more batches.

Fees:

- Agreed fee, fee plan name, and a percentage schedule with due dates
- Any number of payments and refunds (cash, UPI, bank transfer, card), each with date, who received it, and a note
- Paid total and balance update from those entries
- A payment cannot exceed the balance; a refund cannot exceed what has been collected
- Schedule parts show paid, due soon, or overdue
- Corrections stay in the ledger and in the audit trail

**Assumed in the prototype.** Referral bonus is a rupee amount plus the referrer’s name. Refunds are a ledger line that reduces the paid total. Fee plans (for example four instalments as percentages) live on the course and are applied when the student joins.

### 3. Expenses — in the prototype

Proposal: date, purpose, amount, and “Debited By”.

The expense list filters by today, this week, this month, all dates, or a custom range, and shows a period total. A new expense records date, purpose, amount, the staff member who debited it, an optional invoice number, notes, and up to five bill images.

**Assumed in the prototype.** “Debited by” is the staff member who approved or paid the expense. Invoice number, notes, and bill attachments are extra fields on the same screen.

### 4. Internal placements — in the prototype

Proposal: students who joined a Testing course become eligible automatically. Name, contact, and email come from the student record. Staff enter mock-interview rank, company, and salary.

Joining a course flagged “open an internal placement” (Software Testing in the seed data) creates a placement with status Eligible and rank Unranked. Name, phone, and email are read from the enquiry. Staff then set:

- Mock rank: P1, P2, P3, P4, Unranked
- Company, salary, notes, update date
- Status: Eligible, In process, Offered, Joined company, On hold

**Assumed in the prototype.** Eligibility follows a flag on the course, so a future course can open placements the same way. Status, notes, and update date sit alongside the fields the proposal named.

### 5. Consultancy placements — in the prototype

Proposal: external candidates, placement progress, and fee collections, added directly, with no course admission. Notifications are excluded unless agreed.

Staff add a candidate with name, contact, email, progress, company, salary, agreed fee, date added, and notes. Progress is Sourced, Screening, Interview, Offered, Placed, or Dropped. Fee collections use the same payment and refund ledger as course fees. The candidate is not linked to an admission. There is no SMS, WhatsApp, email, or other notification.

### 6. Dashboard — in the prototype

Proposal: admissions (Joined), internal placements, consultancy placements, and payments received, with daily, weekly, and monthly filters.

The dashboard filters by today, this week, this month, all dates, or a custom range.

| Card | Date used |
| --- | --- |
| Admissions | Joining date |
| Internal placements | Last update date |
| Consultancy | Date the candidate was added |
| Payments received | Date the money was received (course fees and consultancy fees; refunds reduce the total) |

Also shown: open enquiries, outstanding course-fee balance, expenses in the period, follow-ups due, and the payments in the period.

**Assumed in the prototype.** Those date definitions were left open in the proposal. The screen states them in the page description.

### Reports — in the prototype

Proposal: daily, weekly, monthly, and custom-date views of collections, admissions, and placements. CSV or Excel export for authorised roles only.

Reports has three tabs — collections, admissions, and placements — with the same period filter. Collections include course fees and consultancy fees. Export is CSV, and only for roles that have export permission. The default export roles are Administrator, Finance, and Management. An administrator can change that on the roles screen.

Excel export is not in the prototype. The file is CSV.

### Single student record — in the prototype

An enquiry, its admission, fee ledger, attendance, tests, and internal placement share one student. Marking Joined does not ask for the name, phone, email, source, or course again. Consultancy candidates stay separate, as the proposal describes.

---

## Access, security, and backups

| Proposal item | In the prototype |
| --- | --- |
| Individual staff login | Yes. Each person has an email and password. Demo password is `demo1234`. |
| Password reset | Yes, as a clickable flow. Forgot password asks for the staff email, then sets a new password in this tab. No email is sent. |
| Deactivate a leaver | Yes. An inactive login cannot sign in. `former@gotechmasters.com` demonstrates this. An administrator can restore it. |
| Roles | Administrator, Admissions, Finance, Placement, Management, plus **Faculty** (beyond the five roles named in the proposal). |
| Role permissions | A matrix of none / read / write per module. Administrator is locked to full access. Other roles can be edited and saved. Changes are audited. |
| Audit trail | Who, when, module, action, and detail, including fee corrections, password changes, and permission changes. Filterable by module. |
| Exports limited by role | Yes, for CSV. |
| Production security practices | Not in the prototype. Passwords are compared in the browser against seed data. |
| Off-server backups (DigitalOcean Spaces, daily database and weekly full backup, 30-day retention, encryption, restore tests) | Not in the prototype. Nothing is stored on a server. |

Default access (an administrator can change every role except Administrator):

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

Recording a fee needs write access on Admissions (Administrator and Finance by default). Consultancy fee entry uses that same rule.

---

## Format

| Proposal | Prototype |
| --- | --- |
| Responsive web app for desktop and mobile | Yes. Sidebar on desktop, a menu sheet on small screens. |
| Installable progressive web app | Yes. A web app manifest and a small service worker keep an install prompt available. |
| Native Android and iOS apps | Not included. |
| Offline use | Not included. The service worker does not keep academy records. Refresh clears them. |
| Push notifications | Not included. |

---

## Beyond the proposal

Section 9 of the proposal excludes a learning system, course content, attendance, and payroll unless they are agreed separately. The prototype includes clickable versions of those, plus a course catalogue the proposal does not list as its own module.

### Courses

Catalogue of offerings: name, duration, fee, summary, and whether joining opens an internal placement. From a course:

- **Fee plans** — named plans made of percentage parts and due dates (the usual four instalments is one plan, not a hard limit)
- **Syllabus** — topics and hours
- **Batches** — name, start, end, and assigned staff
- **Classes** — dated slots with start, end, and topic
- **Tests** — scheduled or cancelled tests for a batch, with a conductor, maximum marks, and per-student marks, absence, and remarks

### Student attendance and tests

Each admission has Attendance (present, absent, late, with date, batch, and a note) and Tests (results for tests that include that student). Status on the admission can be set to Active, Completed, or Discontinued, with a date and reason when discontinued. A student can be assigned to more than one batch.

### Staff beyond login

The proposal’s staff scope is login, reset, deactivation, and roles. The prototype also has:

- Staff dashboard for today, this week, this month, and this year: who is in, late, absent, or not marked, plus tests they conducted
- Onboarding: photo, contact, gender, blood group, qualifications, address, teaching or non-teaching, role, joining date
- Profile, bank account, salary revisions, and salary transfers (date, period, amount, mode, reference)
- Staff attendance history

### Also in the prototype, not named as a proposal module

- Colour themes (`COLOR_THEME` in `.env.local`)
- Seeded sample students, fees, expenses, placements, and consultancy candidates so every screen opens with data

---

## In the proposal, not in the prototype

These are production, commercial, or data-migration items. The clickable prototype does not implement them.

| Proposal section | What it covers |
| --- | --- |
| Questionnaire and commercial terms | INR 2,00,000 setup, INR 25,000 per month for 24 months, GST excluded, payment schedule (40% / 30% / 30%), support hours, hosting allowances, staff-account allowance, renewal, exit, and intellectual property. All marked “to be agreed”. |
| Hosting and backups | DigitalOcean Spaces in Bangalore, daily database backup, weekly full backup, about 30 days retention, encryption, restore tests, cost already inside the monthly fee. |
| Timeline | About 4–5 months: discovery, core build, placements and reporting, then testing, UAT, training, and go-live. |
| Historical Excel migration | Optional, quoted after sample files are inspected. Up to about 10 years, with cleaning and reconciliation. Excluded from the base price. |
| Production security | Practices appropriate for a live business application. The prototype only simulates login. |
| Excel export | Proposal allows CSV or Excel. The prototype exports CSV. |
| Accounting, GST, or other statutory integration | Excluded in the proposal, and absent here. |
| SMS, WhatsApp, email, and other notifications | Excluded in the proposal, and absent here. |
| Online payment gateway | Excluded in the proposal. Staff type payments in both the proposal and the prototype. |

---

## Open decisions in the proposal, and what the prototype uses

| Open item in the proposal | What you can click today |
| --- | --- |
| Exact enquiry fields and statuses | Fields and statuses listed under Enquiry management above. |
| Follow-up date vs next-action date | Both are stored. Follow-up date drives the “due” list. Next-action date has its own column and a short note. |
| Referral bonus rules | Amount in rupees. If the amount is above zero, the referrer’s name is required. |
| Meaning of “Debited by” | Staff member who approved or paid the expense. |
| Financial corrections and refunds | A refund line reduces the paid total. It cannot exceed the amount collected. The original payment stays in the list and in the audit trail. |
| Final internal placement fields | Rank, company, salary, status, update date, notes. Name, phone, and email stay on the student. |
| Dates used on the dashboard and reports | Joining date, placement update date, consultancy added date, and payment received date, as in the dashboard table above. |
| Role–permission matrix | Defaults in the access table above. Editable for every role except Administrator. Faculty is an extra role. |
| Hosting, backup retention, restore tests | Not represented in the prototype. |
| Commercial terms in section 5 | Not represented in the prototype. |
