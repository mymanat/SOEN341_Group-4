# US-09 Acceptance Test Results

**User story** US-09, Create and manage job postings ([#11](https://github.com/mymanat/SOEN341_Group-4/issues/11))<br>
**Executed** 2026-11-16, America/Toronto<br>
**Environment** Branch `docs/recruiter-acceptance-tests`, source commit `03b895d`, React/Vite at `http://localhost:5173`, Express at `http://localhost:3000`, SQLite, headless Brave with Playwright, 1280 x 900 viewport.

Executed against the running application using a Playwright browser walkthrough and authenticated API requests. The tables record the observed results. Screenshots were captured during the walkthrough.

| Test | Issue | Result |
|---|---|---|
| AT-09.1 Publish a posting and validate required fields | [#576](https://github.com/mymanat/SOEN341_Group-4/issues/576) | PASS |
| AT-09.2 Edit a posting and persist changes | [#577](https://github.com/mymanat/SOEN341_Group-4/issues/577) | PASS |
| AT-09.3 Close a posting and retain private history | [#578](https://github.com/mymanat/SOEN341_Group-4/issues/578) | PASS |
| AT-09.4 Enforce recruiter role and ownership | [#579](https://github.com/mymanat/SOEN341_Group-4/issues/579) | PASS |

Dedicated test accounts and postings remain in the local development database. Recruiter A owned API job 3 and browser job 6. Recruiter B owned job 4. Application 1 belonged to a test seeker and job 3. An earlier closed test posting, job 5, also appears in A's history.

## AT-09.1 Publish a posting and validate required fields (#576)

**Given** a signed-in recruiter<br>
**When** the recruiter submits invalid fields, then publishes a valid posting<br>
**Then** validation rejects invalid submissions and the valid posting becomes publicly available with status Open.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Submit the form with a whitespace-only title. | Inline validation blocks publication. | The form displayed "Enter a job title, company name, and description. These fields cannot be blank." | PASS |
| 2 | Send API submissions with a missing company, blank title, and title over 150 characters. | HTTP 400 and no extra postings. | All three returned 400. Only the subsequent valid submission created a posting. | PASS |
| 3 | Fill all eight fields and click Publish posting. | HTTP 201, dashboard confirmation, and an Open posting. | Job 6 was created. The dashboard displayed "Your job posting has been published." and its Open badge. | PASS |
| 4 | Retrieve the API-created posting through owner and public endpoints. | Trimmed fields, correct ownership, and OPEN status. | All eight fields matched. Job 3 belonged to recruiter A and was OPEN. | PASS |

![Required-field validation](AT-09.1-step1-required-fields.png)

![Completed posting form](AT-09.1-step2-completed-form.png)

![Published posting on the dashboard](AT-09.1-step3-published-posting.png)

## AT-09.2 Edit a posting and persist changes (#577)

**Given** an owned posting<br>
**When** the recruiter opens its editor, cancels a change, then saves valid edits<br>
**Then** cancellation preserves saved values and successful edits persist after reload and appear publicly.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Open Edit posting. | All eight fields are prefilled. | Every field matched the original posting. | PASS |
| 2 | Change the title and click Cancel. | Original saved title remains. | The dashboard and API still returned the original title. | PASS |
| 3 | Change all eight fields, save, and reload. | HTTP 200, confirmation, and persistent edits. | The dashboard confirmed the update. The edited title remained after reload, and all fields matched through the API. | PASS |
| 4 | Open public details, then attempt an invalid API update. | Public details show the edits. HTTP 400 rejects the invalid update. | Public job 6 showed the updated fields. The rejected update preserved job 3 and its existing application history. | PASS |

![Prefilled posting editor](AT-09.2-step1-prefilled-form.png)

![Updated posting after reload](AT-09.2-step2-updated-posting.png)

![Updated public job details](AT-09.2-step3-public-details.png)

## AT-09.3 Close a posting and retain private history (#578)

**Given** an owned open posting and an existing application<br>
**When** the recruiter cancels a close confirmation, then confirms closing<br>
**Then** the closed posting stays in private history, public access ends, and existing application history is preserved.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Click Close posting and Keep open. | Posting remains OPEN. | A fresh API read returned OPEN. | PASS |
| 2 | Confirm closing, reload, and select Closed. | HTTP 200 and a Closed posting in private history. | Job 6 remained visible with a Closed badge. A's dashboard showed 0 open and 3 closed postings. | PASS |
| 3 | Select Open, visit the public job URL, and search its title. | Posting is absent from Open and public search. Public details return 404. | Open excluded the posting. Public pages displayed "Job not found" and "No jobs found." API search returned 0 matches. | PASS |
| 4 | Apply to closed job 3, retrieve application 1, and retry closing. | New applications are rejected, existing history is retained, and closure can be retried. | Applying returned 400. Application 1 and its history were unchanged. Repeated closing returned 200. | PASS |

![Closed postings retained in private history](AT-09.3-step1-closed-private-history.png)

![Open filter excludes closed postings](AT-09.3-step2-open-filter.png)

![Closed public job returns job not found](AT-09.3-step3-closed-public-details.png)

![Closed posting excluded from public search](AT-09.3-step4-closed-search.png)

## AT-09.4 Enforce recruiter role and ownership (#579)

**Given** two recruiters with separate postings, a job seeker, and an anonymous visitor<br>
**When** they access recruiter posting management<br>
**Then** only the authenticated recruiter who owns the posting can manage it.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Open recruiter B's dashboard and posting list. | Only B's postings appear. | A's postings were absent from B's dashboard and API list. | PASS |
| 2 | As B, open A's edit URL and attempt API reads, edits, and closure. | HTTP 404 with no editable private fields. | The page displayed "Job not found." GET, PUT, and PATCH returned 404. A's posting was unchanged. | PASS |
| 3 | Access recruiter pages and posting APIs as a seeker and without a session. | Role denial and HTTP 403 for seekers. Login redirect and HTTP 401 for anonymous users. | The seeker saw "Recruiter access required." The anonymous browser reached Login. All five protected posting endpoints returned the expected status. | PASS |
| 4 | Request an invalid ID and a missing posting. | HTTP 400 and 404 respectively. | `/api/recruiter/jobs/abc` returned 400. Job 999999 returned 404. | PASS |

![Other recruiter's dashboard](AT-09.4-step1-other-recruiter.png)

![Cross-owner editing denied](AT-09.4-step2-ownership-denied.png)

![Job seeker denied recruiter access](AT-09.4-step3-role-denied.png)

![Anonymous visitor redirected to Login](AT-09.4-step4-login-required.png)

**Supporting verification** All 61 live API checks and 32 browser checks passed. The recruiter regression suites also passed 45 backend tests and 21 frontend tests. The frontend regression suite uses mocked Axios calls.
