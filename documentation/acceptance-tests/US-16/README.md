# US-16 Acceptance Test Results

**User story:** US-16, View statistics about a job posting ([#32](https://github.com/mymanat/SOEN341_Group-4/issues/32))  
**Related tasks:** Database #429, API #430, Job statistics interface #431, Testing #432.  
**Executed:** Automated API and UI checks run 2026-11-30. Manual browser walkthrough not recorded.  
**Environment:** Branch `feature/job-posting-statistics`; React/Vite client at `http://localhost:5173`, Express API at `http://localhost:3000`, SQLite. API tests use Vitest + Supertest with an isolated in-memory database (`DB_PATH=:memory:`). UI tests use Vitest + React Testing Library with mocked API calls.

This document follows the format of `documentation/acceptance-tests/US-12/README.md`. The results below reflect the passing automated checks listed under each scenario. They do not claim that the manual browser walkthrough or screenshots have been completed. Capture the listed screenshots during a browser walkthrough and add them to this folder.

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
| AT-16.1: Job seeker sees posting statistics | #438, #443–#447 | ✅ PASS (automated checks) |
| AT-16.2: Views are counted once per job seeker | #433, #434, #439, #446 | ✅ PASS (automated checks) |
| AT-16.3: Rates reflect recruiter activity | #435, #438, #442 | ✅ PASS (automated checks) |
| AT-16.4: Statistics protect applicant privacy | #441 | ✅ PASS (automated checks) |
| AT-16.5: Statistics stay up to date | #440 | ✅ PASS (automated checks) |

## AT-16.1: Job seeker sees posting statistics

**Given** an open job posting with views and applications  
**When** a job seeker opens the job details page  
**Then** a Posting statistics panel shows views, applicants, response rate, offer rate and competition level.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Sign in as a job seeker and open an open job's details page. | Below the requirements, a **Posting statistics** panel appears with four figures and a competition badge. | UI test rendered all four figures (12 views, 6 applicants, 67%, 17%) and a **Medium competition** badge. | ✅ PASS |
| 2 | Open a job with no views or applications. | Views and applicants show **0**, rates show **—**, and competition is **Low**. | API test returned zeros and **Low**; UI test rendered **0**, **0**, **—**. | ✅ PASS |
| 3 | Open the same job while logged out, then as a recruiter. | The panel still shows the statistics. | API test returned 200 for visitors, seekers and recruiters; UI tests rendered the panel for visitors and recruiters. | ✅ PASS |
| 4 | In Chrome DevTools, open **Network**, right-click the `stats` request and choose **Block request URL**, then reload the page. | The job details still load, and the panel shows **Statistics are unavailable right now.** | UI test showed the fallback message when the statistics request failed. | ✅ PASS |

Screenshots:
- Step 1: [AT-16.1-step1.png](AT-16.1-step1.png)
- Step 2: [AT-16.1-step2.png](AT-16.1-step2.png)

## AT-16.2: Views are counted once per job seeker

**Given** an open job posting  
**When** job seekers open its details page  
**Then** each job seeker is counted once, and recruiters and visitors are not counted.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | As job seeker A, open the job details page. | **Job seekers viewed** increases by 1 and already includes A's visit. | API test: first view returned 201 and the count became 1. UI test: the view is recorded before statistics load. | ✅ PASS |
| 2 | Reload the page as job seeker A. | The count does not change. | API test: repeat view returned 200 with `counted: false`; count stayed 1. | ✅ PASS |
| 3 | Open the page as job seeker B. | The count increases by 1. | API test: three seekers produced a count of 3, and a view of another job did not affect it. | ✅ PASS |
| 4 | Open the page as a recruiter, then while logged out. | The count does not change. | API test: recruiter view returned 403 and visitor view returned 401, with no rows stored. UI tests: no view request sent for either. | ✅ PASS |

Screenshots:
- Step 1: [AT-16.2-step1.png](AT-16.2-step1.png)
- Step 3: [AT-16.2-step3.png](AT-16.2-step3.png)

## AT-16.3: Rates reflect recruiter activity

**Given** an open job posting with at least 5 applications  
**When** the recruiter reviews, interviews, offers or rejects applicants  
**Then** the response and offer rates reflect those decisions.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Have 6 seekers apply. Move one each to **Under Review**, **Interview**, **Offered** and **Rejected**; leave two as **Applied**. | Response rate **67%** (4 of 6) and offer rate **17%** (1 of 6). Competition **Medium**. | API test returned 6 applicants, 67%, 17% and **Medium**. | ✅ PASS |
| 2 | Change the offered applicant to **Rejected**. | The offer still counts: the offer rate does not drop. | API test: an application moved Offered → Rejected still counted as an offer. | ✅ PASS |
| 3 | Have 15 seekers apply. | Competition becomes **High**. | API test returned **High** at 15 applicants; boundary checks passed at 4/5 and 14/15. | ✅ PASS |

Screenshots:
- Step 1: [AT-16.3-step1.png](AT-16.3-step1.png)

## AT-16.4: Statistics protect applicant privacy

**Given** a posting with applications  
**When** anyone requests its statistics  
**Then** only anonymous totals are returned, and rates stay hidden for small applicant pools.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Open a job with 1 applicant who received an offer. | Rates show **—** with a note that they appear after 5 applications. | API test returned `responseRate: null`, `offerRate: null` below 5 applications; UI test showed the note and **—**. | ✅ PASS |
| 2 | Inspect the `GET /api/jobs/:id/stats` response in the browser dev tools. | Only the eight aggregate fields are present: no emails, user IDs, statuses, cover letters or resumes. | API test confirmed the exact field list and no personal data. | ✅ PASS |
| 3 | Close the posting as its recruiter, then request its statistics. | The API returns 404 and no figures. | API test returned 404 for a closed job. | ✅ PASS |

Screenshots:
- Step 1: [AT-16.4-step1.png](AT-16.4-step1.png)
- Step 2: [AT-16.4-step2.png](AT-16.4-step2.png)

## AT-16.5: Statistics stay up to date

**Given** a job seeker is on a job details page  
**When** they apply or withdraw, or a recruiter updates an application  
**Then** the statistics reflect the change without waiting for the cache to expire.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | As a job seeker, click **Apply** and submit. | **Applicants** increases by 1 on the same page. | API test: applicant count changed straight after applying. UI test: the panel reloads when the application status changes. | ✅ PASS |
| 2 | Click **Cancel application** and confirm. | **Applicants** decreases by 1. | API test: applicant count changed straight after withdrawing. | ✅ PASS |
| 3 | As the recruiter, move an applicant to **Under Review**, then reload the job as a seeker. | The response rate increases. | API test: the rate went from 0% to 20% straight after the recruiter's update. | ✅ PASS |

## Automated coverage

- `server/tests/jobStats.test.js` (26 tests): view counting (Task 4.1), aggregation accuracy (4.2), caching (4.3), privacy (4.4), and the schema migration (1.5).
- `client/src/components/JobStats.test.jsx` (12 tests) and the US-16 cases in `client/src/pages/JobDetails.test.jsx` (3 tests): display, competition levels, view recording, error handling and refresh.
- Both suites run automatically in `.github/workflows/ci.yml` through `npm test` (Task 4.5).
