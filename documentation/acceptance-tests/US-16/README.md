# US-16 Acceptance Test Results

**User story:** US-16, View statistics about a job posting ([#32](https://github.com/mymanat/SOEN341_Group-4/issues/32))  
**Related tasks:** Database #429, API #430, Job statistics interface #431, Testing #432.  
**Executed:** Automated API and UI checks run 2026-11-30. Manual browser walkthrough done 30/11/2026.  
**Environment:** Branch `feature/job-posting-statistics`; React/Vite client at `http://localhost:5173`, Express API at `http://localhost:3000`, SQLite. API tests use Vitest + Supertest with an isolated in-memory database (`DB_PATH=:memory:`). UI tests use Vitest + React Testing Library with mocked API calls.

This document follows the format of `documentation/acceptance-tests/US-12/README.md`. The results below come from a manual browser walkthrough using one recruiter account with one newly created posting and five job seeker accounts (A–E), starting with no views or applications. The scenarios run in order: AT-16.1 → AT-16.2 → AT-16.3 → AT-16.4 steps 1–2 → AT-16.5 → AT-16.4 step 3.

## What the feature shows

On every open job's details page, a **Posting statistics** panel shows:

| Statistic | Definition |
|---|---|
| Job seekers viewed | Number of distinct job seekers who opened the posting. Each seeker counts once; recruiters and logged-out visitors are not counted. |
| Applicants | Number of current applications. Withdrawn applications are not counted. |
| Recruiter response rate | Share of applications the recruiter moved past **Applied** at least once. |
| Offer rate | Share of applications that reached **Offered** at least once, even if later rejected. |
| Competition level | **Low** (0–4 applicants), **Medium** (5–14) or **High** (15+). |

Response and offer rates are hidden until a posting has **5 applications**, so a small applicant pool cannot reveal what happened to one person. Statistics are cached on the server for up to 60 seconds, and the cache is cleared immediately when a seeker views, applies or withdraws, or when a recruiter changes an application status.

| Test | Issue | Result |
|---|---|---|
| AT-16.1: Job seeker sees posting statistics | #438, #443–#447 | ✅ PASS |
| AT-16.2: Views are counted once per job seeker | #433, #434, #439, #446 | ✅ PASS |
| AT-16.3: Rates reflect recruiter activity | #435, #438, #442 | ✅ PASS |
| AT-16.4: Statistics protect applicant privacy | #441 | ✅ PASS |
| AT-16.5: Statistics stay up to date | #440 | ✅ PASS |

## AT-16.1: Job seeker sees posting statistics

**Given** the recruiter's newly created open posting, with no views or applications  
**When** a visitor and then job seeker A open the job details page  
**Then** a Posting statistics panel shows views, applicants, response rate, offer rate and competition level.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | While signed out, open a job that no job seeker has viewed or applied to. (A signed-in job seeker would see at least **1** view, because their own visit is counted before the numbers load.) | Views and applicants show **0**, rates show **—**, and competition is **Low**. | Stats show **0**, **0**, **—**, **—**. | ✅ PASS |
| 2 | Sign in as job seeker A and open the same job's details page. | Below the requirements, a **Posting statistics** panel appears with four figures and a competition badge. | Stats updated to show **1** new job seeker view. | ✅ PASS |
| 3 | Open the same job while logged out, then as a recruiter. | The panel still shows the statistics. | Stats are shown and were not updated by recruiter or logged-out page views. | ✅ PASS |
| 4 | In Chrome DevTools, open **Network**, right-click the `stats` request and choose **Block request URL**, then reload the page. | The job details still load, and the panel shows **Statistics are unavailable right now.** | Showed the fallback message when the statistics request failed. | ✅ PASS |

Screenshots:
- Step 1: [AT-16.1-step1.png](AT-16.1-step1.png)
- Step 2: [AT-16.1-step2.png](AT-16.1-step2.png)

## AT-16.2: Views are counted once per job seeker

**Given** the same posting, already viewed once by job seeker A in AT-16.1  
**When** job seekers open its details page  
**Then** each job seeker is counted once, and recruiters and visitors are not counted.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | As job seeker A, open the job details page. | **Job seekers viewed** stays at **1**, because A's visit was already counted in AT-16.1 step 2. | **Job seekers viewed** stayed at **1**. | ✅ PASS |
| 2 | Reload the page as job seeker A. | The count does not change. | **Job seekers viewed** stays at **1**. | ✅ PASS |
| 3 | Open the page as job seeker B. | The count increases by 1. | **Job seekers viewed** increases to **2**. | ✅ PASS |
| 4 | Open the page as a recruiter, then while logged out. | The count does not change. | **Job seekers viewed** stays at **2** for both the recruiter and the logged-out visit. | ✅ PASS |

Screenshots:
- Step 1: [AT-16.2-step1.png](AT-16.2-step1.png)
- Step 3: [AT-16.2-step3.png](AT-16.2-step3.png)

## AT-16.3: Rates reflect recruiter activity

**Given** job seekers A–E and the recruiter's open posting, with views from A and B only  
**When** the seekers apply and the recruiter reviews, interviews, offers or rejects them  
**Then** the competition level and the response and offer rates reflect those actions.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | As seekers A, B, C and D, open the job and apply. | **Applicants** shows **4**, competition stays **Low**, and both rates still show **—** (fewer than 5 applications). | **Job seekers viewed** rose to **4**. **Applicants** showed **4**, competition **Low**, and both rates **—**. | ✅ PASS |
| 2 | As seeker E, open the job and apply. | **Applicants** shows **5**, competition changes to **Medium**, and the rates appear at **0%** / **0%**. | **Job seekers viewed** rose to **5**. **Applicants** showed **5**, competition **Medium**, response rate **0%** and offer rate **0%**. | ✅ PASS |
| 3 | As the recruiter, move B to **Under Review**, C to **Interview**, D to **Offered** and E to **Rejected**; leave A as **Applied**. Then reload the job as a seeker. | Response rate **80%** (4 of 5) and offer rate **20%** (1 of 5). Competition stays **Medium**. | Response rate showed **80%** and offer rate **20%**; competition stayed **Medium**. | ✅ PASS |
| 4 | As the recruiter, change D from **Offered** to **Rejected**. Then reload the job as a seeker. | The offer still counts: offer rate stays **20%** and response rate stays **80%**. | Offer rate stayed at **20%** and response rate at **80%**. | ✅ PASS |

Screenshots:
- Step 1: [AT-16.3-step1.png](AT-16.3-step1.png)
- Step 2: [AT-16.3-step2.png](AT-16.3-step2.png)
- Step 3: [AT-16.3-step3.png](AT-16.3-step3.png)
- Step 4: [AT-16.3-step4.png](AT-16.3-step4.png)

## AT-16.4: Statistics protect applicant privacy

**Given** seekers A–E have applied to the posting and D has received an offer (end of AT-16.3)  
**When** the applicant pool drops below 5 and anyone requests the statistics  
**Then** only anonymous totals are returned, and rates stay hidden for small applicant pools.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | As seekers A, B, C and E, click **Cancel application** and confirm, leaving D (who received an offer) as the only applicant. Open the job. | **Applicants** shows **1**, competition **Low**, and both rates show **—** with a note that they appear after 5 applications. | **Applicants** showed **1**, competition **Low**, both rates **—**, and the note read "Response and offer rates appear once this posting has 5 applications, to keep applicants anonymous." | ✅ PASS |
| 2 | Inspect the `GET /api/jobs/:id/stats` response in the browser dev tools. | Only the eight aggregate fields are present: no emails, user IDs, statuses, cover letters or resumes. | The response contained only `jobId`, `views: 5`, `applicants: 1`, `competitionLevel: "Low"`, `ratesAvailable: false`, `responseRate: null`, `offerRate: null` and `minApplicationsForRates: 5`. It had no emails, user IDs, statuses, cover letters or resumes. | ✅ PASS |
| 3 | **Run this step last, after AT-16.5**, because a closed posting cannot be reopened. Close the posting as its recruiter, then request its statistics. | The API returns 404 and no figures. | The stats request returned **404** with "Open job not found." and no figures, and the job page showed **Job not found**. | ✅ PASS |

Screenshots:
- Step 1: [AT-16.4-step1.png](AT-16.4-step1.png)
- Step 2: [AT-16.4-step2.png](AT-16.4-step2.png)

## AT-16.5: Statistics stay up to date

**Given** D is the only applicant (end of AT-16.4 step 2) and seeker A is on the job details page  
**When** seekers apply or withdraw, or the recruiter updates an application  
**Then** the statistics reflect the change without waiting for the cache to expire.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | As seeker A, click **Apply** and submit. | **Applicants** goes from **1** to **2** on the same page, without reloading. **Job seekers viewed** stays at **5**. | **Applicants** went from **1** to **2** as soon as the application was submitted. **Job seekers viewed** stayed at **5**. | ✅ PASS |
| 2 | As seeker A, click **Cancel application** and confirm. | **Applicants** goes back from **2** to **1**. | **Applicants** went back from **2** to **1** as soon as the withdrawal was confirmed. | ✅ PASS |
| 3 | As seekers A, B, C and E, apply again so the posting has 5 applicants. Then, as the recruiter, move A to **Under Review** and reload the job as a seeker. | With 5 applicants the rates appear at response **20%** and offer **20%** (D's earlier offer). After the update, response rate rises to **40%** and offer rate stays **20%**. | With 5 applicants, rates showed response **20%** and offer **20%**. After the recruiter moved A to **Under Review**, response rate showed **40%** and offer rate stayed **20%**. | ✅ PASS |

Screenshots:
- Step 1: [AT-16.5-step1.png](AT-16.5-step1.png)
- Step 2: [AT-16.5-step2.png](AT-16.5-step2.png)
- Step 3: [AT-16.5-step3.png](AT-16.5-step3.png)

## Automated coverage

- `server/tests/jobStats.test.js` (26 tests): view counting (Task 4.1), aggregation accuracy (4.2), caching (4.3), privacy (4.4), and the schema migration (1.5).
- `client/src/components/JobStats.test.jsx` (12 tests) and the US-16 cases in `client/src/pages/JobDetails.test.jsx` (3 tests): display, competition levels, view recording, error handling and refresh.
- Both suites run automatically in `.github/workflows/ci.yml` through `npm test` (Task 4.5).
