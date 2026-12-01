# Sprint 4 AI Usage Log

**Contributor:** Ethan R  
**AI tool:** Claude Code (Claude Opus 5.5) in VS Code  
**Period:** Sprint 4 (2026-11-30)  
**Stories covered:** US-16, Job Posting Statistics ([#32](https://github.com/mymanat/SOEN341_Group-4/issues/32)); US-05, Filter Job Listings ([#7](https://github.com/mymanat/SOEN341_Group-4/issues/7)); US-04, Job Search (review only)

## Purpose of AI assistance

Claude Code helped plan and implement US-16 against the Sprint 4 guidelines. This covered the database table, the statistics API with caching, the job details statistics panel, and the automated tests. It also drafted and revised the US-16 acceptance-test document. Earlier in the session it found and fixed a mismatch between US-16's issue labels and the project board, and it updated the issues' assignees and board status. Later it reviewed US-04 and US-05, added a minimum salary filter to job search for US-05 with its tests and acceptance-test document, and helped update this log and the team contribution files. The contributor decided the scope, confirmed TA approval, made the product decisions listed below, ran the manual browser walkthroughs and captured all screenshots.

## Prompts submitted and outputs used

The entries below summarize the conversation; they are not verbatim transcripts.

### Backlog and project board

1. **Identify the story and tasks**
   - **Prompt summary:** Confirm repository access, then list US-16 with all of its tasks and subtasks.
   - **AI output used:** Retrieved US-16 (#32) from GitHub with its 4 tasks (#429–#432) and 20 subtasks (#433–#452), and noted that none were assigned or started.

2. **Fix the label and board mismatch**
   - **Prompt summary:** Recheck US-16's labels, because the product backlog on the project board showed it as Sprint 4 and low priority.
   - **AI output used:** Explained that the board's Sprint and Priority fields are separate from issue labels. The labels said `sprint 2` / `priority: high`; the board said Sprint 4 / Low. On the contributor's instruction, replaced the labels with `sprint 4` and `priority: low` to match the board.

3. **Assign and close the work**
   - **Prompt summary:** Assign everything to me and mark everything except acceptance testing as completed.
   - **AI output used:** Assigned #32 and #429–#452 to the contributor, closed the 4 tasks and 20 subtasks as completed, and set them to Done on the board. US-16 itself was left open for acceptance testing. The AI pointed out that the code had not been pushed yet; the contributor chose to mark the tasks done before pushing.

### Planning against the Sprint 4 guidelines

1. **Assess whether US-16 can be fully implemented**
   - **Prompt summary:** Using the Sprint 4 guidelines PDF and the product backlog, explain what would be done before taking any action.
   - **AI output used:** A plan mapping every subtask to concrete changes in the existing codebase. It raised two issues: US-16 is not one of the required Sprint 4 features, so it needs TA approval as a team-proposed feature; and the story asks for "recruiter response or acceptance information", which the subtasks did not cover. It also listed what AI could not do: the peer code review, static-analysis tooling, and the contributor's own AI log PDF.
   - **Contributor decision:** Confirmed TA approval and asked for response and offer rates to be included.

### Implementation (branch `feature/job-posting-statistics`)

1. **Database (Task 1, #433–#437)**
   - **AI output used:** Added a `job_views` table to `server/database/schema.sql`, with one row per job seeker per job and a timestamp. Added indexes on `applications(job_id, status)` and `application_status_history(application_id, status)`. Existing databases pick these up because `initDB` re-applies `schema.sql` on startup.

2. **API (Task 2, #438–#442)**
   - **AI output used:** Added `server/services/jobStatsService.js`, `server/controllers/jobStatsController.js` and two routes in `server/routes/jobs.js`:
     - `GET /api/jobs/:id/stats` returns anonymous totals: views, applicants, response rate, offer rate and competition level.
     - `POST /api/jobs/:id/view` counts each job seeker once per job.
   - Statistics are cached for 60 seconds. The cache is cleared when a seeker views, applies or withdraws, or when a recruiter changes an application status (small edits to `applicationController.js` and `recruiterApplicationStatusController.js`).

3. **Frontend (Task 3, #443–#447)**
   - **AI output used:** Added `client/src/components/JobStats.jsx` and `JobStats.css`, and placed the panel on `JobDetails.jsx`. It shows the four figures and a Low/Medium/High competition badge. For job seekers it records the view before loading the numbers, and it reloads after applying or withdrawing.

4. **Tests (Task 4, #448–#452)**
   - **AI output used:** Added `server/tests/jobStats.test.js` (26 tests) covering view counting, aggregation accuracy, caching, privacy and the schema migration. Added `client/src/components/JobStats.test.jsx` (12 tests) and 3 US-16 cases in `client/src/pages/JobDetails.test.jsx`. One existing JobDetails test assumed the page never sends a POST request; it was narrowed to check that no application is submitted.

### Acceptance testing

1. **Draft the acceptance-test document**
   - **AI output used:** Drafted `documentation/acceptance-tests/US-16/README.md` (AT-16.1 to AT-16.5) in the format of the US-12 document, initially recording only the automated results.

2. **Revise it for the manual walkthrough**
   - **Prompt summary:** A series of corrections and requests from the contributor.
   - **AI output used:**
     - Replaced a step that would not work (stopping the API also stops the job page from loading) with blocking only the stats request in DevTools.
     - Moved the "0 views" check to a signed-out visitor, after the contributor noticed a signed-in job seeker always sees at least 1 view. Then swapped AT-16.1 steps 1 and 2 at the contributor's request.
     - Wrote the expected Observed values for a run with 5 job seeker accounts and 1 recruiter starting from scratch.
     - Rewrote AT-16.3 to AT-16.5 for 5 seekers. The 15-applicant "High competition" step became the Low → Medium change at the 5th applicant.
     - Fixed the remaining mismatches between steps, Expected and Observed, and noted that closing a posting must be done last because it cannot be reopened.
     - Explained how to inspect the stats response in Chrome DevTools for AT-16.4 step 2.

3. **Clarify test types**
   - **Prompt summary:** Is `jobStats.test.js` a unit test, and where are the other user stories' tests?
   - **AI output used:** Explained that the server file is integration-style (HTTP, controller and SQLite together), while the client component tests are closer to unit tests. Listed the existing test files by user story, and noted that only `applicationController.unit.test.js` and `dashboard.test.js` are pure unit tests.

### US-04 and US-05: search and filter review

1. **Verify search and filters, and audit the backlog**
   - **Prompt summary:** Look over US-04 and US-05, verify the search/filter functionality, and audit their backlog status.
   - **AI output used:** Ran the search and filter tests (server 51/51, client 16/16 passed). Reported that US-04 and all its tasks and subtasks are closed and consistent. Reported that US-05's story and tasks are closed but its 19 subtasks were still open in Ready, and compared each subtask with the code: the salary/date filters, a filter-options endpoint and their tests had not been built. Also noted that both stories' priority labels say high while the board says Medium (US-04) and Low (US-05).

### US-05: minimum salary filter

1. **Add a salary filter**
   - **Prompt summary:** Keep the existing filters as they are and add a salary filter, with the fewest tests needed so that only a few screenshots are required.
   - **AI output used:** Added a `min_salary` query parameter to `GET /api/jobs` in `server/controllers/jobsController.js`. Salary is stored as free text (for example "$65,000 - $75,000" or "$24/hour"), so an `annualSalary` function converts it to yearly pay and is registered with SQLite. This lets the filter work with the existing pagination and total count. Hourly pay is multiplied by 2,080 hours, ranges count by their starting pay, and jobs with no salary are excluded. Invalid values return HTTP 400. On `client/src/pages/JobSearch.jsx`, added a **Minimum salary** dropdown ($40,000+ to $100,000+) that is kept in the URL like the other filters.

2. **Tests**
   - **AI output used:** Added 3 tests to `server/tests/jobSearch.test.js` (salary conversion, filtering including an hourly job, invalid values) and 1 test to `client/src/pages/JobSearch.test.jsx` (the chosen minimum is sent to the API and kept in the URL).

3. **Acceptance-test document**
   - **Prompt summary:** Create an acceptance-test document for US-05 with everything filled in, as for US-12.
   - **AI output used:** Created `documentation/acceptance-tests/US-05/README.md` with one scenario and one screenshot (AT-05.1). The expected result was worked out from the real sample data: choosing $100,000+ lists exactly QA Automation Tester ($50/hour) and Machine Learning Engineer.

### Contribution files and this log

1. **Write this log and update contributions**
   - **Prompt summary:** Create this Sprint 4 log, add Sprint 3 and Sprint 4 sections to `documentation/Team Member Contribution.txt`, and later update only the contributor's own entries in `sprint deliverables/Team Member Contributions.txt`.
   - **AI output used:** Drafted this log in the format of the Sprint 3 log, and wrote the contributor's Sprint 3 entry from the Sprint 3 AI log, commits and pull requests (#581, #583). At the contributor's request, changes to other members' entries were reverted, leaving only the contributor's own entries changed.

## Human review, decisions, and modifications

- The contributor confirmed that the TA had approved US-16 and asked for response and offer rates to be added beyond the original subtasks.
- The contributor chose to match the issue labels to the project board rather than the other way around.
- The contributor identified that the "0 views" step was impossible for a signed-in job seeker, asked for the AT-16.1 steps to be reordered, and asked for the walkthrough to use 5 job seeker accounts and 1 recruiter.
- The contributor performed the manual browser walkthrough on 2026-11-30, captured the 13 screenshots in `documentation/acceptance-tests/US-16/`, and edited the document's Executed line and Observed text for AT-16.1.
- The contributor chose to close the tasks and set them to Done before the branch was pushed.
- The AI did not perform the browser walkthrough. Observed values for AT-16.2 to AT-16.5 were drafted from the expected behaviour and confirmed by the contributor during the walkthrough.
- For US-05, the contributor confirmed the existing filters work, limited the new work to a salary filter, and asked for the fewest tests and screenshots. The contributor condensed their own Sprint 4 contribution entry and asked for other members' entries to be left unchanged.
- The US-05 acceptance document's Observed values were drafted from the sample data before the walkthrough. The contributor captures `AT-05.1-step1.png` and confirms them.

## Validation and test results

- **Baseline before changes:** server 239/239 tests passed, client 101/101 passed, client lint clean.
- **After changes:**
  - Server `npm test`: **265/265 passed** (26 new).
  - Client `npm test`: **116/116 passed** (15 new).
  - Client `npm run lint`: no errors.
  - Client `npm run build`: succeeded.
  - `node --check` over the server files checked by CI: no syntax errors.
- **Mutation check:** the cache-clearing call in the recruiter status controller was removed temporarily. The matching cache test failed, confirming the test detects the defect; the line was then restored.
- **Client test dependencies:** these were missing locally (the same gap noted in the Sprint 3 log), so they were installed from the lockfile with `npm ci --ignore-scripts`, matching CI. This is the first sprint in which the client UI tests were run locally.
- **Manual walkthrough:** performed by the contributor on 2026-11-30 and recorded in the acceptance-test document, with all 13 linked screenshots present.
- **US-05 salary filter:**
  - Server `npm test`: **268/268 passed** (3 new).
  - Client `npm test`: **117/117 passed** (1 new).
  - Lint, build and the server syntax check: all passed.

## Decisions and rationale

- **Count unique job seekers, not page loads:** one row per seeker per job, so refreshing cannot inflate the count. Recruiters and logged-out visitors are not counted.
- **Calculate application counts instead of storing them (Task 1.3):** counts come from the `applications` table through an index and the cache. A separately stored counter could drift out of sync.
- **Define rates from status history:** "Response" means the recruiter moved an application past Applied at least once. "Offer" means it reached Offered at least once, so an offer that is later rejected still counts.
- **Hide rates below 5 applications:** with very few applicants, a rate could reveal what happened to one person (for example, 1 applicant at a 100% offer rate).
- **Keep statistics public:** like job details, totals are visible to everyone. Only aggregate fields are returned, and closed postings return 404.
- **Short cache with immediate clearing:** a 60-second cache limits database work, and clearing it on every relevant action keeps the numbers current.
- **Salary filter in SQL, not after the query:** filtering after the query would break pagination and the total count, so the salary conversion runs inside the database query.
- **Salary rules:** a range counts by its starting pay so that every listed job is guaranteed to meet the minimum, and hourly pay uses a standard 2,080-hour year. Jobs with no salary are left out when a minimum is chosen, because their pay is unknown.
- **Fixed dropdown values:** a dropdown of preset amounts avoids typing errors; the API still validates the value.

## Limitations

- The cache lives in the server's memory, so it is per process and is lost on restart. That is acceptable for the current single-server setup.
- "High" competition (15+ applicants) was verified only by automated tests, because the manual walkthrough used 5 job seeker accounts.
- The server statistics tests are integration-style rather than pure unit tests.
- The salary filter reads the first amount in the salary text. Unusual formats (for example a monthly salary) would be treated as yearly.
- US-05's remaining unbuilt subtasks (date posted filter, an API returning filter options) were not implemented.

## Known follow-ups

- Push `feature/job-posting-statistics`, open a pull request into `dev`, and have another team member review it (Sprint 4 guideline 5.2).
- Close US-16 (#32) after the pull request is merged and move it off Backlog on the project board.
- Submit this log as a PDF in `AI_Log/Ethan/`, as required by the Sprint 4 guidelines.
- Capture the US-05 screenshot (`AT-05.1-step1.png`) and update the open US-05 subtasks on the board.

## AI contribution statement

Claude Code helped review the backlog and project board, fix US-16's labels, assign and close its tasks, plan US-16 against the Sprint 4 guidelines, implement the database, API, cache and statistics panel, write 41 automated tests, and draft and revise the acceptance-test document. For US-05 it reviewed the existing search and filters, added the minimum salary filter with 4 tests, and drafted the US-05 acceptance-test document. The contributor confirmed TA approval, set the scope (including response and offer rates), made the board and labelling decisions, corrected the acceptance steps, performed the manual walkthrough and captured the screenshots. The contributor remains responsible for confirming that the recorded manual results match the walkthrough.
