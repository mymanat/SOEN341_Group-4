# Sprint 2 AI Usage Log: Resume Upload

**Contributor:** Ethan R
**AI tools:** ChatGPT / Codex (repository inspection and implementation); Claude by Anthropic (prompt engineering and plan review)
**Feature:** Private, single-resume management for `JOB_SEEKER` accounts  
**Period:** Sprint 2

## Purpose of AI assistance

AI was used to inspect the existing project, propose and implement the resume feature, explain the code, and help interpret merge, dependency-audit, and SonarCloud feedback. Claude was used before implementation to design the prompts given to Codex: it suggested discovery prompts, helped interpret Codex's findings, proposed requirement decisions, and drafted the final feature prompt. The team member reviewed the suggestions, made product and scope decisions, and checked the resulting application.

## Prompt design with Claude (Anthropic)

The entries below summarize the Claude conversation; they are not verbatim transcripts of every message. Claude did not have access to the repository or the implemented code. It only saw the text the contributor pasted from Codex's responses and the project overview.

1. **Prompt strategy and discovery prompts**
   - **Prompt summary:** Asked how to prompt Codex in VS Code to build a resume upload feature linked to the job applicant account, and what could be run first to fill gaps in Claude's knowledge of the project.
   - **AI output used:** A staged approach (discovery, then plan, then feature prompt) and five read-only discovery prompts covering project overview, authentication and roles, the profile feature, file handling and storage, and gaps and risks. The contributor ran these in Codex (see entry 1 under "Prompts submitted and outputs used").

2. **Review of Codex's discovery output**
   - **Prompt summary:** Pasted each of Codex's five discovery responses in turn and asked Claude to hold conclusions until all were in.
   - **AI output used:** Per-response notes and a combined summary. Key findings: the README's claim of Prisma conflicts with the code (`better-sqlite3` with raw SQL); there are no tests; `requireAuth` checks login only, with no role-based authorization; `JOB_SEEKER` and `RECRUITER` are the real role names rather than "employer"; `routes/profile.js` and `controllers/profileControllers.js` are not mounted; there is no existing upload or storage code; and there is a possible `initDb.js` / `initDB.js` casing mismatch. Claude took Codex's description of these files at face value. The contributor later corrected one point: Claude, relaying Codex's report, said `profile.js` duplicated the `auth.js` routes, but the contributor found both files are empty.

3. **Requirement decisions and first feature prompt**
   - **Prompt summary:** Asked Claude to answer Codex's open questions (file types, size limit, resume count, visibility, storage, metadata, access method, account scope, upload experience) and to write the feature prompt.
   - **AI output used:** Recommended decisions (PDF/DOCX, 5 MB, one resume per applicant, owner-only access, local disk behind a small storage layer, authenticated download, `JOB_SEEKER` only) and a first structured prompt with a "plan before coding, wait for approval" step. The contributor adopted these decisions except where simplified below.

4. **Scope and extensibility refinement**
   - **Prompt summary:** Asked whether the prompt covered the decisions, whether it left room for a future employer profile type (to be built by another team member), and whether the plan step was still needed. Later asked whether to use, delete, or leave the empty `profile.js` and `profileControllers.js` files.
   - **AI output used:** A revised prompt with a minimal-footprint rule, role names defined in one place, and a single access-check point. For the empty files, Claude advised leaving them untouched because they belong to the team, and suggested checking git history. The contributor decided the employer work was outside their scope.

5. **Simplified consolidated prompt**
   - **Prompt summary:** Supplied the updated project overview and asked for the simplest possible implementation, combining the design and plan into one prompt for Codex.
   - **AI output used:** A single prompt with project facts, plan-first instruction, backend and frontend requirements, and a manual test checklist. Simplifications included a ZIP-signature-only DOCX check, helper functions at the top of the controller instead of a separate storage module, and no new dependency other than `multer`. It also added protections drawn from the project overview: keep the resume row ID stable on replace because `applications.resume_id` references it, return 409 when deleting a resume used by an application, and avoid modifying `initDB.js`, which can delete the database. This prompt was submitted to Codex (see entry 2 below).

6. **AI usage log update**
   - **Prompt summary:** Asked Claude to extend this log to cover its use in the conversation, following the existing format.
   - **AI output used:** This section and the related edits to the header, decisions, and follow-ups.

## Prompts submitted and outputs used

The entries below summarize the prompts from the conversation; they are not verbatim transcripts of every message.

1. **Project and authentication discovery**
   - **Prompt summary:** Explore the repository without changing files; explain its stack, structure, local run/test instructions, database, authentication flow, account roles, profiles, and existing file-storage support.
   - **AI output used:** Repository walkthroughs identifying the React/Express application, SQLite with `better-sqlite3` and raw SQL, session-based authentication, and the existing role names. The walkthrough informed the implementation plan.

2. **Feature requirements and implementation plan**
   - **Prompt summary:** Plan a `JOB_SEEKER` resume feature to upload, replace, download, and delete one private resume. Use the existing backend and SQLite conventions; restrict endpoints by session and role; allow PDF/DOCX up to 5 MB; store files outside static paths; keep the UI separate; and wait for approval before coding. The prompt was drafted with Claude's help (see "Prompt design with Claude").
   - **AI output used:** A file-by-file plan covering a resume table, protected API routes, file storage, and a dedicated React page. Implementation began only after the user said “GO!”.

3. **Implementation and code comments**
   - **Prompt summary:** Implement the approved feature with a small footprint, brief comments, no recruiter functionality, and no changes to login or registration.
   - **AI output used:** Resume endpoints, role middleware, SQLite metadata persistence, private disk storage, and the resume management UI. Comments were added to explain important flow and security decisions.

