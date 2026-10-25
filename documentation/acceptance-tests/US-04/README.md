# US-04 Acceptance Test Results

**User story:** US-04, Search for job opportunities (#6)
**Executed:** 2026-10-25
**Environment:** Branch `feature/job-search`, sample data from `npm run db:seed` (12 open jobs + 1 closed), Google Chrome, 1280×900.

Executed by walking through each scenario in the running app (http://localhost:5173) in Google Chrome. The walkthrough was scripted with Playwright by Claude Code on behalf of Luandre11, and each step's result was checked against the expected outcome. Full-page screenshots were captured at every step.

| Test | Issue | Result |
|---|---|---|
| AT-04.1: Keyword search returns matching open jobs | #504 | ✅ PASSED |
| AT-04.2: Filter jobs by location and category | #505 | ✅ PASSED |
| AT-04.3: View a detailed job description | #506 | ✅ PASSED |

## AT-04.1: Keyword search returns matching open jobs (#504)

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Search for "developer" | Only open jobs containing "developer", newest first: Junior Software Developer, Frontend Developer Intern, QA Automation Tester | 3 jobs found: Junior Software Developer, Frontend Developer Intern, QA Automation Tester | ✅ PASS |
| 2 | Search for the closed job "Senior Software Engineer" | The closed posting is not listed ("No jobs found") | Shown: "No jobs found" | ✅ PASS |
| 3 | Search for "astronaut" (no matches) | A clear "No jobs found" message with a Clear filters button | "No jobs found" / "Try different keywords or remove some filters." / Clear filters button visible: true | ✅ PASS |

Screenshots:
- Step 1: [AT-04.1-step1-keyword-search.png](AT-04.1-step1-keyword-search.png)
- Step 2: [AT-04.1-step2-closed-job-hidden.png](AT-04.1-step2-closed-job-hidden.png)
- Step 3: [AT-04.1-step3-no-results.png](AT-04.1-step3-no-results.png)

## AT-04.2: Filter jobs by location and category (#505)

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Filter by location "Montreal" and category "Data Science" | Only Montreal jobs in Data Science: Data Analyst, Data Engineering Intern | Data Analyst, Data Engineering Intern (every card tagged Montreal, QC + Data Science: true) | ✅ PASS |
| 2 | Keyword "designer" + location "Montreal" + category "Design" | Only jobs matching all three: Product Designer | Product Designer | ✅ PASS |
| 3 | Click Clear, then go to page 2 | Filters reset and all 12 open jobs are shown again (6 per page, Page 1 of 2, then Page 2 of 2) | form cleared: true; "12 jobs found"; Page 1 of 2: 6 cards; Page 2 of 2: 6 cards; 12 distinct jobs | ✅ PASS |

Screenshots:
- Step 1: [AT-04.2-step1-location-category.png](AT-04.2-step1-location-category.png)
- Step 2: [AT-04.2-step2-keyword-and-filters.png](AT-04.2-step2-keyword-and-filters.png)
- Step 3: [AT-04.2-step3-cleared.png](AT-04.2-step3-cleared.png)

## AT-04.3: View a detailed job description (#506)

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Search "data" and open the Data Analyst card | Full details shown: title, company, location, employment type, category, salary, description, requirements | URL /jobs/4; all 8 fields match the database record | ✅ PASS |
| 2 | Click "Back to jobs" | Returns to the same search results (keyword "data" kept) | URL /jobs?search=data; keyword box: "data" | ✅ PASS |
| 3 | Open a closed job (/jobs/13) and a missing job (/jobs/999) | "Job not found" message for both | /jobs/13: "Job not found"; /jobs/999: "Job not found" | ✅ PASS |

Screenshots:
- Step 1: [AT-04.3-step1-job-details.png](AT-04.3-step1-job-details.png)
- Step 2: [AT-04.3-step2-back-to-results.png](AT-04.3-step2-back-to-results.png)
- Step 3: [AT-04.3-step3-closed-job-not-found.png](AT-04.3-step3-closed-job-not-found.png)
