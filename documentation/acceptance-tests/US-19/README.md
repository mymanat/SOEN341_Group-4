# US-19 Acceptance Test Results

**User story:** US-19, AI-powered job recommendations (#586)
**Executed:** 2026-11-30
**Environment:** Branch `feature/ai-job-recommendations-ui`. Sample data from `npm run db:seed` (12 open jobs + 1 closed). AI model `gpt-6-luna`.

Two kinds of checks were run by Claude Code:

1. **Live walkthrough:** a script called the API of a temporary server (separate database, made-up users, real OpenAI requests).
2. **Automated tests:** `server/tests/jobMatchingValidation.test.js` (in-memory database, simulated AI) and the client tests.

No manual browser walkthrough was done and no screenshots were captured. What the page displays is covered by the client component tests only.

| Test | Issue | Result |
|---|---|---|
| AT-19.1: Recommendations for different profiles and resumes | #613 | ✅ PASSED |
| AT-19.2: Matching scores and ranking accuracy | #614 | ⚠️ PASSED with known limitations |
| AT-19.3: Incomplete profile or no resume | #615 | ✅ PASSED (after fix) |
| AT-19.4: Privacy between users | #616 | ✅ PASSED (after fix) |
| AT-19.5: No relevant recommendations | #617 | ✅ PASSED |

Test output: [server](AT-19-npm-test-server.txt), [client](AT-19-npm-test-client.txt)

## AT-19.1: Recommendations for different profiles and resumes (#613)

| Step | Action | Expected | Observed (live) | Result |
|---|---|---|---|---|
| 1 | Profile only: HTML, CSS, JavaScript, React | Frontend jobs first | Frontend Developer Intern 80%, Junior Software Developer 40% | ✅ PASS |
| 2 | PDF resume only: data skills | Data jobs first | Data Analyst 100%, Data Engineering Intern 67%, Machine Learning Engineer 50%, Backend Engineer 25% | ✅ PASS |
| 3 | DOCX resume + profile: backend skills | Backend jobs first | Backend Engineer (Node.js) 75%, Junior Software Developer 40%, Data Engineering Intern 33%, Data Analyst 20% | ✅ PASS |
| 4 | Check AI use and response time | Top matches have AI explanations, under 30 s | All listed matches `ai-assisted`; 5.6 s to 9.5 s | ✅ PASS |
| 5 | Open the recommendations again | Same results, no new AI wait | Identical results in 0.003 s | ✅ PASS |

Automated tests also cover replacing a resume and combining profile and resume skills.

## AT-19.2: Matching scores and ranking accuracy (#614)

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Jobs with 0, 1/3, 2/3, 3/4 and all skills matching | 0, 33, 67, 75, 100, highest first | As expected (automated) | ✅ PASS |
| 2 | Two jobs with equal scores | Newest first | As expected (automated) | ✅ PASS |
| 3 | Mixed letter case, repeated skills, Java vs JavaScript | Counted once; Java not matched by JavaScript | As expected (automated) | ✅ PASS |
| 4 | AI reply that includes its own score | Score and ranking unchanged | As expected (automated) | ✅ PASS |
| 5 | Check a live score by hand | 4 of 5 detected skills = 80% | Frontend Developer Intern: 80% | ✅ PASS |

### Known limitations (not fixed)

| Limitation | Evidence |
|---|---|
| Other spellings are missed ("NodeJS", "REST API") | Expected-fail test |
| Everyday words count as skills ("excel", "express") | Expected-fail test |
| Skills outside the fixed list are ignored (e.g. Figma) | Expected-fail test; live designer profile got 0 matches |
| The job category counts as a required skill ("Software Engineering") | Live: listed as a missing skill for Frontend Developer Intern |
| A job with only one detected skill can score 100% | Follows from the score formula |

The three expected-fail tests use `it.fails`: they pass while the limitation exists and fail once it is fixed.

## AT-19.3: Incomplete profile or no resume (#615)

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | New account with an empty profile | No matches, no AI request | Live: 0 jobs above 0%; automated: AI not called | ✅ PASS |
| 2 | Partly filled profile, no resume | Recommendations from the profile | As expected (live and automated) | ✅ PASS |
| 3 | No profile record | 404 asking to complete the profile | As expected (automated) | ✅ PASS |
| 4 | Damaged PDF or DOCX, nearly empty PDF, missing file | 422 with a clear message | Live damaged resume: 422; all four cases pass (automated) | ✅ PASS |

An unreadable resume blocks recommendations even if the profile is complete.

## AT-19.4: Privacy between users (#616)

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Request while logged out | 401 | Live: 401 | ✅ PASS |
| 2 | Send another user's ID (query, header, body, path) | Own results only; no route for other IDs | Live: own results with `?userId=`; path returned 404 | ✅ PASS |
| 3 | Inspect the AI request | Only the signed-in user's data; no profile name or account email | As expected (automated) | ✅ PASS |
| 4 | Inspect the response | No profile or resume text from the user's input | As expected (automated, rule-based results) | ✅ PASS |
| 5 | Two users at once; logout then another login | Results never shared | As expected (automated) | ✅ PASS |
| 6 | Force a server error | Generic message, no internal details | As expected (automated) | ✅ PASS |

### Observations outside this test

- Resume text is sent to OpenAI as written, so contact details inside a resume are included.
- `GET /api/auth/user/:username` returns another user's profile to any logged-in user. It is not part of the recommendation system.

## AT-19.5: No relevant recommendations (#617)

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | All jobs closed | Empty list with a message | Live: total 0 | ✅ PASS |
| 2 | No jobs, expired jobs, or already applied to all | Empty list | As expected (automated) | ✅ PASS |
| 3 | No overlapping skills | Every score 0, no AI request | As expected (automated) | ✅ PASS |
| 4 | Open the page with no matches | "No strong matches yet" with links to the profile and jobs | As expected (client test) | ✅ PASS |

## Defects found and fixed

| Defect | Fix |
|---|---|
| A damaged DOCX or missing resume file returned a 500 error | Now returns 422 with a clear message |
| Internal error messages (including server file paths) were shown to users | Only intended messages are returned; other errors show a generic one |