4. **UI refinements**
   - **Prompt summary:** Refine the page into empty and current-resume states; keep the title and controls in the white card; center the title; add a small blue “Add your resume” label; and reduce the title size.
   - **AI output used:** Updates to `ResumeUpload.jsx` and `ResumeUpload.css` to match the requested layout and retain the project’s button styling.

5. **Code explanation and CI troubleshooting**
   - **Prompt summary:** Explain the feature for a developer with minimal JavaScript experience; diagnose a push/merge issue; interpret the package-lock conflict, audit report, and SonarCloud findings.
   - **AI output used:** A walkthrough of the feature’s files and request flow; identification of the malformed/conflicted lockfile; explanation that `body-parser@2.3.0` was the audited vulnerable transitive dependency; and interpretation of SonarCloud’s cognitive-complexity and duplication conditions.

6. **SonarCloud duplication follow-up**
   - **Prompt summary:** Identify repeated code in the feature and reduce duplication while retaining behavior.
   - **AI output used:** A shared `handleApiError` helper in `client/src/pages/ResumeUpload.jsx`, replacing repeated 401/403 redirects and fallback error handling in the page’s request handlers.

## Human review, validation, and modifications

- The contributor set the scope: one resume per job seeker, owner-only access, and no recruiter endpoints or recruiter access.
- The contributor chose the final shape of the Claude-drafted prompt: simplified it for minimal code, kept employer features out of scope because another team member owns them, and decided to leave the empty `profile.js` and `profileControllers.js` files alone.
- The contributor checked Claude's relayed claims against the repository and corrected at least one (the empty placeholder files).
- The contributor iteratively reviewed the UI and requested specific layout changes; the implementation was adjusted to those decisions.
- The contributor clarified that excessive file validation could be omitted. As a result, DOCX validation checks the extension and ZIP signature; it does not inspect the archive for `[Content_Types].xml` or a `word/` entry. This is a known limitation. Claude's earlier prompt draft had proposed the stronger check; the simplified prompt removed it.
- The contributor reported that the resume feature worked successfully in their environment.
- During local troubleshooting, frontend lint and production build completed successfully. Backend source syntax checks completed successfully. The backend test command was attempted before Vitest was available locally and could not run at that time.
- The contributor ran `npm.cmd audit fix` and reported that the audit then showed zero vulnerabilities. The initial report identified a high-severity `body-parser` issue inherited through Express.
- SonarCloud first reported cognitive complexity of 16 against a limit of 15 for `uploadResume`; the database insert/update logic was extracted into `saveResumeDetails` to reduce that function’s complexity.
- SonarCloud then reported 6% duplication on new code against a 3% limit. The repeated client-side API error handling was consolidated into `handleApiError`. The resulting SonarCloud analysis has not been confirmed in this log.
- `git diff --check` was run after the latest UI error-handling change and reported no whitespace errors (it displayed a line-ending notice). No test suite was run for that change.
- Claude's prompts, recommendations, and security suggestions (for example, owner-only access, random server-generated filenames, and the CSRF note) were not tested by Claude. Whether the implemented code follows them was confirmed only through the contributor's own review and testing.

## Decisions and rationale

- **SQLite metadata plus private disk files:** This matches the existing SQLite/raw-SQL backend and keeps resume bytes out of the public client directory.
- **Session-derived ownership and role middleware:** The API does not accept a user ID from the browser, and all resume endpoints require authentication and `JOB_SEEKER` role access.
- **One database row per user:** A unique `user_id` represents the single active resume and supports replacing its metadata while preserving the row ID used by applications.
- **Small shared error helper in the page:** Reusing the redirect/error behavior reduces duplicated code while retaining endpoint-specific fallback messages.
- **Validation scope tradeoff:** PDF signature and DOCX ZIP signature checks are performed on the server; full DOCX archive inspection was left out to keep the feature small, as allowed by the contributor.
- **Discovery before implementation:** Running read-only discovery prompts first exposed README inaccuracies, the missing role-based authorization, and the unmounted placeholder files, so the feature prompt could reference the real code structure.
- **Plan-then-approve workflow:** The prompt required Codex to present a plan and wait for approval, so the contributor could check the planned files and dependencies before any code was written.
- **Leaving shared and placeholder files alone:** Employer profile work belongs to another team member, so the feature keeps its changes in new files and makes only minimal edits to shared ones.

## Known follow-ups

- Re-run SonarCloud on the pushed commit to confirm whether duplication is now within the 3% limit.
- The requested profile-page-only resume link was not added; the current navbar link is visible to all account roles, while backend middleware still protects the endpoints.
- If deleting a disk file fails after its database row is removed, the disk file can be orphaned. If deleting an old file fails during replacement, that old file can also remain on disk.
- Claude's discovery notes flagged unrelated issues that were not fixed in this feature: the `users.role` default of `SEEKER` does not match the registered role names; `getProfile` returns `user.userName` although the column is `username`; the `initDb.js` / `initDB.js` casing may break `db:init` on case-sensitive systems; and sessions use the default in-memory store.
- Claude noted that the session cookie sets no `sameSite` value and there is no CSRF protection, so state-changing resume endpoints may be exposed to CSRF. This was not changed in this feature.

## AI contribution statement

AI generated implementation suggestions, code, comments, explanations, and troubleshooting guidance. Codex produced the repository analysis and code. Claude produced the discovery prompts, the analysis of Codex's findings, the recommended requirement decisions, and the feature prompt given to Codex. The contributor supplied the requirements, selected the scope and validation tradeoffs, reviewed the UI, reported local feature behavior, handled dependency installation/audit commands, and decided which recommendations to adopt. AI-generated code and analysis should not be treated as independently verified beyond the validation activities listed above.
