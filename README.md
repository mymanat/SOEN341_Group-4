# CareerConnect

**SOEN 341 — Software Process | Fall 2026 | Sprint 2**

CareerConnect is a web application that brings job searching and job applications into one place. Job seekers can create an account, maintain their professional profile and resume, browse available jobs, submit applications, and view their application status. The platform is being developed incrementally by a seven-member team.
**SOEN 341 — Software Process | Concordia University | Fall 2026 | Group 4 | Sprint 4**

CareerConnect is a full-stack job search and application tracking platform that connects job seekers with recruiters. It centralizes professional profiles, resumes, job discovery, applications, recruitment workflows, notifications, analytics, and AI-assisted career tools.

[GitHub Issues](https://github.com/mymanat/SOEN341_Group-4/issues) ·
[Pull Requests](https://github.com/mymanat/SOEN341_Group-4/pulls) ·
[CI Workflows](https://github.com/mymanat/SOEN341_Group-4/actions)

> **Project status:** This README reflects the implementation on the `dev` branch as of October 26, 2026. Some planned features, particularly recruiter management and a consolidated application-tracking dashboard, are not yet implemented.

## Problem and solution

Job seekers often manage job listings, resumes, and applications across separate websites, emails, and spreadsheets. CareerConnect provides a single interface for discovering opportunities and submitting and following up on applications. Future iterations will expand recruiter-facing workflows.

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

- Apply to an open job while signed in as a job seeker.
- Optionally include a cover letter (up to **2,000 characters**) and an uploaded resume.
- Receive a confirmation after successful submission.
- Prevent duplicate applications to the same job, submissions to closed jobs, and use of another person's resume.
- View application status on the associated job-details page.
- Withdraw an application, then apply again if desired.
- Retrieve a user's application list and individual status history through authenticated API endpoints.
- Store the initial **Applied** status and its history entry transactionally.

The database supports these five application statuses: **Applied**, **Under Review**, **Interview**, **Offered**, and **Rejected**. The current frontend shows the status for an individual job; a consolidated **My Applications** page and a recruiter-driven status-update workflow are not yet available on `dev`.

### Sprint 3 — Application analytics and history (Insights page, US-18)

- **Insights page** (`/dashboard`, linked as **Insights** in the navbar), available to signed-in job seekers only. Recruiters see "Job seeker access required" and signed-out visitors are sent to the login page.
- **Status breakdown:** total applications and the count and share per status. The dashboard shows **Pending** (Applied + Under Review), **Interview**, **Offered** and **Rejected**.
- **Applications over time:** a bar chart grouped weekly (Monday start) or monthly, for the last 30 days, 90 days, 6 months, year, or all time.
- **Application history:** every application with company, applied date and status, with a status filter and newest/oldest sorting.
- **Status timeline:** the Home page "View history" button shows the ordered status history of one application.
- Acceptance-test evidence is in `documentation/acceptance-tests/US-18/README.md`.

### Recruiter candidate board (US-11)

Seekers can opt in on **Profile** using **List my profile on the recruiter candidate board**. The setting saves immediately. The **Candidates** tab lets recruiters browse listed profiles and combine keyword, skill, qualification, experience, and location filters. New and existing profiles start unlisted.

## Planned / in-progress work

- **Recruiter dashboard and posting management:** Create/manage job postings and view received applications. Work begins in Sprint 2 and may continue into Sprint 3.
- **Application tracking improvements:** A unified My Applications page, visible history timeline, and authorized recruiter status updates.
- **Additional backlog ideas:** Saved jobs, application-deadline reminders, and AI-assisted resume feedback or job matching. These are not claimed as implemented Sprint 2 features.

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

### Recruiter candidate discovery

`GET /api/recruiter/candidates` requires a recruiter session. The optional parameters are `search`, `skill`, `qualification`, `experience`, `location`, and `page`. Each page returns up to 24 professional profiles and a `hasMore` flag.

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

Both fields are optional. When provided, `resumeId` must refer to the signed-in user's stored resume. Successful submission returns HTTP `201` with a confirmation message, an application ID, and `status: "Applied"`. Duplicate applications return HTTP `409`.

**Important:** The five application statuses are supported by the database, but there is currently **no recruiter status-update endpoint** in the merged code.

## Testing

The project has automated frontend tests and backend unit/API tests. Backend tests use an **in-memory SQLite database** configured through `DB_PATH=":memory:"` in `server/vitest.config.mjs`, avoiding changes to the local development database.

**Backend** (from `server/`):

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

Current frontend test files cover job search, job details, the Home page, the navbar, recruiter pages, login redirects, and the Insights page (including its route guard and helpers).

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
- US-13 (recruiter messaging) and US-14 (candidate availability calendar) were listed as backlog ideas in the prior README; their dedicated routes and pages were not found in the Sprint 4 integration snapshot. Interview scheduling and in-app notifications are supported.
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
