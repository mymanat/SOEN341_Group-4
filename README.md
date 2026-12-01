# CareerConnect

**SOEN 341 — Software Process | Concordia University | Fall 2026 | Group 4 | Sprint 4**

CareerConnect is a full-stack job search and application tracking platform that connects job seekers with recruiters. It centralizes professional profiles, resumes, job discovery, applications, recruitment workflows, notifications, analytics, and AI-assisted career tools.

[GitHub Issues](https://github.com/mymanat/SOEN341_Group-4/issues) ·
[Pull Requests](https://github.com/mymanat/SOEN341_Group-4/pulls) ·
[CI Workflows](https://github.com/mymanat/SOEN341_Group-4/actions)

> **Project status:** Sprint 4 integration snapshot — November 30, 2026. This document describes the functionality available on the `dev` branch. Use `dev` to evaluate the latest integrated features until the Sprint 4 release is merged into `main`.

## Table of contents

- [Implemented features](#implemented-features)
- [AI-enhanced features](#ai-enhanced-features)
- [Technology stack](#technology-stack)
- [Repository structure](#repository-structure)
- [Getting started](#getting-started)
- [API reference](#api-reference)
- [Testing and continuous integration](#testing-and-continuous-integration)
- [Software quality and collaboration](#software-quality-and-collaboration)
- [Sprint documentation and AI transparency](#sprint-documentation-and-ai-transparency)
- [Known limitations](#known-limitations)
- [Team members](#team-members)

## Implemented features

### Sprint 1 — Authentication and professional profiles

- Secure registration and login for job seekers (`JOB_SEEKER`) and recruiters (`RECRUITER`), with password hashing, session-based authentication, logout, and role-based authorization.
- Create, view, and edit professional profiles, including name, location, biography, skills, experience, and education.
- Shared React navigation and a client/server architecture with protected routes.

### Sprint 2 — Resume management, job search, and applications

**Resume management**

- Upload, download, replace, and delete PDF or DOCX resumes (maximum 5 MB).
- Validate file types, signatures, size, and ownership. Resume files are stored privately on the server.
- Preserve the resume ID on replacement; prevent deletion when a submitted application references the resume.

**Job search and listings**

- Browse open postings and search by keyword, title, company, or description.
- Filter by location, category, and employment type; paginate results ordered by newest posting.
- View job descriptions, requirements, company, location, salary (when provided), and application deadlines.
- Exclude closed postings from public job discovery.

**Application submission and tracking (US-06 / US-07)**

- Apply to an open job with an optional resume and cover letter (up to 2,000 characters).
- Receive submission confirmation and prevent duplicate applications or attachment of another user's resume.
- Track the recruiter-managed status: **Applied → Under Review → Interview → Offered / Rejected**. Status changes are recorded in the application history; the available statuses are not a mandatory linear sequence.
- View an individual's applications and status history, withdraw an application, and reapply when the job remains open.

### Sprint 3 — Recruiter workspace, analytics, notifications, and resume feedback

**Recruiter dashboard and job posting management (US-09 / US-10 / US-12 related workflows)**

- Create, edit, close, and manage owned postings from the recruiter workspace.
- Filter the recruiter's posting overview by open or closed status.
- Review applications for owned jobs, including the candidate's name, email, application date, and submitted cover letter.
- Update applicant status and optionally schedule a future interview.
- Configure or remove application deadlines. Closed postings disappear from public search but remain visible in the recruiter's posting history with existing applications preserved.
- Enforce recruiter role and posting/application ownership on protected endpoints.

**Application analytics and history dashboard (US-18)**

- View an application status breakdown, including Pending (Applied + Under Review), Interview, Offered, and Rejected.
- Review all applications, sort by date, filter by status, and view interview times and status history.
- Analyze application activity grouped by week or month over 30 days, 90 days, 180 days, 365 days, or all time.

**Notifications and reminders**

- Notify recruiters when a new application is successfully submitted.
- Notify job seekers of application status updates and interview invitations.
- Save and favorite jobs, and receive reminders within 48 hours of their application deadlines.
- List notifications, display an unread count in the navigation, and mark individual notifications or all notifications as read.
- Prevent duplicate event notifications; deadline reminders are generated when notification endpoints are requested rather than by a separate scheduled background worker.

**AI-powered resume feedback (US-15)**

- Analyze an uploaded resume and display a readiness score, summary, strengths, and improvement recommendations.
- Persist feedback for the authenticated job seeker. Use OpenAI when configured, or the local rule-based analyzer without an API key.

### Sprint 4 — AI enhancements, additional functionality, and quality

- **AI cover letter generation (US-17):** Generate a job-specific cover letter using the job description, professional profile, and optionally the uploaded resume. Edit, save, retrieve, and submit the letter through the existing application flow.
- **AI job matching recommendations (US-19):** Rank relevant open jobs by detected skill matches and provide explanations, matching qualifications, and skill gaps. Access the Recommended page from the job seeker's navigation.
- **Job posting statistics (US-16):** Show unique job seeker views, applicant counts, competition level, recruiter response rate, and offer rate for individual postings. Hide rates until at least five applications exist and expose only aggregate statistics.
- **Enhanced job filtering (US-05):** Filter open postings by minimum annual salary in addition to keyword, location, category, and employment type. Hourly salaries are annualized using 2,080 hours per year; salary ranges use their starting amount.
- Expanded automated tests, acceptance-test evidence, code review, and maintenance work across the application.

## AI-enhanced features

CareerConnect implements three complementary AI-assisted workflows. All can be demonstrated without a paid API key through local fallback logic. The fallback modes are deterministic or template-based and are not LLM-generated content.

| Feature | Input | Output | Local fallback |
| --- | --- | --- | --- |
| Resume feedback (US-15) | Text extracted from a PDF or DOCX resume | Score from 0–100, summary, strengths, improvements | Rule-based assessment of resume sections, action verbs, metrics, and length |
| Cover letter generator (US-17) | Job title, company, description, requirements, profile, optional resume | Editable, personalized cover letter | Job-specific English template with keyword matching and profile details |
| Job recommendations (US-19) | Candidate profile, optional extracted resume, eligible open postings | Match score, relevant skills, missing skills, explanation, qualifications | Deterministic skill matching and local explanations |

### Implementation and configuration

- The backend uses `pdf-parse` and `mammoth` to extract PDF and DOCX text.
- OpenAI requests are made server-side using native `fetch()`. The optional `OPENAI_API_KEY` and `OPENAI_MODEL` settings are shared by all three features; the default model configured in the services is `gpt-4o-mini`.
- Resume feedback requests structured JSON from the model.
- Cover letter prompts explicitly prioritize the selected posting, limit output length, and instruct the model not to invent qualifications. One private draft per job seeker and job is stored separately from submitted applications. The generation endpoint limits requests to five per user per minute and handles timeouts and invalid responses.
- Job matching calculates scores locally from recognized skills, independently of the LLM. OpenAI enriches the highest-ranked job recommendations with explanations and qualifications. The UI displays up to five positive-score matches. The service excludes previously applied-to postings and uses session caching to avoid repeated requests for unchanged inputs.
- When the API key is absent, all three features use their local algorithms. Recommendations also fall back when the external AI request fails; the resume feedback and cover letter services report configured provider failures rather than silently claiming successful LLM output.

### Validation, privacy, and limitations

- Only an authenticated job seeker may generate or retrieve their own resume feedback, drafts, and recommendations.
- Cover letter generation uses the resume only when the user selects that option. Including a resume for generation and attaching it to a submitted application are independent actions.
- With OpenAI configured, relevant profile/job information and applicable extracted resume text are sent to the external provider. Do not upload a real resume for testing without the user's knowledge and authorization; use fictional demonstration data.
- The API key belongs in the backend environment, never in frontend code or committed files.
- Users should review generated content before submission. Neither the resume score nor job match percentage is an objective measurement of hiring probability.
- The local matching vocabulary is finite; aliases, ambiguous terms, and skills outside the list may affect scores. The documented recommendation validation includes expected-failure cases for known limitations.
- Validation includes mocked provider responses, missing or unreadable resumes, authorization and user isolation, sparse candidate data, failure handling, draft persistence, and matching/ranking behavior. See the linked acceptance-test records below for evidence and limitations.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 8, React Router, Axios, CSS |
| Backend | Node.js 22, Express 5, CommonJS JavaScript |
| Database | SQLite (`better-sqlite3`) |
| Authentication | `express-session`, `bcryptjs`, role-based middleware |
| Resume handling | Multer, `pdf-parse`, Mammoth |
| AI | OpenAI Chat Completions API, local rule-based fallbacks |
| Testing | Vitest, Supertest, React Testing Library, jsdom |
| Quality and automation | ESLint, GitHub Actions, SonarQube Cloud PR analysis |
| Collaboration | Git, GitHub Issues, Pull Requests, project board |

## Repository structure

```text
SOEN341_Group-4/
├── .github/workflows/ci.yml        # Continuous integration
├── AI_Log/                        # Individual AI usage records and reports
├── client/
│   ├── src/
│   │   ├── components/            # Navigation, job cards, statistics, route guards
│   │   ├── pages/                 # Job seeker and recruiter pages
│   │   ├── utils/                 # Shared formatting, dashboard, matching helpers
│   │   ├── test/                  # Frontend test setup
│   │   └── App.jsx                # React routes
│   ├── vite.config.js
│   └── package.json
├── server/
│   ├── config/db.js               # SQLite connection
│   ├── controllers/              # Request validation and application logic
│   ├── database/                 # Schema, initialization, seed scripts
│   ├── middleware/               # Authentication and role checks
│   ├── routes/                   # Express API routes
│   ├── services/                 # AI, notifications, reminders, job statistics
│   ├── tests/                    # Backend unit and API tests
│   ├── uploads/resumes/          # Runtime private resume storage
│   ├── vitest.config.mjs
│   ├── .env.example
│   └── server.js
├── documentation/                # Meeting minutes, contributions, acceptance tests
└── README.md
```

The SQLite schema includes users, profiles, resumes, jobs, applications, application status history, saved jobs, notifications, resume feedback, cover letter drafts, and job view records.

## Getting started

### Prerequisites

- Node.js 22 and npm (the version used in CI).
- Git and access to this repository.
- No external database server is required.

### 1. Clone the repository

```bash
git clone https://github.com/mymanat/SOEN341_Group-4.git
cd SOEN341_Group-4
git switch dev
git pull origin dev
```

### 2. Configure and start the backend

In a terminal at the repository root:

```bash
cd server
npm ci
```

Create `server/.env` from `.env.example` if it does not already exist.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS / Linux / Git Bash:

```bash
cp .env.example .env
```

Set the environment variables in `server/.env`:

```dotenv
SESSION_SECRET=replace-with-a-long-random-local-secret
PORT=3000

# Optional: leave empty for offline/local AI fallback
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
```

Use a unique random session secret. Leave the OpenAI key empty unless you have an authorized, valid API key. Restart the backend after changing environment variables. Never commit `.env`, private resumes, or the development database.

Initialize SQLite, optionally seed demonstration data, and start Express:

```bash
npm run db:init
npm run db:seed
npm run dev
```

- The local database is `server/database/careerconnect.db`.
- The seed command creates demonstration jobs and a development recruiter account when needed. Do not use demonstration accounts in production.
- The API runs by default at <http://localhost:3000>. The root endpoint returns a JSON message containing `CareerConnect API running`.

### 3. Start the frontend

Open a second terminal at the repository root:

```bash
cd client
npm ci
npm run dev
```

Open <http://localhost:5173> (or the URL printed by Vite). The frontend proxies `/api` requests to `http://127.0.0.1:3000`. For a custom backend port, set `API_PROXY_TARGET` in `client/.env.local` and restart Vite.

### 4. Demonstration workflow

**Job seeker**

1. Register or log in as a job seeker and complete the professional profile.
2. Upload a PDF or DOCX resume; generate resume feedback.
3. Search jobs using filters, inspect a posting's statistics, and save or favorite a job.
4. Open Recommended jobs to review matching scores and skill suggestions.
5. Select a job, open Apply, and generate a cover letter with or without the resume.
6. Edit and save the draft; reopen the dialog and load the draft.
7. Submit the application and review the Home page, Dashboard, and notifications.

**Recruiter**

1. Log in with a recruiter account.
2. Create or edit a job posting and configure a deadline.
3. Review received applications and expand submitted cover letters.
4. Update a candidate's status, optionally scheduling an interview.
5. Confirm that the job seeker receives the notification and updated status history.
6. Close the posting and verify that it no longer appears in public search.

## API reference

The API uses the Express server origin (default `http://localhost:3000`). Protected requests use the session cookie established at login. User identity is obtained from the session.

### Authentication and profiles

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Register an account |
| POST | `/api/auth/login` | Create an authenticated session |
| POST | `/api/auth/logout` | End the session |
| GET / PUT | `/api/auth/profile` | Read or update own profile |
| GET | `/api/auth/user/:username` | Retrieve a profile by username (authenticated) |

### Resumes and AI feedback (job seeker)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/resume` | Retrieve own resume metadata |
| POST | `/api/resume` | Upload or replace resume (multipart field `resume`) |
| GET | `/api/resume/download` | Download own resume |
| DELETE | `/api/resume` | Delete own unreferenced resume |
| POST | `/api/resume/feedback` | Generate resume feedback |
| GET | `/api/resume/feedback` | Retrieve stored feedback |

### Jobs, statistics, and recommendations

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/jobs` | List/search open jobs |
| GET | `/api/jobs/:id` | Open job details |
| GET | `/api/jobs/:id/stats` | Public aggregate job statistics |
| POST | `/api/jobs/:id/view` | Record a unique authenticated job seeker view |
| GET | `/api/jobs/recommendations` | Job seeker recommendations |

Search parameters: `search`, `location`, `category`, `employment_type`, `min_salary`, `page`, `limit`.

Example: `GET /api/jobs?search=developer&location=Montreal&min_salary=60000&page=1&limit=10`.

### Applications and analytics

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/jobs/:id/apply` | Submit an application |
| DELETE | `/api/jobs/:id/apply` | Withdraw own application |
| GET | `/api/applications/me` | List own applications; optional status and sort filters |
| GET | `/api/applications/me/analytics` | Application status breakdown and activity |
| GET | `/api/applications/:id` | Own application details and history |

Application submission body (both fields optional):

```json
{
  "coverLetter": "I am interested in this position.",
  "resumeId": 1
}
```

Successful submission returns HTTP 201; duplicate submissions return HTTP 409. Analytics accepts `range=30d|90d|180d|365d|all` and `interval=week|month`.

### AI cover letters (job seeker)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/jobs/:id/cover-letter/generate` | Generate and save a private draft |
| GET | `/api/jobs/:id/cover-letter` | Retrieve a saved draft |
| PATCH | `/api/jobs/:id/cover-letter` | Save edited draft text |

Generation body: `{ "includeResume": true }` (false by default).

Draft update body: `{ "coverLetter": "Edited letter text" }`.

Saving a draft does not submit an application. Only the final submitted letter is shown to the recruiter.

### Recruiter workspace

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET / POST | `/api/recruiter/jobs` | List owned postings or create a posting |
| GET / PUT | `/api/recruiter/jobs/:id` | Retrieve or edit an owned posting |
| PATCH | `/api/recruiter/jobs/:id/status` | Close an owned posting |
| PATCH | `/api/recruiter/jobs/:id/deadline` | Set or remove application deadline |
| GET | `/api/recruiter/applications` | List applications for owned postings |
| PATCH | `/api/recruiter/applications/:id/status` | Change applicant status and optional interview time |

Example status update:

```json
{
  "status": "Interview",
  "interviewAt": "2026-12-05T15:00:00Z"
}
```

If supplied, the interview time must be a future ISO-8601 timestamp with timezone and is only allowed for Interview status.

### Notifications and saved jobs

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/notifications` | List own notifications (paginated) |
| GET | `/api/notifications/unread-count` | Get unread count |
| PATCH | `/api/notifications/:id/read` | Mark one notification as read |
| PATCH | `/api/notifications/read-all` | Mark all own notifications as read |
| GET | `/api/notifications/saved-jobs` | List saved jobs |
| POST / DELETE | `/api/notifications/saved-jobs/:jobId` | Save or remove a job |
| PATCH | `/api/notifications/saved-jobs/:jobId/favorite` | Set favorite state (`isFavorite` boolean) |

## Testing and continuous integration

### Backend tests

Run commands **inside the `server/` directory**, not the repository root:

```bash
cd server
npm test
npm run test:watch
```

The backend Vitest configuration sets `DB_PATH=:memory:` to isolate tests from the development SQLite database. Running Vitest from the wrong directory can bypass this configuration and modify persistent test or development data.

Backend tests cover authentication-related flows, applications, job search and salary filters, job details, recruiter operations, notification events and reminders, resume feedback, cover letters, job statistics, recommendations, and validation.

### Frontend tests

From a separate terminal at the repository root:

```bash
cd client
npm test
npm run lint
npm run build
```

Frontend tests exercise React components and pages, route guards, navigation, job search, application details, recruiter workflows, analytics, job statistics, and recommendations.

### Continuous integration pipeline

The [GitHub Actions workflow](.github/workflows/ci.yml) runs on pushes to `main` and `dev` and on pull requests targeting either branch.

| Frontend checks | Backend checks |
| --- | --- |
| Install dependencies | Install dependencies and rebuild native SQLite module |
| ESLint | JavaScript syntax checking |
| Vitest | Initialize database and run Vitest |
| Production React build | HTTP smoke test |

CI uses Node.js 22 with npm caching. SonarQube Cloud analysis is reported through PR checks; consult the corresponding pull requests and analysis reports for the current quality-gate status.

### Acceptance tests and recorded results

Acceptance tests, supporting evidence, and reproduction instructions are organized in [documentation/acceptance-tests/](documentation/acceptance-tests/). Selected Sprint 4 evidence:

| User story | Evidence |
| --- | --- |
| US-05 — Salary filtering | [Acceptance tests](documentation/acceptance-tests/US-05/README.md) |
| US-16 — Job posting statistics | [Acceptance tests](documentation/acceptance-tests/US-16/README.md) |
| US-17 — AI cover letter generation | [Acceptance tests](documentation/acceptance-tests/US-17/README.md) |
| US-19 — AI-powered job recommendations | [Acceptance tests](documentation/acceptance-tests/US-19/README.md) |

The US-19 recorded test logs dated November 30, 2026 show **284 backend tests passed with 3 expected failures** and **115 frontend tests passed**. These are recorded results from the recommendation feature validation, not a guarantee that every later branch or CI run passes. The expected failures document known matching limitations; see the detailed US-19 validation report and the latest Actions results.

## Software quality and collaboration

The team follows a Gitflow-inspired workflow:

- `main`: release-ready branch.
- `dev`: integration branch.
- `feature/*`: feature development branches.
- `hotfix/*`: urgent release fixes.

Feature branches are reviewed through pull requests into `dev`; a release PR integrates `dev` into `main`. Team process guidance calls for one approval on feature-to-dev PRs and two approvals on dev-to-main PRs, subject to current branch protection.

Sprint 4 quality activities include automated testing, peer review, linting, maintenance and static-analysis remediation. PR reviews should address correctness, security, maintainability, performance, tests, and documentation. Link remediation commits to the corresponding analysis findings and retain review evidence in GitHub.

User stories, task assignments, backlog, acceptance criteria, and sprint planning are tracked through GitHub Issues and the project board.

## Sprint documentation and AI transparency

- [Documentation](documentation/): meeting minutes, team contributions, and acceptance-test evidence.
- [AI_Log](AI_Log/): individual AI usage records and personal sprint reports. AI-assisted contributions should record prompts, outputs, modifications, validation, and final decisions.
- [Pull Requests](https://github.com/mymanat/SOEN341_Group-4/pulls): feature reviews, integration history, and maintenance evidence.
- [Actions](https://github.com/mymanat/SOEN341_Group-4/actions): automated test, build, and smoke-test execution.

Sprint 3 focused on integration of the remaining core features and initial generative AI functionality. Sprint 4 focuses on finalizing the platform and AI features, validation, repository organization, code quality, and maintenance. Acceptance-test results, team sprint summary reports, individual contribution logs, meeting minutes, AI usage reports, and static-analysis evidence support the course evaluation; source code alone does not replace these deliverables.

## Known limitations

- Recruiter posting filters are implemented for open/closed postings. Applicant status/date filtering is not exposed in the inspected recruiter application-list implementation.
- Salary filtering is a minimum annual salary filter; a separate date-posted filter is not implemented by the inspected job search API.
- US-11 (candidate discovery board), US-13 (recruiter messaging), and US-14 (candidate availability calendar) were listed as backlog ideas in the prior README; their dedicated routes and pages were not found in the Sprint 4 integration snapshot. Interview scheduling and in-app notifications are supported.
- Rule-based AI fallback does not reproduce all capabilities of a generative model. Matching scores depend on the recognized vocabulary; different spellings and context can affect accuracy. The cover letter fallback is English-language.
- Sessions, rate-limiting state, and recommendation caching are local to the running application. This setup is intended for course demonstration, not a multi-instance production deployment.

## Team members

- Mymanat Mohammed
- Luciano Lomelin Montalvo
- David Raj Chinnam
- Himesh Premalal
- Louis Racine
- Ethan Rahal
- Hichem Sehabi

**Repository:** [CareerConnect — SOEN341_Group-4](https://github.com/mymanat/SOEN341_Group-4)
