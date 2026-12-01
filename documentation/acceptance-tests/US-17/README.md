# US-17 Acceptance Test Results

**User story:** US-17, Generate an AI-powered cover letter when applying  


| Test | Result |
|---|---|
| AT-17.1: Generate a cover letter from the apply dialog | recorded |
| AT-17.2: Include an uploaded resume when one is available | recorded |
| AT-17.3: Save, edit, reload the draft, and submit it | recorded |
| AT-17.4: Reject invalid generation and keep drafts private | recorded |

## AT-17.1: Generate a cover letter from the apply dialog
**Given** a logged-in job seeker with profile details and an open job posting, and no API key configured  
**When** the seeker opens **Apply** and clicks **Generate with AI** without including a resume  
**Then** the dialog fills the cover-letter field with one local letter based on that posting and profile, and stores a single draft for that seeker and job.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Log in as a job seeker, open an available posting (e.g., Junior Software Developer), and click **Apply**. | The application dialog opens. Resume and cover letter are optional. The dialog shows **AI Cover Letter Assistant**, **Generate with AI**, **Load saved draft**, and a cover-letter field limited to 2,000 characters. | recorded | recorded |
| 2 | Leave resume inclusion off and click **Generate with AI**. | The button shows **Generating...** while the request is in progress. The textarea receives a letter that names the job title and company. The status reads **Local template cover letter generated using your profile.** The letter is 1 to 2,000 characters. | recorded | recorded |
| 3 | Inspect the saved draft with `GET /api/jobs/:id/cover-letter`, or the `cover_letters` row for this user and job. | One draft exists. `draft_text` and `generated_text` both equal the letter shown in the dialog. `resume_id` is null, `used_resume` is 0, and `model` is `rule-based-fallback`. | recorded | recorded |
| 4 | Click **Generate with AI** again and confirm **Replace the current cover letter text?** | The previous draft is replaced. Still exactly one `cover_letters` row exists for this user and job. Cancelling the confirm leaves the current text unchanged. | recorded | recorded |

**Existing automated test references:**  

- `server/tests/coverLetters.test.js` — `generates a fallback cover letter when no API key is configured`; `generates a fallback letter with minimal candidate information`; `generates a cover letter using the profile without a resume`; `stores the generated cover letter`; `regenerates without creating duplicate drafts`.

**Evidence:**  

- Apply dialog with **AI Cover Letter Assistant** before generation:

![Apply dialog before generation](ai resume proposition.png)

## AT-17.2: Include an uploaded resume when one is available
**Given** a logged-in job seeker and an open job posting, with no API key configured  
**When** the seeker generates a letter with an uploaded resume, or opens the dialog with no resume on file  
**Then** resume text is included only when the seeker asks for it and the file is readable. Otherwise the letter is built from the profile, or the request is rejected.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | As a seeker who has uploaded a resume, open **Apply**, check **Include my resume in AI generation**, and click **Generate with AI**. | The status reads **Local template cover letter generated using your profile and resume.** The letter stays within 2,000 characters and reflects the resume as well as the posting. `used_resume` is 1 and `resume_id` is the seeker's resume. | recorded | recorded |
| 2 | As a seeker with no uploaded resume, open **Apply** and click **Generate with AI**. | The dialog says **No resume uploaded. Your profile information will be used instead.** and does not offer resume inclusion. Generation still succeeds with **Local template cover letter generated using your profile.** | recorded | recorded |
| 3 | Call generate with `{ includeResume: true }` for a seeker who has no resume. | HTTP **400** with **No resume found. Generate using your profile instead.** No draft is stored. | recorded | recorded |
| 4 | Generate with a resume that cannot be read or that contains fewer than 20 characters of text. | HTTP **422**. The dialog shows **Could not read your resume. Try generating without it.** or **Your resume does not contain enough readable text.** No new draft is stored. | recorded | recorded |

**Existing automated test references:**  

- `server/tests/coverLetters.test.js` — `generates a fallback cover letter using an uploaded resume`; `includes resume content when requested`; `rejects resume generation when no resume exists`; `rejects resumes with insufficient readable text`; `handles resume parsing errors`.

**Evidence:**  

- Apply dialog with **Include my resume in AI generation** checked, then the generated letter and **Local template cover letter generated using your profile and resume.** The generate request returns HTTP **200**:

![Local template generated with resume included](Capture d’écran, le 2026-11-30 à 13.50.47.png)

