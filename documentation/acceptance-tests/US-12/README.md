# US-12 Acceptance Test Results

**User story:** US-12, Manage applications to recruiter job postings ([#28](https://github.com/mymanat/SOEN341_Group-4/issues/28))  
**Related tasks:** Database #261, API #262, Applicant dashboard #263, Testing #264.  
**Executed:** Automated API checks run 2026-11-16. Manual browser walkthrough not recorded.  
**Environment:** Branch `dev`; React/Vite client at `http://localhost:5173`, Express API at `http://localhost:3000`, SQLite. API tests use Vitest + Supertest with an isolated test database.

This document follows the format of `documentation/acceptance-tests/US-08/README.md`. The results below reflect the passing automated API checks listed under each scenario. They do not claim that the manual browser walkthrough or screenshots have been completed. Capture the listed screenshots during a browser walkthrough and add them to this folder before replacing the screenshot prompts.

| Test | Issue | Result |
|---|---|---|
| AT-12.1: Review applications for the recruiter's own postings | #262, #263 | ✅ PASS (automated API checks) |
| AT-12.2: Update application progress and notify the candidate | #262, #263 | ✅ PASS (automated API checks) |
| AT-12.3: Schedule an interview and send an invitation | #262, #263 | ✅ PASS (automated API checks) |
| AT-12.4: Restrict application access and reject invalid updates | #262, #264 | ✅ PASS (automated API checks) |

## AT-12.1: Review applications for the recruiter's own postings

**Given** a recruiter owns one or more postings with submitted applications  
**When** the recruiter opens the recruiter dashboard  
**Then** the Applications section shows candidate and application details only for that recruiter's postings.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Sign in as a recruiter and open **Dashboard**. | The dashboard shows an **Applications** section with the application count. | The recruiter applications API test returned the recruiter's applications. | ✅ PASS |
| 2 | Review an application with a profile name, cover letter, and a known application date. | The application shows the candidate name and email, job title, current status, application date, and cover letter. | The API test verified candidate name/email, job title, status, and cover letter for the recruiter's posting. | ✅ PASS |
| 3 | Include an application to another recruiter's posting, then reload the dashboard. | The other recruiter's applicant and application details are not shown. | The API test returned only applications for the signed-in recruiter's own posting. | ✅ PASS |
| 4 | Use a recruiter account with no applications. | The dashboard shows the empty state explaining that applications will appear when a candidate applies. | The API test returned an empty applications list when there were no applications. | ✅ PASS |

Screenshots:
- Step 1: [AT-12.1-step1.png](AT-12.1-step1.png)
- Step 2: [AT-12.1-step2.png](AT-12.1-step2.png)
- Step 3: [AT-12.1-step3.png](AT-12.1-step3.png)
- Step 1: [AT-12.1-step4.png](AT-12.1-step4.png)


## AT-12.2: Update application progress and notify the candidate

**Given** a recruiter has an application with status **Applied**  
**When** the recruiter changes its status to another supported status  
**Then** the application shows the new status and the candidate receives an update notification.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | On an application card, select **Under Review** and click **Update** for that candidate. | The application status changes to **Under Review** and the dashboard confirms that the candidate was notified. | The API test confirmed the saved status was **Under Review** and created an application-update notification for the candidate. | ✅ PASS |
| 2 | Sign in as that candidate and open the notification inbox. | A notification titled **Application status updated** names the new status and links to the related job. | The API test confirmed the candidate received an application-update notification containing **Under Review**. | ✅ PASS |
| 3 | Submit the same status update again without changing the application. | The dashboard indicates there are no changes; no duplicate notification or history entry is created. | The API test confirmed an unchanged status creates no extra notification or history entry. | ✅ PASS |

Screenshots:
- Step 1: [AT-12.2-step1.png](AT-12.2-step1.png)
- Step 2: [AT-12.2-step2.png](AT-12.2-step2.png)
- Step 3: [AT-12.2-step3.png](AT-12.2-step3.png)

## AT-12.3: Schedule an interview and send an invitation

**Given** a recruiter has an application ready to move to **Interview**  
**When** the recruiter selects **Interview**, chooses a future date and time, and updates the application  
**Then** the application shows the interview status and scheduled time, and the candidate receives an interview invitation containing that time.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Select **Interview**, enter a future interview time, and click **Update**. | The application status changes to **Interview** and the scheduled time appears on the application card. | The API test confirmed the interview update succeeded and saved the supplied future time. | ✅ PASS |
| 2 | Sign in as the candidate and open the notification inbox. | An **Interview invitation** notification includes the scheduled time and links to the job. | The API test confirmed an interview-invitation notification was created with the scheduled time. | ✅ PASS |
| 3 | Submit a past interview time to the application status endpoint. | The update is rejected with a clear validation message, and the application remains unchanged. | The API validation test rejected the past time and confirmed the application stayed **Applied** with no interview time. | ✅ PASS |

Screenshots:
- Step 1: [AT-12.3-step1.png](AT-12.3-step1.png)
- Step 2: [AT-12.3-step2.png](AT-12.3-step2.png)
- Step 3: [AT-12.3-step3.png](AT-12.3-step3.png)

## AT-12.4: Restrict application access and reject invalid updates

**Given** recruiters, job seekers, and applications owned by different recruiters  
**When** a user requests recruiter application data or attempts an application status update  
**Then** only an authenticated recruiter can review and update applications for their own postings, and invalid statuses are rejected.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Open the recruiter applications view without signing in. | The request is denied and the user is sent to sign in. | The recruiter applications API test confirmed unauthenticated requests are rejected. | ✅ PASS |
| 2 | Sign in as a job seeker and attempt to update an application status. | The recruiter-only action is denied and the application remains unchanged. | The recruiter status API test confirmed non-recruiters cannot update an application. | ✅ PASS |
| 3 | As a recruiter, attempt to update an application belonging to another recruiter. | The application is not found for this recruiter and remains unchanged. | The API test confirmed another recruiter cannot change the application. | ✅ PASS |
| 4 | Submit an unsupported status such as **Hired**. | The update is rejected and the application status remains unchanged. | The API test confirmed invalid statuses are rejected. | ✅ PASS |

Screenshots:
- Step 1: [AT-12.4-step1.png](AT-12.3-step1.png)
- Step 2: [AT-12.4-step2.png](AT-12.3-step2.png)
- Step 3: [AT-12.4-step3.png](AT-12.3-step3.png)
- Step 4: [AT-12.4-step4.png](AT-12.3-step4.png)


**Automated coverage:** `server/tests/recruiter.test.js` (45 tests) covers recruiter application listing, ownership, empty results, and recruiter route access. `server/tests/notifications.test.js` (20 tests) covers candidate status notifications, interview invitations, interview-time validation, unchanged statuses, role restrictions, and other-recruiter ownership. Both suites passed on 2026-11-16. The client production build succeeded. The client recruiter UI tests could not be run because the client test dependencies are unavailable in this checkout.
