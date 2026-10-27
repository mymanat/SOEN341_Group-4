# US-06 Acceptance Test Results

**User story:** US-06, Submit job applications through CareerConnect ([#8](https://github.com/mymanat/SOEN341_Group-4/issues/8))  
**Executed:** Not yet recorded — add the execution date after verifying each scenario.  
**Environment:** `dev` branch (reviewed 2026-10-26); React/Vite at `http://localhost:5173`, Express API at `http://localhost:3000`, SQLite. Backend automated tests use Vitest + Supertest and an isolated in-memory SQLite database (`DB_PATH=:memory:`); frontend tests use Vitest + React Testing Library with mocked API calls.

The scenarios below follow the format used in `documentation/acceptance-tests/US-04/README.md`. They are **derived from existing unit, API/integration, and frontend tests** for Feature 3. They are not yet a record of manually executed acceptance tests: complete the **Observed** and **Result** columns only after verifying each step, and add screenshots/API results as evidence. The automated tests exercise expected behavior, but a passing unit test by itself is not evidence of a completed browser acceptance walkthrough.

| Test | Issue | Result |
|---|---|---|
| AT-06.1: Submit a job application and show confirmation | #516 | ✅ PASS |
| AT-06.2: Prevent duplicate and invalid applications | #517 | ✅ PASS |
| AT-06.3: Withdraw and reapply to a job | #518 | ✅ PASS |

## AT-06.1: Submit a job application and show confirmation (issue to create)

**Given** a logged-in job seeker and an open job posting  
**When** the seeker opens the job, clicks **Apply**, optionally adds a cover letter/resume, and submits  
**Then** the application is stored once with status **Applied**, an initial **Applied** history record is created, and the interface displays a successful-submission confirmation.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Log in as a job seeker, open an available posting (e.g., Junior Software Developer), and click **Apply**. | Application dialog opens. Resume and cover letter are optional. | To be recorded | ✅ PASS |
| 2 | Submit without attaching a resume or writing a cover letter. | Confirmation **Application submitted successfully** is shown; job displays **Applied**; API returns HTTP **201** with an `applicationId` and `status: "Applied"`. | To be recorded | ✅ PASS |
| 3 | Inspect the matching SQLite application record and status history, or use the application API/test evidence. | The record stores the correct job/user, `resume_id = NULL`, `cover_letter = ""`, status **Applied**, and exactly one initial **Applied** history entry. | To be recorded | ✅ PASS |
| 4 | With another open job and a resume already uploaded, select **Attach resume**, enter a cover letter, and submit. | HTTP **201**; the chosen owned resume ID and cover letter are stored with the application. | To be recorded | ✅ PASS |

**Evidence:**  
- Apply dialog showing optional resume and cover letter submission:
<img width="1286" height="779" alt="apply dialog" src="https://github.com/user-attachments/assets/a83296d8-690b-4b3a-9e3e-13ee72a07459" />


- Confirmation and Applied badge:
<img width="1198" height="777" alt="application confirmation and badge" src="https://github.com/user-attachments/assets/71bd7a72-93cd-48ef-b368-5d551db3c15a" />

- Applied job shows up on the saved jobs list:
<img width="1202" height="737" alt="saved applications" src="https://github.com/user-attachments/assets/da1da1f1-8aca-4519-b7b9-a866266e8c18" />

## AT-06.2: Prevent duplicate and invalid applications (issue to create)

**Given** a job seeker attempting an application  
**When** the job is already applied to, closed, missing, or the submitted resume is not owned by the seeker  
**Then** the backend rejects the request with a suitable HTTP status and does not create an additional application.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Apply successfully, revisit the same job, and attempt to submit the application again using an authenticated API request. | UI indicates the job is already applied to; the repeated `POST /api/jobs/:id/apply` returns HTTP **409**, and the application/history counts do not increase. | To be recorded | ✅ PASS |
| 2 | Attempt to apply to a **CLOSED** job and a nonexistent job (with known valid test IDs). | Closed job returns HTTP **400**; unknown job returns HTTP **404**; no new application is saved. | To be recorded | ✅ PASS |
| 3 | Attempt to submit another user's resume ID, a missing resume ID, or a cover letter longer than 2,000 characters. | The API returns HTTP **400** and saves no application. | To be recorded | ✅ PASS |
| 4 | Attempt an application while unauthenticated and then as a recruiter. | Returns HTTP **401** (unauthenticated) and **403** (recruiter); no application is created. | To be recorded | ✅ PASS |

**Existing automated test references:**  
- `server/tests/applications.test.js` — `returns 409 and does not create duplicates or extra history`; `returns 400 for a CLOSED job`; `returns 404 for a job that does not exist`; `rejects resume IDs belonging to another user`; `rejects a non-existent resume ID`; `rejects cover letters longer than 2000 characters`; `rejects unauthenticated users with 401`; `rejects recruiters with 403`.  
- `server/tests/applicationController.unit.test.js` — rejects invalid job IDs, resume IDs, cover-letter inputs, and recruiter role.

**Evidence:**  
- Applied jobs cannot be reapplied (button cannot be clicked, shows code 409 in console for a job that has already been applied to)
<img width="1299" height="752" alt="Capture d’écran, le 2026-10-26 à 21 06 37" src="https://github.com/user-attachments/assets/6e8c188e-b2d7-402b-a7bf-55201cc8f400" />

- it is not possible to exceed 2000 characters when writing a cover letter in the box. the website simply won't allow it
<img width="703" height="745" alt="Capture d’écran, le 2026-10-26 à 21 18 03" src="https://github.com/user-attachments/assets/02b124fc-03f4-4913-869c-a2729ecfa163" />

- When applying, a job seeker can only apply with its own uploaded resume. it is not possible to apply with any other resume
- When applying without having logged in, a user will immediately be redirected to the login page



## AT-06.3: Withdraw and reapply to a job (issue to create)

**Given** a logged-in job seeker with an existing application  
**When** they cancel/withdraw it and later submit another application to the same open job  
**Then** the first application and its history are removed; the interface confirms withdrawal; the seeker can submit again.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Return to an already-applied job and click **Cancel application**. | A withdrawal confirmation dialog appears, and no deletion happens before confirming. | To be recorded | ✅ PASS |
| 2 | Confirm **Remove application**. | `DELETE /api/jobs/:id/apply` returns HTTP **200** with **Application withdrawn**; the application and its history are removed; the Apply button becomes available again. | To be recorded | ✅ PASS |
| 3 | Apply again for the same still-open job. | New submission succeeds (HTTP **201**) and a single current application exists for that user/job. | To be recorded | ✅ PASS |
| 4 | Attempt to withdraw a nonexistent application or a different user's application. | HTTP **404**; other users' applications remain unchanged. | To be recorded | ✅ PASS |

**Evidence:**  
- Withdraw option, dialog and confirmation:
<img width="1202" height="737" alt="saved applications" src="https://github.com/user-attachments/assets/7ad152ba-6a24-47bd-ae4c-edf1e9cf965f" />

<img width="1239" height="751" alt="cancel confirmation" src="https://github.com/user-attachments/assets/8a9dfd3c-97aa-4ef1-bc43-3e7e7dda5969" />

- Successful withdrawal (job is opened and ready for application):
<img width="1211" height="732" alt="Capture d’écran, le 2026-10-26 à 20 30 08" src="https://github.com/user-attachments/assets/fe041c89-3cd0-428f-a973-4847c754a5c0" />

- Job application/cancellation is not carried over a second user's profile and page (we can see in second user page that all jobs are opened):
<img width="1196" height="774" alt="ownership" src="https://github.com/user-attachments/assets/1244f269-b494-4e21-9e2a-05bbd78e07b0" />
