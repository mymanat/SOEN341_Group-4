# Sprint 3 AI Usage Log

**Contributor:** Ethan R  
**AI tool:** ChatGPT / Codex  
**Period:** Sprint 3  
**Stories covered:** US-08, Favorite Job Postings; US-12, Recruiter Application Management

## Purpose of AI assistance

Codex helped with US-08 favorite support using the application's existing saved-jobs feature, its acceptance-test documentation, and manual testing guidance. For US-12, Codex reviewed the recruiter application workflow, drafted an acceptance-test document, and added and ran backend validation coverage for past interview times. The contributor selected the scope, clarified the documentation format and expected outcomes, reviewed the work, and directed what should be recorded.

## Prompts submitted and outputs used

The entries below summarize the conversation; they are not verbatim transcripts.

### US-08: Favorite job postings

1. **Identify the story and tasks**
   - **Prompt summary:** Ask for the title and tasks for US-08, then clarify that “tasks” refers to the story's sub-issues.
   - **AI output used:** Retrieved the US-08 story title and listed its five tasks and sub-tasks from the project repository.

2. **Add favorite support to existing saved jobs**
   - **Prompt summary:** Complete US-08, then clarify that saved jobs already existed and request only favorites, with favorites displayed first.
   - **AI output used:** Inspected the database schema/migration helper, notification controller/routes, Home page, job-details page, and related tests. Added persistent favorite state and a migration for existing databases, a job-seeker-only favorite API operation, favorite controls in Saved jobs and job details, and favorite-first ordering in the API and visible list. Existing save/remove behavior was retained.

3. **Create US-08 acceptance documentation and testing guidance**
   - **Prompt summary:** Create an acceptance-test document in the repository's existing format; revise its Observed fields to describe visible behavior; add per-step screenshot sections; explain how to capture screenshots and inspect request status.
   - **AI output used:** Drafted `documentation/acceptance-tests/US-08/README.md` for saving/removing, favoriting/unfavoriting, ordering, and role visibility. Existing screenshot files were linked. The contributor directed the PASS results and asked that Observed text describe only visible behavior.

### US-12: Recruiter application management and validation

1. **Inspect the story and implementation**
   - **Prompt summary:** Create an acceptance-test document like US-08 and include passing validation results.
   - **AI output used:** Looked up US-12 (#28) and its task issues (#261–#264), then reviewed the recruiter dashboard, application list/status controllers, routes, and existing tests. Identified scenarios for viewing owned applications, updating statuses, interview invitations, and access/validation checks.

2. **Add interview-time validation coverage**
   - **Prompt summary:** Document US-12 validation testing and report which checks pass.
   - **AI output used:** Added a backend test verifying a past interview time is rejected, the application remains unchanged, and no notification is created. Added the test result and suite references to `documentation/acceptance-tests/US-12/README.md`.

## Human review, decisions, and modifications

- For US-08, the contributor clarified that saving/removing jobs was already implemented. Work was limited to adding favorites and making them appear above non-favorites, with the existing save-time ordering retained within each group.
- For US-08 documentation, the contributor requested that the Observed column contain only visible outcomes, that each scenario include screenshots by step, and that the listed acceptance scenarios show passing results. The contributor supplied/captured the screenshot files linked in the US-08 folder.
- For US-12, the contributor requested an acceptance document with the US-08 format and passing validation results. The document records automated API passes and leaves screenshot prompts for browser evidence.
- Codex did not independently perform browser acceptance walkthroughs for either story. The US-08 manual outcomes/screenshots reflect the contributor's requested and recorded results. US-12's browser walkthrough and screenshots remain unrecorded; its PASS results refer to the automated API tests.

## Validation and test results

### US-08

- `npm.cmd test -- --run tests/notifications.test.js` — **19 tests passed** on 2026-11-16. Coverage includes saved-job behavior, favorite updates, access/validation checks, persistence, and favorite-first ordering.
- `npm.cmd run build` in `client` — production build succeeded on 2026-11-16.
- Client UI tests were not run because the client installation did not provide `vitest`; a run using the server's Vitest installation could not start because `jsdom` was unavailable.
- `git diff --check` reported no whitespace errors for the US-08 changes; Git displayed a line-ending conversion notice.

### US-12

- `npm.cmd test -- --run tests/recruiter.test.js` — **45 tests passed** on 2026-11-19. Coverage includes recruiter application listing, ownership, empty results, and recruiter route access.
- `npm.cmd test -- --run tests/notifications.test.js` — **20 tests passed** on 2026-11-19. Coverage includes application status notifications, interview invitations, unchanged statuses, role/ownership restrictions, and the past-interview-time validation test.
- `npm.cmd run build` in `client` — production build succeeded on 2026-11-19.
- `npm.cmd test -- --run src/pages/Recruiter.test.jsx` could not run because `vitest` was not recognized in the client installation. The UI test results are therefore unverified in this checkout.
- The US-12 acceptance document records automated API results; Codex did not perform the manual browser walkthrough. Its screenshot entries are prompts for evidence to capture.

## Decisions and rationale

- **Reuse the existing saved-job record for US-08 favorites:** Favorite state belongs to a seeker's saved job, and an unsaved job cannot be favorited.
- **Keep ordering consistent:** The API sorts favorites first for reloads; the Home page reorders the list immediately after a favorite toggle. Save time and job ID order items within each group.
- **Use the signed-in user for ownership:** Favorite updates are associated with the session user and limited to job seekers.
- **Validate past interview times for US-12:** An invalid time must not change the application status or create a candidate notification.
- **Separate automated validation from manual acceptance evidence:** Passing API tests do not establish that a browser walkthrough occurred; screenshot evidence is recorded only when captured.

## Known follow-ups

- Install the client test dependencies and run the recruiter/Home/job-details UI test suites.
- Complete the US-12 browser walkthrough and replace its screenshot prompts with captured evidence.
- Confirm the US-08 acceptance document's remaining screenshot prompts are replaced or removed as appropriate.

## AI contribution statement

Codex helped inspect the project and issue structure, implement US-08 favorite persistence/API/UI behavior and favorite-first ordering, draft both acceptance-test documents, and add US-12 past-interview-time validation coverage. The contributor set the feature/documentation scope, directed the acceptance-test format and outcomes, reviewed the work, and supplied/captured the US-08 screenshots. The contributor remains responsible for confirming that manual results and screenshots match the actual walkthrough. The client UI tests were unavailable locally and are not represented as passing.