## AT-17.3: Save, edit, reload the draft, and submit it
**Given** a logged-in job seeker with a generated cover-letter draft for an open job  
**When** the seeker edits the letter, saves it, reloads it, and submits the application  
**Then** the edited draft is kept, the original generated text is preserved, and the submitted application stores the edited letter.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Generate a letter, change the textarea text, and click **Save draft**. | **Save draft** stays disabled until a draft exists and the field is not empty. `PATCH /api/jobs/:id/cover-letter` returns HTTP **200**. The status reads **Cover letter draft saved.** `coverLetter` is the edited text and `generatedText` is still the original generated letter. | recorded | recorded |
| 2 | Change the textarea again, click **Load saved draft**, and confirm replacement. | `GET /api/jobs/:id/cover-letter` returns HTTP **200**. The textarea is restored to the saved edit. The status reads **Saved cover letter loaded.** | recorded | recorded |
| 3 | Submit the application with that letter. | `POST /api/jobs/:id/apply` returns HTTP **201**. The application stores the edited cover letter. The job shows **Applied** and **Application submitted successfully**. | recorded | recorded |
| 4 | Try to save an empty letter or a letter longer than 2,000 characters through the API. Load a job that has no draft. | The textarea stops at 2,000 characters. Empty or oversized `PATCH` requests return HTTP **400** with **Cover letter must contain 1 to 2000 characters.** A missing draft returns HTTP **404** with **No saved cover letter found.** The last valid draft is unchanged. | recorded | recorded |

**Existing automated test references:**  

- `server/tests/coverLetters.test.js` — `retrieves a previously generated cover letter`; `saves edits while preserving the original AI output`; `rejects empty or oversized edited letters`.

**Evidence:**  

- Dialog after **Save draft**, with **Cover letter draft saved.**

![Cover letter draft saved](Capture d’écran, le 2026-11-30 à 15.49.41.png)

- The letter edited to **HELLO WORLD** before loading the saved draft:

![Edited cover letter before reload](Capture d’écran, le 2026-11-30 à 15.50.33.png)

- Dialog after **Load saved draft**, with the saved letter restored:

![Saved cover letter loaded](Capture d’écran, le 2026-11-30 à 15.51.09.png)

- Submitted application, with the stored cover letter visible to the recruiter:

![Stored cover letter on the application](Capture d’écran, le 2026-11-30 à 15.53.28.png)

## AT-17.4: Reject invalid generation and keep drafts private
**Given** cover-letter drafts owned by a job seeker  
**When** a request is unauthenticated, from a recruiter, for another seeker's draft, for a closed or missing job, or over the generation limit  
**Then** the API rejects it with the matching status and does not reveal or change another seeker's draft.

| Step | Action | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Open a job while logged out and try to apply, then call `POST /api/jobs/:id/cover-letter/generate` without a session. | The page redirects to login. The API returns HTTP **401** and does not generate a letter. | recorded | recorded |
| 2 | Call the generate, get, and update endpoints as a recruiter. | Each request returns HTTP **403**. No draft is created. | recorded | recorded |
| 3 | As seeker A, generate a draft. As seeker B, `GET` and `PATCH` that same job's cover letter. | Both requests return HTTP **404** with **No saved cover letter found.** Seeker A's letter is unchanged, and seeker B receives none of its text. | recorded | recorded |
| 4 | Generate for a closed posting and for a job id that does not exist. Send `includeResume` as a non-boolean. | Closed and missing jobs return HTTP **404** with **Job posting not found or closed.** A non-boolean `includeResume` returns HTTP **400**. No draft is stored. | recorded | recorded |
| 5 | Generate successfully five times within one minute, then generate a sixth time. Load the saved draft after the sixth attempt. | The sixth `POST .../generate` returns HTTP **429** with **Too many generation requests. Please wait before trying again.** and a `Retry-After` header. `GET /api/jobs/:id/cover-letter` still returns HTTP **200**. | recorded | recorded |

**Existing automated test references:**  

- `server/tests/coverLetters.test.js` — `rejects unauthenticated requests`; `rejects recruiters`; `prevents users from reading another user's draft`; `prevents users from modifying another user's draft`; `returns 404 when the job does not exist`; `rejects closed job postings`; `rejects invalid includeResume values`; `rejects generation after five requests per minute`.

**Evidence**  

- Logged-out visit redirecting to the login page.  
- HTTP **403**, **404**, and **400** responses for the recruiter, other-seeker, and invalid-job cases.  
- The sixth generation showing HTTP **429**, followed by a successful draft load.

Logged out clicking on a job brings the user back to login with HTTP401
![Logged out visit returns to login with HTTP 401](Capture d’écran, le 2026-11-30 à 17.57.56.png)

HTTP403 response for recruiter
![HTTP 403 response for a recruiter](Capture d’écran, le 2026-11-30 à 18.13.06.png)

HTTP404 response and no saved cover letter found error for another job seeker
![HTTP 404 for another job seeker](Capture d’écran, le 2026-11-30 à 18.14.59.png)

HTTP404 response and job posting not found or closed error for closed job/missing job
![HTTP 404 for a closed or missing job](Capture d’écran, le 2026-11-30 à 18.16.56.png)

HTTP400 response for a bad option
![HTTP 400 for a bad option](Capture d’écran, le 2026-11-30 à 18.18.46.png)

HTTP429 for too many generation requests (6 within one minute), cover letter fetch returns 200
![HTTP 429 after six generations, then a successful draft load](Capture d’écran, le 2026-11-30 à 18.23.23.png)
