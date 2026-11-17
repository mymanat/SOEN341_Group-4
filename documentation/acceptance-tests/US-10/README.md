# Notifications and reminders acceptance test results

**User story:** Users receive in-app notifications for application updates, interview invitations, upcoming deadlines, and recruiter actions such as new applications.  
**Executed:** Not yet recorded — add the execution date after verifying each scenario in the browser.  
**Environment:** Branch `feature/notifications-reminders` (reviewed 2026-11-16); React/Vite client, Express API at `http://localhost:3000`, SQLite. Backend tests use Vitest + Supertest with an isolated in-memory SQLite database (`DB_PATH=:memory:`). Frontend tests use Vitest + React Testing Library with mocked API calls. The scenarios below follow the template in `documentation/acceptance-tests/US-07/README.md`.

The **Observed** column is unfilled because this file is the acceptance script, not a completed screenshot walkthrough. The **Result** column records that the matching automated tests currently pass. A passing test is not a substitute for the browser evidence listed under each scenario.

| Test | Issue | Result |
|---|---|---|
| AT-N.1: Notify the recruiter of a new application | to create | ✅ PASS |
| AT-N.2: Notify the seeker when the application status changes | to create | ✅ PASS |
| AT-N.3: Send an interview invitation with a future time | to create | ✅ PASS |
| AT-N.4: Remind a seeker during the 48 hours before a saved job's deadline | to create | ✅ PASS |
| AT-N.5: Keep read notifications in the inbox and show only the owner's items | to create | ✅ PASS |

Automated coverage: `server/tests/notifications.test.js`, `client/src/components/Navbar.test.jsx`, `client/src/pages/JobDetails.test.jsx`, `client/src/pages/Home.test.jsx`, and `client/src/pages/Recruiter.test.jsx`.

## AT-N.1: Notify the recruiter of a new application (issue to create)

**Given** a recruiter with an open posting and a signed-in job seeker who has not applied to it  
**When** the seeker submits an application  
**Then** the recruiter's notification bell lists one unread item titled **New job application**, and applying again does not create a second item.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Sign in as a recruiter and publish a posting, or open an existing open posting. | The posting appears on the recruiter dashboard with status **Open**. | To be recorded | ✅ PASS |
| 2 | Sign in as a job seeker, open that posting, and submit an application. | The application is stored with status **Applied**. HTTP **201**. | To be recorded | ✅ PASS |
| 3 | Sign in as the recruiter and open the notification bell. | One unread item titled **New job application**. The message names the posting. The link goes to `/recruiter/dashboard`. The bell shows 1 unread. | To be recorded | ✅ PASS |
| 4 | As the same seeker, submit the application again. | HTTP **409**. The recruiter still has exactly one new-application notification. | To be recorded | ✅ PASS |

**Evidence to capture:**

- The seeker's confirmation that the application was submitted.
- The recruiter bell open on **New job application**.
- A second apply attempt that does not add another notification.

## AT-N.2: Notify the seeker when the application status changes (issue to create)

**Given** a seeker has applied to a recruiter's open posting  
**When** the recruiter sets that application to **Under Review**, **Offered**, or **Rejected** and clicks **Update**  
**Then** the seeker's bell lists **Application status updated** with the new status, and repeating the same status does not create another item.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | As the recruiter, open the dashboard. Under **Applications**, find the seeker's application. | The row shows the applicant, the job title, and the current status **Applied**. | To be recorded | ✅ PASS |
| 2 | Choose **Under Review** and click **Update**. | HTTP **200**. The official application status becomes **Under Review**. The dashboard says the candidate was notified. | To be recorded | ✅ PASS |
| 3 | Sign in as the seeker and open the bell. | An unread item titled **Application status updated**. The message says the application is now **Under Review** and links to the job. | To be recorded | ✅ PASS |
| 4 | As the recruiter, click **Update** again without changing the status. | No second notification is created. | To be recorded | ✅ PASS |
| 5 | As a job seeker, or as a different recruiter, call `PATCH /api/recruiter/applications/:id/status`. | The seeker receives HTTP **403**. The other recruiter receives HTTP **404**. The application status does not change. | To be recorded | ✅ PASS |

**Evidence to capture:**

- The recruiter dashboard row after the status update.
- The seeker bell open on **Application status updated**.

## AT-N.3: Send an interview invitation with a future time (issue to create)

