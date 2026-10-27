# US-09 recruiter frontend

## Pages

- `/recruiter/dashboard`: own postings, totals, open/closed filter, and close confirmation.
- `/recruiter/jobs/new`: create a posting, with required title, company, and description.
- `RecruiterRoute.jsx` checks the existing `GET /api/auth/profile` response for `role: "RECRUITER"`. A 401 redirects to Login. This is a UI check; backend routes must independently enforce authentication, role, and posting ownership.
- Login sends recruiters to the dashboard. Navbar reads the role from the existing profile response and shows the Dashboard link.

## Backend contract to implement

The frontend uses the existing Axios/Vite `/api` proxy and session cookie. It never submits a recruiter ID.

### GET /api/recruiter/jobs

Return HTTP 200 and a JSON array of the authenticated recruiter's postings (including closed postings):

```json
[
  {
    "id": 1,
    "title": "Frontend Developer",
    "company": "Maple Tech",
    "location": "Montreal, QC",
    "employment_type": "Full-time",
    "category": "Software Engineering",
    "salary": "CAD 65,000–80,000 / year",
    "description": "Build accessible interfaces.",
    "requirements": "React experience.",
    "status": "OPEN",
    "created_at": "2026-10-25 09:00:00"
  }
]
```

An empty array shows the first-posting prompt. Use the existing SQLite timestamp format for `created_at`.

### POST /api/recruiter/jobs

Accept `title`, `company`, `location`, `employment_type`, `category`, `salary`, `description`, and `requirements`. Values are trimmed strings; optional fields may be empty strings. Category and employment type reuse `client/src/utils/jobs.js`.

Frontend limits: title/company 150 characters; location/salary 100; description 6000; requirements 3000. Validate these independently on the server. The server must assign ownership from the authenticated session and set the new posting to OPEN.

Return HTTP 201 on success. The frontend then redirects to the dashboard and reloads postings. On validation failure, return HTTP 400 with a JSON `message`; the form keeps the entered values.

### PATCH /api/recruiter/jobs/:id/status

Accept `{ "status": "CLOSED" }`. Check that the posting belongs to the authenticated recruiter. Return HTTP 200 on success; only then does the frontend update the posting's status. A failure leaves the posting open in the UI and allows retry.

### Authentication and errors

Return 401 for an expired/missing session, 403 for a non-recruiter, and an appropriate 404/403 for an inaccessible posting. Missing/unavailable endpoints show a retryable error; the production frontend contains no fixture data or mock persistence.

## Current integration status

The recruiter listing endpoint is implemented as of 2026-10-26, including role checks and ownership filtering. Its missing controller export previously prevented Express from starting; that startup failure is fixed. POST creation and PATCH closing still need backend implementations before those frontend actions can succeed.

## Verification

- Production build passed.
- Targeted ESLint checks passed.
- Recruiter and Navbar test files: 11 tests passed using mocked Axios requests.
- Visual browser inspection could not be completed: Computer Use was not approved to access Brave.
