# CareerConnect

**SOEN 341 — Software Process | Fall 2026 | Sprint 2**

CareerConnect is a web application that brings job searching and job applications into one place. Job seekers can create an account, maintain their professional profile and resume, browse available jobs, submit applications, and view their application status. The platform is being developed incrementally by a seven-member team.

> **Project status:** This README reflects the implementation on the `dev` branch as of November 30, 2026. The user stories still planned are listed under [Planned work](#planned-work).

## Problem and solution

Job seekers often manage job listings, resumes, and applications across separate websites, emails, and spreadsheets. CareerConnect provides a single interface for discovering opportunities and submitting and following up on applications. Future iterations will expand recruiter-facing workflows.

## Implemented features

### Sprint 1 — Foundation and authentication

- User registration and login with **job seeker** and **recruiter** roles.
- Password hashing using `bcryptjs` and session-based authentication using `express-session`.
- Professional profiles stored in SQLite, with a page for viewing and editing profile information.
- Shared React layout, navigation, and client/server architecture.

### Sprint 2 — Resume management

- Upload a PDF or DOCX resume (maximum **5 MB**).
- View resume metadata and download the stored file.
- Replace an existing resume while preserving its database ID.
- Delete a resume unless it is referenced by a submitted application.
- Restrict resume operations to the authenticated job seeker who owns the file.

### Sprint 2 — Job search and listings

- Browse available **open** job postings in a responsive interface.
- Search by keyword across job titles, company names, and descriptions.
- Filter by location, category, and employment type.
- Sort and paginate search results.
- Open a job's detail page to view its description, requirements, salary (when provided), and other information.
- Exclude closed postings from the public job search and detail endpoints.

### Sprint 2 — Job application submission and tracking

- Apply to an open job while signed in as a job seeker.
- Optionally include a cover letter (up to **2,000 characters**) and an uploaded resume.
- Receive a confirmation after successful submission.
- Prevent duplicate applications to the same job, submissions to closed jobs, and use of another person's resume.
- View application status on the associated job-details page.
- Withdraw an application, then apply again if desired.
- Retrieve a user's application list and individual status history through authenticated API endpoints.
- Store the initial **Applied** status and its history entry transactionally.

The database supports these five application statuses: **Applied**, **Under Review**, **Interview**, **Offered**, and **Rejected**. Job seekers see all their applications and each one's status history on the Home page and the Dashboard page (see Sprint 3). Recruiters change an application's status, and can schedule an interview, from the recruiter dashboard. Each change is added to the status history and notifies the job seeker.

### Sprint 3 — Application analytics and history (Dashboard page, US-18)

- **Dashboard page** (`/dashboard`, linked as **Dashboard** in the navbar), available to signed-in job seekers only. Recruiters see "Job seeker access required" and signed-out visitors are sent to the login page.
- **Status breakdown:** total applications and the count and share per status. The dashboard shows **Pending** (Applied + Under Review), **Interview**, **Offered** and **Rejected**.
- **Applications over time:** a bar chart grouped weekly (Monday start) or monthly, for the last 30 days, 90 days, 6 months, year, or all time.
- **Application history:** every application with company, applied date, status and, for interviews, the scheduled interview time, with a status filter and newest/oldest sorting.
- **Status timeline:** the Home page "View history" button shows the ordered status history of one application.
- Acceptance-test evidence is in `documentation/acceptance-tests/US-18/README.md`.

## Planned work

- **US-05:** More job filters (salary range and date posted).
- **US-11:** A board where recruiters can discover job seekers.
- **US-13:** Recruiter messaging with job seekers.
- **US-14:** Applicants' interview availability for recruiters.
- **US-16:** Statistics about a job posting for job seekers.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite 8, React Router, Axios, CSS |
| Backend | Node.js 22, Express 5, CommonJS JavaScript |
| Authentication | `express-session`, `bcryptjs`, role-based route checks |
| Database | SQLite via `better-sqlite3` (**no Prisma ORM**) |
| File uploads | Multer; private resume files stored under `server/uploads/resumes/` |
| Automated testing | Vitest, Supertest, React Testing Library, jsdom |
| CI and code quality | GitHub Actions; SonarQube Cloud check may also run on pull requests |
| Team collaboration | Git, GitHub Issues, Pull Requests, project board, feature branches |

## Repository structure

```text
SOEN341_Group-4/
├── .github/
│   └── workflows/
│       └── ci.yml                    # GitHub Actions CI
├── AI_Log/                           # Team members' AI usage evidence
├── client/
│   ├── src/
│   │   ├── components/               # Navbar, JobCard
│   │   ├── pages/                    # Home, Login, Register, Profile,
│   │   │                             # ResumeUpload, JobSearch, JobDetails
│   │   ├── test/                     # Frontend testing setup
│   │   └── App.jsx                   # React routes
│   ├── vite.config.js
│   └── package.json
├── server/
│   ├── config/db.js                  # SQLite connection
│   ├── controllers/                  # Auth, jobs, applications, resumes
│   ├── database/
│   │   ├── schema.sql
│   │   ├── initDB.js
│   │   ├── seedJobs.js
│   │   └── seedUser.js
│   ├── middleware/                   # Authentication and role checks
│   ├── routes/                       # Express route modules
│   ├── tests/                        # Unit and API/integration tests
│   ├── vitest.config.mjs
│   ├── .env.example
│   └── server.js
├── documentation/                   # Meeting minutes, contributions,
│                                     # and acceptance-test evidence
└── README.md
```

## Getting started

### Prerequisites

- **Node.js 22** and npm (the version used by the project's CI workflow).
- Git.
- A code editor such as VS Code.
- Access to the GitHub repository, which may require team membership.

SQLite runs locally; **no external database server is required**.

### 1. Clone and switch to `dev`

```bash
git clone https://github.com/mymanat/SOEN341_Group-4.git
cd SOEN341_Group-4
git switch dev
git pull origin dev
```

### 2. Set up the backend

Open a terminal in the repository root:

```bash
cd server
npm ci
```

Create a local `.env` file from the example:

**macOS / Linux / Git Bash**

```bash
cp .env.example .env
```

**Windows PowerShell**

```powershell
Copy-Item .env.example .env
```

Edit `server/.env`:

```dotenv
SESSION_SECRET=replace-with-a-long-random-local-secret
PORT=3000
```

Use a unique, sufficiently long random session secret. **Never commit `.env` or a real secret**. The port entry is optional; the backend defaults to `3000`.

Initialize the database and optionally populate it with demonstration job postings:

```bash
npm run db:init
npm run db:seed
```

- `db:init` creates/updates the local SQLite schema in `server/database/careerconnect.db`.
- `db:seed` creates sample job postings and a local development recruiter account if they do not already exist. **Demo accounts are for development only, not production.**
- The backend also calls its database initialization script when it starts.

Start Express:

```bash
npm run dev
```

Backend default: **http://localhost:3000**. Visiting the root (`/`) should return a JSON message containing `CareerConnect API running`.

### 3. Set up the frontend

In a **second terminal**, from the repository root:

```bash
cd client
npm ci
npm run dev
```

Open the address printed by Vite, normally **http://localhost:5173**.

The Vite development server proxies `/api` requests to **http://127.0.0.1:3000** by default, so the frontend and backend should both be running. To use a different backend port, update `PORT` in `server/.env` and set `API_PROXY_TARGET` in a local frontend environment file (for example `client/.env.local`) to match, then restart Vite.

### 4. Try the application

1. Register as a **JOB_SEEKER** and log in.
2. Edit your profile and optionally upload a PDF or DOCX resume.
3. Open **Jobs**, try the keyword/location/category filters, and select a job.
4. Click **Apply**, optionally enter a cover letter or attach the stored resume, and submit.
5. Confirm that the job detail page shows **Applied** and that repeat submissions are prevented.
6. If needed, use **Cancel application** to withdraw, then reapply.

## API reference

Endpoints are relative to the backend origin (default `http://localhost:3000`). Protected endpoints use the **session cookie** established during login. User identity is taken from the session, not from a user ID in the request body.

### Authentication and profiles

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register a job seeker or recruiter |
| `POST` | `/api/auth/login` | Sign in and create a session |
| `GET` | `/api/auth/profile` | Read the signed-in user's profile |
| `PUT` | `/api/auth/profile` | Update the signed-in user's profile |
| `GET` | `/api/auth/user/:username` | Read a profile by username (requires login) |

### Resumes (authenticated job seekers)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/resume` | View own resume metadata |
| `POST` | `/api/resume` | Upload or replace own resume (`multipart/form-data`, field `resume`) |
| `GET` | `/api/resume/download` | Download own resume |
| `DELETE` | `/api/resume` | Delete own resume if not attached to an application |

### Job search

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/jobs` | List/search open jobs; supports `search`, `location`, `category`, `employment_type`, `page`, `limit` |
| `GET` | `/api/jobs/:id` | Get details for one open job |

Example: `GET /api/jobs?search=developer&location=Montreal&page=1&limit=10`

### Applications (authentication required)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/jobs/:id/apply` | Submit an application (job seeker only) |
| `DELETE` | `/api/jobs/:id/apply` | Withdraw an application (job seeker only) |
| `GET` | `/api/applications/me` | Retrieve the signed-in user's applications. Optional `?status=` and `?sort=newest\|oldest` |
| `GET` | `/api/applications/me/analytics` | Status counts, total, and applications over time (job seeker only). Optional `?range=30d\|90d\|180d\|365d\|all` (default `all`) and `?interval=week\|month` (default `week`) |
| `GET` | `/api/applications/:id` | Retrieve owned application details and status history |

Example JSON request body for application submission:

```json
{
  "coverLetter": "I'm interested in this position.",
  "resumeId": 1
}
```

Both fields are optional. When provided, `resumeId` must refer to the signed-in user's stored resume. Successful submission returns HTTP `201` with a confirmation message, an application ID, and `status: "Applied"`. Duplicate applications return HTTP `409`.

### Recruiter applications (authenticated recruiters)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/recruiter/applications` | Retrieve applications received for the recruiter's own postings |
| `PATCH` | `/api/recruiter/applications/:id/status` | Update an application's status. Body: `{ "status": "Interview", "interviewAt": "2026-12-05T15:00:00Z" }` (`interviewAt` is optional, allowed only with `Interview`, and must be a future ISO-8601 time with a timezone) |

A status update is accepted only for applications to the recruiter's own postings. It records a status-history entry and sends the job seeker a notification.

## Testing

The project has automated frontend tests and backend unit/API tests. Backend tests use an **in-memory SQLite database** configured through `DB_PATH=":memory:"` in `server/vitest.config.mjs`, avoiding changes to the local development database.

**Backend** (from `server/`):

```bash
npm test                # Run all backend Vitest tests
npm run test:watch      # Watch mode
```

Current backend test files cover job search, job details, application-controller validation, application submission/tracking/withdrawal, and the application analytics endpoint.

**Frontend** (from `client/`):

```bash
npm test                # Run React/Vitest tests
npm run lint            # ESLint
npm run build           # Production build validation
```

Current frontend test files cover job search, job details, the Home page, the navbar, recruiter pages, login redirects, and the job seeker Dashboard page (including its route guard and helpers).

### Continuous Integration

The GitHub Actions workflow is defined in `.github/workflows/ci.yml`. It runs for pull requests targeting `dev` or `main`, and pushes to those branches.

- **Frontend job:** Install dependencies, run ESLint, run the frontend tests (`npm test`), and build React.
- **Backend job:** Install dependencies, rebuild the SQLite native module, check JavaScript syntax, initialize the database, run backend tests, and perform an HTTP smoke test.
- **SonarQube Cloud:** May report a separate quality/security check on pull requests.

A passing CI run means the configured checks passed, not that every manual acceptance test was completed.

See the [GitHub Actions tab](https://github.com/mymanat/SOEN341_Group-4/actions) for workflow execution and logs.

## Software process and collaboration

The team uses a Gitflow-inspired branch strategy:

- `main`: production/release-ready branch.
- `dev`: integration branch for completed sprint features.
- `feature/*`: individual development branches.
- `hotfix/*`: urgent fixes based on `main` when needed.

Typical flow: **feature branch → pull request to `dev` → review → merge → release PR from `dev` to `main`**. Team process guidance calls for one approval on feature-to-`dev` PRs and two approvals on `dev`-to-`main` PRs. Follow the repository's current branch-protection settings.

User stories, sub-tasks, acceptance-test issues, and sprint assignments are tracked in [GitHub Issues](https://github.com/mymanat/SOEN341_Group-4/issues) and the team project board.

## Sprint artifacts and AI transparency

- `AI_Log/`: Individual AI usage records, including prompts, generated assistance, validation, changes, and final decisions.
- `documentation/Meeting Minutes.xlsx`: Team meeting-minutes workbook.
- `documentation/Team Member Contribution.txt`: Team contribution record (Sprint 2 detail should be kept up to date).
- `documentation/acceptance-tests/US-04/`: Job-search acceptance-test outcomes and screenshots.
- `.github/workflows/ci.yml`: Continuous Integration configuration.

The Sprint 2 instructions require **at least two GitHub acceptance-test issues for each Sprint 1 and Sprint 2 user story**, along with updated sprint planning, meeting minutes, individual time/evidence logs, AI usage logs, a one-page sprint summary, and a demo. The presence of source code or unit tests does not replace those deliverables.

## Team members

- Mymanat Mohammed
- Luciano Lomelin Montalvo
- David Raj Chinnam
- Himesh Premalal
- Louis Racine
- Ethan Rahal
- Hichem Sehabi

## Repository

[CareerConnect — SOEN341_Group-4](https://github.com/mymanat/SOEN341_Group-4)
