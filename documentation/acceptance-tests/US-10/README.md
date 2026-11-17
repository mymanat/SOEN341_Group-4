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

## AT-N.1: Notify the recruiter of a new application 

**Given** a recruiter with an open posting and a signed-in job seeker who has not applied to it  
**When** the seeker submits an application  
**Then** the recruiter's notification bell lists one unread item titled **New job application**, and applying again does not create a second item.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Sign in as a recruiter and publish a posting, or open an existing open posting. | The posting appears on the recruiter dashboard with status **Open**. | To be recorded | ✅ PASS |
| 2 | Sign in as a job seeker, open that posting, and submit an application. | The application is stored with status **Applied**. HTTP **201**. | To be recorded | ✅ PASS |
| 3 | Sign in as the recruiter and open the notification bell. | One unread item titled **New job application**. The message names the posting. The link goes to `/recruiter/dashboard`. The bell shows 1 unread. | To be recorded | ✅ PASS |
| 4 | As the same seeker, submit the application again. | HTTP **409**. The recruiter still has exactly one new-application notification. | To be recorded | ✅ PASS |

**Evidence**
After a recruiter publishes a posting, the posting appears on the recruiter dashboard with status "open"
<img width="1177" height="497" alt="Capture d’écran, le 2026-11-16 à 20 29 17" src="https://github.com/user-attachments/assets/13af08e5-e311-4156-a22b-86a46a467b08" />

After a job seeker opens that posting and submits an application, he/she gets a confirmation of application, and it is stored with status HTTP 201
<img width="1324" height="438" alt="Capture d’écran, le 2026-11-16 à 20 33 48" src="https://github.com/user-attachments/assets/0fa45d34-a916-44ee-bc1a-dac36f28ee0e" />

The recruiter gets a notification that someone applied to the job posting. The notification names the posting, and the notification box shows 1 unread
<img width="632" height="741" alt="Capture d’écran, le 2026-11-16 à 20 36 16" src="https://github.com/user-attachments/assets/832dce1f-c11e-4b1a-9012-31d44eed8d19" />

The job seeker cannot apply a second time (apply button disabled, error 409 when applying a second time through console). Recruiter does not get another notification
<img width="1332" height="735" alt="Capture d’écran, le 2026-11-16 à 20 42 41" src="https://github.com/user-attachments/assets/52d79f5e-00cf-43f1-a644-bff75acacaff" />


## AT-N.2: Notify the seeker when the application status changes 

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

**Evidence**

The recruiter sees the job seeker's application, showing the applicant, job title, and current status
<img width="612" height="384" alt="Capture d’écran, le 2026-11-16 à 20 45 08" src="https://github.com/user-attachments/assets/09be7114-4623-45f6-9c7b-93d189bda852" />

The recruiter can update the applicant's status to "under review" with HTTP 200. 
<img width="1332" height="673" alt="Capture d’écran, le 2026-11-16 à 20 56 35" src="https://github.com/user-attachments/assets/a07d0b0e-c127-4bc8-bd54-c0630ce1d79d" />

The job seeker gets a notification with the new application status (Under review).
<img width="1335" height="640" alt="Capture d’écran, le 2026-11-16 à 20 57 47" src="https://github.com/user-attachments/assets/2550b8d3-2f3f-45d7-9cdc-85d564ca109a" />

A recruiter trying to update a participant's status with the same previous status shows that it is already up to date. No new notifications are generated for the job seeker
<img width="630" height="732" alt="Capture d’écran, le 2026-11-16 à 20 59 31" src="https://github.com/user-attachments/assets/a758a7d4-4601-4d46-9951-b2160d581542" />
<img width="639" height="744" alt="Capture d’écran, le 2026-11-16 à 21 00 59" src="https://github.com/user-attachments/assets/34a7d841-4bde-423b-8030-54c050435af7" />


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

**Evidence**
The recruiter books an interview. Time and date shows up on the job posting.
<img width="617" height="493" alt="Capture d’écran, le 2026-11-16 à 21 06 32" src="https://github.com/user-attachments/assets/78e59f30-4364-4924-b049-0a9a187ea6ea" />

The seeker's notification box displays an interview notification, with date and time.
<img width="621" height="720" alt="Capture d’écran, le 2026-11-16 à 21 07 54" src="https://github.com/user-attachments/assets/655897e7-f5aa-4bc1-af2a-e2cd875111da" />


## AT-N.4: Remind a seeker during the 48 hours before a saved job's deadline 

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

**Evidence**

Once a recruiter sets a deadline, it shows up on the recruiter dashboard
<img width="610" height="489" alt="Capture d’écran, le 2026-11-16 à 21 09 23" src="https://github.com/user-attachments/assets/b141c431-8268-47ca-9c3a-641ee1de43e5" />

A job seeker that has saved a job which has a deadline under 48 hours receives a warning notification
<img width="624" height="725" alt="Capture d’écran, le 2026-11-16 à 21 10 20" src="https://github.com/user-attachments/assets/40d3e184-4832-407f-9357-235e0ce60713" />

Button "save job" turns to "unsave" once a job seeker has saved it
<img width="605" height="728" alt="Capture d’écran, le 2026-11-16 à 21 11 36" src="https://github.com/user-attachments/assets/de0af368-e70b-4882-b76b-3160f3cb4bc7" />

## AT-N.5: Keep read notifications in the inbox and show only the owner's items 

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

**Evidence**

Notification shows new notifications in bold, and read ones in normal text
<img width="614" height="744" alt="Capture d’écran, le 2026-11-16 à 21 12 25" src="https://github.com/user-attachments/assets/00ccb7b8-52bd-4fee-b210-c77d18a62980" />

 Notifications are all turned into normal text once "Mark all read" has been pressed. The unread notification count is gone.
<img width="633" height="749" alt="Capture d’écran, le 2026-11-16 à 21 13 54" src="https://github.com/user-attachments/assets/7447a27e-05f2-4649-ba48-a5eb38b6356d" />

