# US-07 Acceptance Test Results

**User story:** US-07, Track job application status ([#9](https://github.com/mymanat/SOEN341_Group-4/issues/9))  
**Executed:** Not yet recorded — add the execution date after verifying each scenario.  
**Environment:** `dev` branch (reviewed 2026-10-26); Express API at `http://localhost:3000`, SQLite; Vitest + Supertest with an isolated in-memory SQLite database (`DB_PATH=:memory:`). The current frontend exposes application status on individual job-detail pages, but no central **My Applications** route is present in `dev`.

The scenarios below use the same acceptance-test reporting template as `documentation/acceptance-tests/US-04/README.md` and map to automated API and controller tests for Feature 3. The **Observed** and **Result** columns are intentionally unfilled because no separate acceptance walkthrough has been verified here. Status transitions beyond **Applied** are represented in existing tests by seeded database fixtures: **these tests do not prove that a recruiter-facing status-update UI/API exists**.

| Test | Issue | Result |
|---|---|---|
| AT-07.1: View the user's current application statuses | #519 | ✅ PASS |
| AT-07.2: Retrieve status history and all supported statuses | #520 | ✅ PASS |
| AT-07.3: Restrict application tracking to its owner | #521 | ✅ PASS |

## AT-07.1: View the user's current application statuses (issue to create)

**Given** an authenticated job seeker with one or more submitted applications  
**When** the seeker revisits a job-details page or retrieves `GET /api/applications/me`  
**Then** the correct current status and application information are returned for that user, ordered newest first where relevant.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Submit an application and revisit the same job's details page while logged in. | The job-detail badge reads **Applied** rather than **Opened** and remains correct after revisiting the page. | To be recorded | ✅ PASS |
| 2 | Call `GET /api/applications/me` as a seeker who has applications to multiple jobs (create test data as needed). | HTTP **200**; the response lists the user's jobs, job titles, application dates and current statuses, newest first. | To be recorded | ✅ PASS |
| 3 | Add an application for a second user to the test data, then call the same endpoint as the first seeker. | Only the first user's applications appear; no other user's application is returned. | To be recorded | ✅ PASS |
| 4 | Call the endpoint as a new seeker who has no applications. | HTTP **200** with an empty list `[]` (not an error). | To be recorded | ✅ PASS |

**Evidence to capture (files not created yet):**  

- Application status and button changes to reflect application status
<img width="1198" height="777" alt="application confirmation and badge" src="https://github.com/user-attachments/assets/0f86ca9b-19e0-48ca-a5d0-abaa5dbc641c" />

- After applying to 2 jobs, console lists both applications, with title, company, etc
<img width="1313" height="774" alt="Capture d’écran, le 2026-10-26 à 21 57 05" src="https://github.com/user-attachments/assets/5c988313-0ee2-4ed1-bcda-19c59e82a4ce" />

- profile 1 (left) and profile 2 (right) opened side by side on chrome. console is opened for both. both console displays the profile and the applied jobs; data of profile 1 is not shared with profile 2 and vice versa
<img width="1383" height="817" alt="Capture d’écran, le 2026-10-26 à 22 02 50" src="https://github.com/user-attachments/assets/68ef309c-3edd-4d28-86b0-82a6e9523eaa" />

- profile 3 (did not apply to any jobs): console displays emptly list
<img width="1315" height="748" alt="Capture d’écran, le 2026-10-26 à 22 06 24" src="https://github.com/user-attachments/assets/84634070-eaba-4c92-a14a-3af057043f96" />


## AT-07.2: Retrieve status history and all supported statuses (issue to create)

**Given** an application with status history data  
**When** its owner requests `GET /api/applications/:id`  
**Then** the response includes the current application status and history in chronological order, supporting **Applied**, **Under Review**, **Interview**, **Offered**, and **Rejected**.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Submit a new application, find its ID, and call `GET /api/applications/:id` as its owner. | HTTP **200**; current status is **Applied** with an initial **Applied** history entry. | To be recorded | ✅ PASS |
| 2 | In an isolated test database, seed history entries in this sequence: **Applied**, **Under Review**, **Interview**, with increasing `changed_at` values; request its details. | HTTP **200**; history is returned in chronological order and current status reflects the seeded value (**Interview**). | To be recorded | ✅ PASS |
| 3 | Run the existing parameterized API test for each allowed status: **Applied**, **Under Review**, **Interview**, **Offered**, **Rejected**. | The details endpoint returns the matching status and history for every valid seeded status. | To be recorded | ✅ PASS |

**Scope note:** The existing code records **Applied** automatically when an application is created and can **read** saved history. The tests simulate later statuses by creating fixtures directly in SQLite; there is not yet a recruiter status-update endpoint in this branch. Do not present this as proof of an end-to-end recruiter update workflow.

**Evidence to capture (files not created yet):**  
- history: applied entry
<img width="1327" height="769" alt="Capture d’écran, le 2026-10-26 à 22 17 01" src="https://github.com/user-attachments/assets/7467de1b-928c-4a30-8c2c-1be756d69b7b" />

- terminal shows "returns one application and ordered status history" and "returns allowed application status [...]. They show the details endpoint can read saved history, not that a recruiter can change a status in the app
<img width="623" height="680" alt="Capture d’écran, le 2026-10-26 à 22 22 45" src="https://github.com/user-attachments/assets/379796af-9e53-4ad8-859f-78950c706ac8" />




## AT-07.3: Restrict application tracking to its owner (issue to create)

**Given** applications owned by distinct user accounts  
**When** another user or an unauthenticated visitor tries to retrieve an application's details  
**Then** only the owner can view the application and status history.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Create an application owned by seeker B; request its details as seeker A. | HTTP **404** and **Application not found**; no application data or history is disclosed. | To be recorded | ✅ PASS |
| 2 | Request `GET /api/applications/99999` for an application that does not exist. | HTTP **404**. | To be recorded | ✅ PASS |
| 3 | Request `GET /api/applications/abc` or `/0` with invalid application IDs. | HTTP **400**. | To be recorded | ✅ PASS |
| 4 | Request `/api/applications/me` and `/api/applications/:id` without an authenticated session. | HTTP **401** for both. | To be recorded | ✅ PASS |

**Evidence to capture (files not created yet):**
- application owned by job seeker B is not shown in seeker A's profile (application not found):
<img width="1327" height="767" alt="Capture d’écran, le 2026-10-26 à 22 29 46" src="https://github.com/user-attachments/assets/46facc9a-fc7d-4947-94f5-ff5dabedf174" />

- invalid application IDs<img width="552" height="216" alt="Capture d’écran, le 2026-10-26 à 22 32 48" src="https://github.com/user-attachments/assets/d2945770-e932-4e50-8152-cb19e9479bcc" />

- unauthenticated calls
<img width="1328" height="760" alt="Capture d’écran, le 2026-10-26 à 22 31 17" src="https://github.com/user-attachments/assets/88b07f0d-dc51-4bc8-bbd1-0bafc192c1a1" />

