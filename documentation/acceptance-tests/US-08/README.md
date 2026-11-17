# US-08 Acceptance Test Results

**User story:** US-08, Save and favourite job postings ([#10](https://github.com/mymanat/SOEN341_Group-4/issues/10))  
**Executed:** [Enter the date you completed the manual walkthrough, e.g. `2026-11-16`.]  
**Environment:** Branch `feature/favourite-job-postings`; React/Vite client at `http://localhost:5173`, Express API at `http://localhost:3000`, SQLite. [Add the browser and version, plus the test-data/account setup you actually used.] The documented UI scenarios are intended for a signed-in job seeker.

This document follows the acceptance-test format used in `documentation/acceptance-tests/US-04/README.md`. Saved jobs were already implemented in this branch; these scenarios cover that existing flow where needed, plus the US-08 favorite behavior. Replace each square-bracketed instruction after you run the manual walkthrough. Automated API results are recorded separately and do not represent manual browser evidence.

| Test | Issue | Result |
|---|---|---|
| AT-08.1: Save and remove a job posting | #63, #65 | Automated API coverage passes; manual: [replace with ✅ PASS or ❌ FAIL after running the scenario] |
| AT-08.2: Favorite and unfavorite a saved job | #65 | Automated API coverage passes; manual: [replace with ✅ PASS or ❌ FAIL after running the scenario] |
| AT-08.3: List favorite jobs first and retain the order | #67, #68 | Automated API coverage passes; manual: [replace with ✅ PASS or ❌ FAIL after running the scenario] |
| AT-08.4: Restrict favorite updates to the owning job seeker | #65 | Automated API coverage passes; manual: [replace with ✅ PASS or ❌ FAIL after running the scenario] |

## AT-08.1: Save and remove a job posting

**Given** an authenticated job seeker and an open job posting  
**When** the seeker saves the job and later removes it  
**Then** the job appears in the seeker's saved-jobs section, can be opened from there, and disappears after being unsaved.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Sign in as a job seeker, open an open posting, and click **Save job**. | The button changes to **Unsave job**. The API returns HTTP **201** for the first save. | [Record what happened, including the button label and HTTP status.] | [Replace with ✅ PASS or ❌ FAIL.] |
| 2 | Save the same job a second time through the API or by repeating the action. | The job is not duplicated. The API returns HTTP **200** for the already-saved job. | [Record whether a duplicate appeared and the HTTP status.] | [Replace with ✅ PASS or ❌ FAIL.] |
| 3 | Open the seeker's **Saved jobs** section. | The saved posting appears with its title and company; selecting its title opens the original job details. | [Record whether the job appeared and its details page opened.] | [Replace with ✅ PASS or ❌ FAIL.] |
| 4 | Click **Unsave** in the saved-jobs section. | The job disappears from the list. A subsequent saved-jobs API request no longer includes it. | [Record whether the job disappeared and was absent from the API response.] | [Replace with ✅ PASS or ❌ FAIL.] |

## AT-08.2: Favorite and unfavorite a saved job

**Given** an authenticated job seeker with a job in their saved-jobs list  
**When** the seeker favorites or unfavorites that job  
**Then** its favorite state is stored for that seeker and reflected in the interface after reload.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | In **Saved jobs**, click **Favorite** on a saved posting. | The button changes to **Unfavorite**, its pressed state becomes true, and the favorite indicator appears. The API returns HTTP **200**. | [Record the button/indicator state and HTTP status.] | [Replace with ✅ PASS or ❌ FAIL.] |
| 2 | Reload the page or leave and return to **Saved jobs**. | The posting remains marked as a favorite. | [Record whether the favorite state persisted after reload.] | [Replace with ✅ PASS or ❌ FAIL.] |
| 3 | Click **Unfavorite**. | The indicator is removed and the job's favorite state is false after reloading. | [Record the button/indicator state and whether it stayed unfavorited after reload.] | [Replace with ✅ PASS or ❌ FAIL.] |
| 4 | On a job's details page, save it if needed, then click **Favorite**. | The details page reflects the favorite state and the saved-jobs list shows the same state. | [Record the state shown on both pages.] | [Replace with ✅ PASS or ❌ FAIL.] |

## AT-08.3: List favorite jobs first and retain the order

**Given** a job seeker has saved multiple jobs, with different save times  
**When** one or more saved jobs are favorited or unfavorited  
**Then** favorites appear above non-favorites, and jobs within each group are ordered by save time, newest first.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Save two open postings, then favorite the older posting. | The favorited posting moves above the more recently saved, non-favorited posting immediately. | [Record the displayed order before and after favoriting.] | [Replace with ✅ PASS or ❌ FAIL.] |
| 2 | Reload the saved-jobs section. | The favorite remains at the top; the non-favorite follows it. | [Record the displayed order after reload.] | [Replace with ✅ PASS or ❌ FAIL.] |
| 3 | Unfavorite the first posting. | It returns to the non-favorite group, where the newest saved job appears first. | [Record the displayed order after unfavoriting.] | [Replace with ✅ PASS or ❌ FAIL.] |
| 4 | Favorite both postings. | Both appear above all non-favorites, newest saved first within the favorite group. | [Record the order of both favorites and any non-favorites.] | [Replace with ✅ PASS or ❌ FAIL.] |

## AT-08.4: Restrict favorite updates to the owning job seeker

**Given** saved jobs belong to individual job seekers  
**When** a user attempts to favorite a job  
**Then** only the authenticated owning job seeker may change that saved job's favorite state.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | As a job seeker, call `PATCH /api/notifications/saved-jobs/:jobId/favorite` with `{ "isFavorite": true }` for a job saved by that seeker. | HTTP **200** and response `{ jobId, isFavorite: true }`. | [Record the HTTP status and response body.] | [Replace with ✅ PASS or ❌ FAIL.] |
| 2 | Send a non-boolean `isFavorite` value, such as `"yes"`. | HTTP **400**; favorite state does not change. | [Record the HTTP status and whether the state changed.] | [Replace with ✅ PASS or ❌ FAIL.] |
| 3 | Attempt to favorite a job that is not saved by the current seeker. | HTTP **404**; no saved-job record is created or changed. | [Record the HTTP status and whether any record/state changed.] | [Replace with ✅ PASS or ❌ FAIL.] |
| 4 | Attempt the same update as a recruiter or without an authenticated session. | Recruiter receives HTTP **403**; unauthenticated request receives HTTP **401**. | [Record each request's HTTP status.] | [Replace with ✅ PASS or ❌ FAIL.] |
| 5 | Sign in as another job seeker and load the first seeker's saved jobs. | The second seeker cannot see or change the first seeker's saved jobs or favorite state. | [Record which jobs the second seeker can see and whether an update was rejected.] | [Replace with ✅ PASS or ❌ FAIL.] |

**Automated coverage:** `server/tests/notifications.test.js` covers favorite updates, validation, role restrictions, persistence, and favorite-first API ordering. `client/src/pages/Home.test.jsx` covers moving a favorited job to the top of the visible list, and `client/src/pages/JobDetails.test.jsx` covers favorite controls on job details. The server notifications suite passed on 2026-11-16. The client production build succeeded; the client UI tests have not been run in this checkout because the client test dependencies are unavailable.

**Evidence to capture during the manual walkthrough:** Add each file path or link in place of the bracketed text after saving the evidence.

- Saved-jobs section before and after favoriting a job: [add screenshot file path/link].
- Favorite state still present after a reload: [add screenshot file path/link].
- Two or more saved jobs showing favorites first and save-time order within each group: [add screenshot file path/link].
- Job details page showing a saved job's favorite state: [add screenshot file path/link].
- API responses for successful, invalid, and unauthorized favorite updates: [add screenshot, exported response, or notes file path/link].
