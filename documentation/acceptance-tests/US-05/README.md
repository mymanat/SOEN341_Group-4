# US-05 Acceptance Test Results

**User story:** US-05, Filter job listings ([#7](https://github.com/mymanat/SOEN341_Group-4/issues/7))  
**Related tasks:** Filter API #283 (salary filter #287, validation #285), Filter panel #290 (filter controls #293), Testing #298 (salary tests #302).  
**Executed:** Automated API and UI checks run 2026-11-30. Manual browser walkthrough done 2026-11-30.  
**Environment:** Branch `feature/job-posting-statistics`; React/Vite client at `http://localhost:5173`, Express API at `http://localhost:3000`, SQLite, with two postings created manually by a recruiter for this test. API tests use Vitest + Supertest with an isolated in-memory database (`DB_PATH=:memory:`). UI tests use Vitest + React Testing Library with mocked API calls.

This document follows the format of `documentation/acceptance-tests/US-12/README.md`. The keyword, location, category and employment type filters were accepted under US-04 (see `documentation/acceptance-tests/US-04/README.md`, AT-04.2). This document covers the minimum salary filter added in Sprint 4.

## What the filter does

The job search page has a **Minimum salary** dropdown with **Any salary**, **$40,000+**, **$60,000+**, **$80,000+** and **$100,000+**. It works together with the other filters and is kept in the page URL (`min_salary=...`), like the existing filters.

| Rule | Behaviour |
|---|---|
| Hourly pay | Converted to yearly pay at 40 hours × 52 weeks (2,080 hours). For example, $50/hour counts as $104,000. |
| Salary ranges | Compared by their starting pay. For example, $95,000 – $115,000 counts as $95,000. |
| No listed salary | Excluded whenever a minimum salary is chosen. |
| Closed postings | Never shown, as with every other filter. |
| Salary text formats | The salary a recruiter types is free text. Currency symbols and words (`$`, `CAD`) and commas are ignored, and the first number is used. `$100,000`, `100000`, `CAD 100,000`, `100,000 CAD` and `$100k` all count as $100,000. Hourly pay is recognised from "hour", "hourly" or "/hr". |
| Known limits | `$65 000` (space as thousands separator) counts as 65, `100.000` counts as 100, `$50/h` is not recognised as hourly, and monthly pay (`$5,000/month`) is treated as yearly. |
| Filter value | The dropdown only sends whole numbers. A value typed into the URL that is not a whole number between 1 and 10,000,000 (for example `$100000` or `CAD100000`) is rejected by the API with HTTP 400. |

| Test | Issue | Result |
|---|---|---|
| AT-05.1: Filter jobs by minimum salary | #287, #293, #302 | ✅ PASS |
| AT-05.2: Reject an invalid filter value | #285, #302 | ✅ PASS |

## Test setup

Sign in as a recruiter, go to `/recruiter/jobs/new`, and create two open postings. Only the title and salary matter; **Company** and **Job description** are also required and can be anything.

| Posting | Salary (typed exactly) | Counted as | Why |
|---|---|---|---|
| **Test 1** | `CAD 100,000` | $100,000 a year | Uses `CAD` instead of `$`, with a comma |
| **Test 2** | `45000` | $45,000 a year | A plain number with no currency |

The steps search with the keyword **Test** so that only these two postings are compared, even if the database holds other jobs.

## AT-05.1: Filter jobs by minimum salary

**Given** the two test postings above are open  
**When** a job seeker searches for **Test** with different **Minimum salary** values  
**Then** only postings whose yearly pay is at or above the chosen amount are listed, whether the salary is written with `CAD` or as a plain number.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Sign in as a job seeker and open **Jobs**. Type **Test** in **Keywords**, choose **$100,000+** under **Minimum salary**, and click **Search**. | **1 job found**: Test 1. Test 2 ($45,000) is not shown. The address bar includes `min_salary=100000`. | The page showed **1 job found**: Test 1. Test 2 was not listed, and the URL included `min_salary=100000`. | ✅ PASS |
| 2 | Change **Minimum salary** to **$40,000+** and click **Search**. | **2 jobs found**: Test 1 and Test 2. | The page showed **2 jobs found**: Test 1 and Test 2. | ✅ PASS |

Screenshots:
- Step 1: [AT-05.1-step1.png](AT-05.1-step1.png)
- Step 2: [AT-05.1-step2.png](AT-05.1-step2.png)

## AT-05.2: Reject an invalid filter value

**Given** the job search page  
**When** someone types a minimum salary that is not a whole number into the URL  
**Then** the page shows an error message instead of breaking.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | In the address bar, go to `/jobs?min_salary=$100000` and press Enter. | The page shows **Something went wrong** with the message "min_salary must be a whole number between 1 and 10000000." No jobs are listed. | The page showed **Something went wrong** with "min_salary must be a whole number between 1 and 10000000." and no job cards. | ✅ PASS |

Screenshots:
- Step 1: [AT-05.2-step1.png](AT-05.2-step1.png)

## Automated coverage

- `server/tests/jobSearch.test.js` (3 US-05 tests):
  - converting salary text to yearly pay (yearly, ranges, "k" amounts, hourly, and no amount)
  - returning only open jobs at or above the minimum, including an hourly job
  - rejecting invalid `min_salary` values with HTTP 400
- `client/src/pages/JobSearch.test.jsx` (1 US-05 test): the chosen minimum salary is sent to the API and kept in the URL.
- Both suites run automatically in `.github/workflows/ci.yml` through `npm test`.
