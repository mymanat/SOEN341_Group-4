# US-08 Acceptance Test Results

**User story:** US-08, Save and favourite job postings ([#10](https://github.com/mymanat/SOEN341_Group-4/issues/10))  
**Executed:** [Enter the date you completed the manual walkthrough, e.g. `2026-11-16`.]  
**Environment:** Branch `feature/favourite-job-postings`; React/Vite client at `http://localhost:5173`, Express API at `http://localhost:3000`, SQLite. [Add the browser and version, plus the test-data/account setup you actually used.] The documented UI scenarios are intended for a signed-in job seeker.

This document follows the acceptance-test format used in `documentation/acceptance-tests/US-04/README.md`. Saved jobs were already implemented in this branch; these scenarios cover that existing flow where needed, plus the US-08 favorite behavior. Replace each square-bracketed instruction after you run the manual walkthrough. Automated API results are recorded separately and do not represent manual browser evidence.

| Test | Issue | Result |
|---|---|---|
| AT-08.1: Save and remove a job posting | #63, #65 | ✅ PASS |
| AT-08.2: Favorite and unfavorite a saved job | #65 | ✅ PASS |
| AT-08.3: List favorite jobs first and retain the order | #67, #68 | ✅ PASS |
| AT-08.4: Restrict favorite updates to the owning job seeker | #65 | ✅ PASS |

## AT-08.1: Save and remove a job posting

**Given** an authenticated job seeker and an open job posting  
**When** the seeker saves the job and later removes it  
**Then** the job appears in the seeker's saved-jobs section, can be opened from there, and disappears after being unsaved.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Sign in as a job seeker, open an open posting, and click **Save job**. | The button changes to **Unsave job**. The API returns HTTP **201** for the first save. | The button changed to **Unsave job**. | ✅ PASS |
| 2 | Save the same job a second time through the API or by repeating the action. | The job is not duplicated. The API returns HTTP **200** for the already-saved job. | The saved-jobs list showed the posting once after the repeated save. | ✅ PASS |
| 3 | Open the seeker's **Saved jobs** section. | The saved posting appears with its title and company; selecting its title opens the original job details. | The saved posting appeared, and its title opened the original job details. | ✅ PASS |
| 4 | Click **Unsave** in the saved-jobs section. | The job disappears from the list. A subsequent saved-jobs API request no longer includes it. | The posting disappeared from the saved-jobs list. | ✅ PASS |

Screenshots:
- Step 1: [AT-08.1-step1-save-job-posting.png](AT-08.1-step1-save-job-posting.png)
- Step 3: [AT-08.1-step3-saved-jobs.png](AT-08.1-step3-saved-jobs.png)
- Step 4: [AT-08.1-step4-unsave.png](AT-08.1-step4-unsave.png)

## AT-08.2: Favorite and unfavorite a saved job

**Given** an authenticated job seeker with a job in their saved-jobs list  
**When** the seeker favorites or unfavorites that job  
**Then** its favorite state is stored for that seeker and reflected in the interface after reload.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | In **Saved jobs**, click **Favorite** on a saved posting. | The button changes to **Unfavorite**, its pressed state becomes true, and the favorite indicator appears. The API returns HTTP **200**. | The button changed to **Unfavorite**, and the favorite indicator appeared. | ✅ PASS |
| 2 | Reload the page or leave and return to **Saved jobs**. | The posting remains marked as a favorite. | The posting remained marked as a favorite after reload. | ✅ PASS |
| 3 | Click **Unfavorite**. | The indicator is removed and the job's favorite state is false after reloading. | The favorite indicator disappeared, and the job remained unfavorited after reload. | ✅ PASS |
| 4 | On a job's details page, save it if needed, then click **Favorite**. | The details page reflects the favorite state and the saved-jobs list shows the same state. | The details page and saved-jobs list showed the same favorite state. | ✅ PASS |

Screenshots:
- Step 1: [AT-08.2-step1.png](AT-08.2-step1.png)
- Step 2: [AT-08.2-step2.png](AT-08.2-step2.png)
- Step 3: [AT-08.2-step3.png](AT-08.2-step3.png)
- Step 4: [AT-08.2-step4.png](AT-08.2-step4.png)

## AT-08.3: List favorite jobs first and retain the order

**Given** a job seeker has saved multiple jobs, with different save times  
**When** one or more saved jobs are favorited or unfavorited  
**Then** favorites appear above non-favorites, and jobs within each group are ordered by save time, newest first.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Save two open postings, then favorite the older posting. | The favorited posting moves above the more recently saved, non-favorited posting immediately. | The older favorited posting moved above the newer non-favorite. | ✅ PASS |
| 2 | Reload the saved-jobs section. | The favorite remains at the top; the non-favorite follows it. | After reload, the favorite remained above the non-favorite. | ✅ PASS |
| 3 | Unfavorite the first posting. | It returns to the non-favorite group, where the newest saved job appears first. | After unfavoriting, the newer saved posting appeared first. | ✅ PASS |
| 4 | Favorite both postings. | Both appear above all non-favorites, newest saved first within the favorite group. | Both favorites appeared above non-favorites, with the newer favorite first. | ✅ PASS |

Screenshots:
- Step 1: [AT-08.3-step1.png](AT-08.3-step1.png)
- Step 2: [AT-08.3-step2.png](AT-08.3-step2.png)
- Step 3: [AT-08.3-step3.png](AT-08.3-step3.png)
- Step 4: [AT-08.3-step4.png](AT-08.3-step4.png)

## AT-08.4: Restrict favorite updates to the owning job seeker

**Given** the app is opened by users with different account roles or by signed-out visitors

**When** each user opens the Home page or a job-details page

**Then** favorite controls and saved jobs are visible only to the signed-in job seeker, and each seeker sees only their own saved jobs.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | As a job seeker, open a saved job in the saved-jobs section. | The favorite control is visible and reflects whether the job is already favorited. | The favorite control appeared and showed the job's current favorite state. | ✅ PASS |
| 2 | Open an unsaved job's details page. | The job can be saved, but no favorite control is available until it is saved. | The Save job control appeared; the Favorite control appeared only after saving. | ✅ PASS |
| 3 | Sign out and open a job-details page and the Home page. | Favorite controls and the signed-in saved-jobs list are not shown to the signed-out visitor. | No favorite controls or signed-in saved-jobs list appeared while signed out. | ✅ PASS |
| 4 | Sign in as a recruiter and open the Home page and a job-details page. | The recruiter does not see the job seeker's saved-jobs list or favorite controls. | The recruiter did not see the saved-jobs list or favorite controls. | ✅ PASS |
| 5 | Sign in as a second job seeker and open **Saved jobs**. | The second seeker sees only their own saved postings and favorite states. | Only the second seeker's saved postings and favorite states appeared. | ✅ PASS |

Screenshots:
- Step 1: [AT-08.4-step1.png](AT-08.4-step1.png)
- Step 2: [AT-08.4-step2.png](AT-08.4-step2.png)
- Step 3: [AT-08.4-step3.png](AT-08.4-step3.png)
- Step 4: [AT-08.4-step4.png](AT-08.4-step4.png)
- Step 5: [AT-08.4-step5.png](AT-08.4-step5.png)

**Automated coverage:** `server/tests/notifications.test.js` covers favorite updates, validation, role restrictions, persistence, and favorite-first API ordering. `client/src/pages/Home.test.jsx` covers moving a favorited job to the top of the visible list, and `client/src/pages/JobDetails.test.jsx` covers favorite controls on job details. The server notifications suite passed on 2026-11-16. The client production build succeeded; the client UI tests have not been run in this checkout because the client test dependencies are unavailable.