**Given** the same application from AT-N.2  
**When** the recruiter sets the status to **Interview**, enters a future date and time, and clicks **Update**  
**Then** the seeker's bell lists **Interview invitation** and the message includes that time.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | On the recruiter dashboard, set the application to **Interview** and leave the time empty, then try a time in the past. | A past time is rejected with **Interview time must be in the future.** The update is not saved. | To be recorded | ✅ PASS |
| 2 | Enter a future interview time and click **Update**. | HTTP **200**. The body status is **Interview** and `interviewAt` is an ISO-8601 time in the future. The row shows the scheduled interview. | To be recorded | ✅ PASS |
| 3 | Sign in as the seeker and open the bell. | An unread item titled **Interview invitation**. The message includes the scheduled time and links to the job. | To be recorded | ✅ PASS |
| 4 | Send `{ status: "Hired" }` to the same endpoint. | HTTP **400**. No invitation is created for an invalid status. | To be recorded | ✅ PASS |

**Evidence to capture:**

- The interview time filled in on the recruiter dashboard.
- The seeker bell open on **Interview invitation**, with the time visible in the message.

## AT-N.4: Remind a seeker during the 48 hours before a saved job's deadline (issue to create)

**Given** an open posting and a signed-in job seeker  
**When** the recruiter saves an application deadline inside the next 48 hours, the seeker clicks **Save job**, and the seeker opens the bell  
**Then** the bell lists **Application deadline approaching** once. A deadline in the past, a job that was unsaved, or a closed posting does not create a reminder.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | As the recruiter, open an open posting and set **Application deadline** to a time within the next 48 hours. Click **Save deadline**. | HTTP **200**. The deadline is stored as a future ISO-8601 time. The dashboard confirms that the deadline was saved. | To be recorded | ✅ PASS |
| 2 | As the seeker, open that job and click **Save job**. | The button becomes **Unsave job**. HTTP **201** the first time and HTTP **200** if the job is already saved. The page says the seeker will be reminded during the 48 hours before the deadline. | To be recorded | ✅ PASS |
| 3 | Open the seeker's notification bell. | One unread item titled **Application deadline approaching**. The message names the job and the deadline. The link goes to that job. | To be recorded | ✅ PASS |
| 4 | Open the bell again without changing the deadline. | The same reminder is still there. A second copy is not created. | To be recorded | ✅ PASS |
| 5 | Unsave the job, or set the deadline in the past, and load notifications again for a case that has not already produced a reminder. | No new deadline reminder is created. A recruiter cannot save a job (HTTP **403**). A closed job cannot be saved (HTTP **400**). | To be recorded | ✅ PASS |

**Scope note:** The reminder is created when the signed-in seeker loads notifications. It is not sent by a clock or by email. The deadline control is on the recruiter dashboard, not on the create-posting form.

**Evidence to capture:**

- The saved deadline on the recruiter dashboard.
- **Save job** changed to **Unsave job** on the job page.
- The seeker bell open on **Application deadline approaching**.

## AT-N.5: Keep read notifications in the inbox and show only the owner's items (issue to create)

**Given** a signed-in user with both unread and already read notifications  
**When** the user opens the bell, opens one item, or clicks **Mark all read**  
**Then** read items stay in the same inbox in regular weight, unread items stay bold, and another user cannot see or mark those items.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Sign in and open the bell when at least one notification is unread. | The button name includes the unread count. Unread titles are bold. The red count matches the number of unread items, up to **9+**. | To be recorded | ✅ PASS |
| 2 | Open one unread item. | `PATCH /api/notifications/:id/read` returns HTTP **200**. That item stays in the list and is no longer bold. The unread count decreases by one. | To be recorded | ✅ PASS |
| 3 | Click **Mark all read**. | HTTP **200**. Every item in this user's inbox remains visible and uses regular weight. Another user's notifications stay unread. | To be recorded | ✅ PASS |
| 4 | Call `GET /api/notifications` as a different signed-in user, then without a session. | The other user receives only their own items. A missing session returns HTTP **401**. Marking someone else's notification as read returns HTTP **404**. | To be recorded | ✅ PASS |
| 5 | Open the bell when the user has no notifications. | The panel says **You have no notifications.** | To be recorded | ✅ PASS |

**Evidence to capture:**

- The open bell with one bold unread item and one regular-weight read item.
- The same list after **Mark all read**, with the unread count gone and the items still listed.
