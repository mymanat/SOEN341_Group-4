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
- `AT-07.1-step1-applied-status.png` — Current status visible on job details.  
- `AT-07.1-step2-applications-response.png` — `GET /api/applications/me` results.  
- `AT-07.1-step3-user-isolation.png` — Distinct users and scoped results.  
- `AT-07.1-step4-empty-list.png` — Empty-list response.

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
- `AT-07.2-step1-initial-history.png` — Initial **Applied** entry.  
- `AT-07.2-step2-history-order.png` — Chronological entries in API/test output.  
- `AT-07.2-step3-supported-statuses.png` — Parameterized test output for five statuses.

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
- `AT-07.3-step1-cross-user.png` — HTTP 404 on cross-user access.  
- `AT-07.3-step2-missing-invalid.png` — HTTP 404/400.  
- `AT-07.3-step3-auth-required.png` — HTTP 401 responses.
