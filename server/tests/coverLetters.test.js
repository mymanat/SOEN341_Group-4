import {
  beforeAll,
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import request from "supertest";
import express from "express";
import { createRequire } from "node:module";

import {
  db,
  setupDatabase,
} from "./helpers/testApp";

const require = createRequire(import.meta.url);

const createCoverLetterRouter =
  require("../routes/coverLetters");

const {
  generateCoverLetter,
} = require("../services/coverLetterService");

let seekerA;
let seekerB;

const mockLetter =
  "Dear Hiring Manager, I am interested in joining your software development team.";

let mockFetch;
let mockExtractText;

beforeAll(() => {
  setupDatabase();

  seekerA = Number(
    db.prepare(`
      INSERT INTO users (email, password, role)
      VALUES (?, ?, ?)
    `).run(
      "cover-letter-a@test.local",
      "test-hash",
      "JOB_SEEKER",
    ).lastInsertRowid,
  );

  seekerB = Number(
    db.prepare(`
      INSERT INTO users (email, password, role)
      VALUES (?, ?, ?)
    `).run(
      "cover-letter-b@test.local",
      "test-hash",
      "JOB_SEEKER",
    ).lastInsertRowid,
  );

  db.prepare(`
    INSERT INTO profiles (
      user_id,
      username,
      first_name,
      last_name,
      skills,
      experience,
      education
    )
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    seekerA,
    "cover-letter-user",
    "Alex",
    "Martin",
    "JavaScript, React, SQL",
    "Software development internship",
    "Software Engineering",
  );

  db.prepare(`
    INSERT INTO resumes (
      user_id,
      original_filename,
      stored_filename,
      mime_type,
      size_bytes
    )
    VALUES (?, ?, ?, ?, ?)
  `).run(
    seekerA,
    "resume.pdf",
    "test-resume.pdf",
    "application/pdf",
    1024,
  );
});

beforeEach(() => {
  db.prepare("DELETE FROM cover_letters").run();

  vi.stubEnv("OPENAI_API_KEY", "test-api-key");
  vi.stubEnv("OPENAI_MODEL", "gpt-4o-mini");

  mockFetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      choices: [
        {
          message: {
            content: mockLetter,
          },
        },
      ],
    }),
  });

  mockExtractText = vi.fn().mockResolvedValue(
    "Experience developing web applications with React and Node.js.",
  );
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function appAs({
  userId = seekerA,
  role = "JOB_SEEKER",
} = {}) {
  const app = express();

  app.use(express.json());

  app.use((req, _res, next) => {
    req.session = { userId, role };
    next();
  });

  app.use(
    "/api/jobs",
    createCoverLetterRouter({
      generate: (input) =>
        generateCoverLetter(input, {
          fetchImpl: mockFetch,
          extractText: mockExtractText,
        }),
    }),
  );

  return app;
}

const GENERATE =
  "/api/jobs/1/cover-letter/generate";

const DRAFT =
  "/api/jobs/1/cover-letter";

function getPromptData() {
  const options = mockFetch.mock.calls[0][1];
  const requestBody = JSON.parse(options.body);

  return JSON.parse(
    requestBody.messages[1].content,
  );
}

describe("US-17 — AI cover letter generation", () => {
  it("generates a cover letter using the profile without a resume", async () => {
    const response = await request(appAs())
      .post(GENERATE)
      .send({ includeResume: false });

    expect(response.status).toBe(200);

    expect(response.body.coverLetter)
      .toBe(mockLetter);

    expect(response.body.usedResume).toBe(0);

    expect(mockExtractText)
      .not.toHaveBeenCalled();

    expect(mockFetch).toHaveBeenCalledTimes(1);

    const prompt = getPromptData();

    expect(prompt.jobPosting.title)
      .toBe("Junior Software Developer");

    expect(prompt.jobPosting.description)
      .toContain("React and Node.js");

    expect(prompt.candidate.skills)
      .toContain("JavaScript");

    expect(prompt.candidate.resume).toBe("");
  });

  it("includes resume content when requested", async () => {
    const response = await request(appAs())
      .post(GENERATE)
      .send({ includeResume: true });

    expect(response.status).toBe(200);
    expect(response.body.usedResume).toBe(1);

    expect(mockExtractText)
      .toHaveBeenCalledWith(
        "test-resume.pdf",
        "application/pdf",
      );

    const prompt = getPromptData();

    expect(prompt.candidate.resume)
      .toContain("React and Node.js");
  });

  it("generates using available information when no resume or profile exists", async () => {
    const response = await request(
      appAs({ userId: seekerB }),
    )
      .post(GENERATE)
      .send({ includeResume: false });

    expect(response.status).toBe(200);
    expect(response.body.usedResume).toBe(0);

    const prompt = getPromptData();

    expect(prompt.candidate.resume).toBe("");
    expect(prompt.candidate.skills).toBe("");
    expect(prompt.jobPosting.description)
      .not.toBe("");
  });

  it("rejects resume generation when no resume exists", async () => {
    const response = await request(
      appAs({ userId: seekerB }),
    )
      .post(GENERATE)
      .send({ includeResume: true });

    expect(response.status).toBe(400);

    expect(mockFetch)
      .not.toHaveBeenCalled();
  });

  it("rejects invalid includeResume values", async () => {
    const response = await request(appAs())
      .post(GENERATE)
      .send({ includeResume: "yes" });

    expect(response.status).toBe(400);
  });

  it("returns 404 when the job does not exist", async () => {
    const response = await request(appAs())
      .post("/api/jobs/99999/cover-letter/generate")
      .send({ includeResume: false });

    expect(response.status).toBe(404);
  });

  it("rejects closed job postings", async () => {
    const response = await request(appAs())
      .post("/api/jobs/8/cover-letter/generate")
      .send({ includeResume: false });

    expect(response.status).toBe(404);
  });

  it("rejects resumes with insufficient readable text", async () => {
    mockExtractText.mockResolvedValue("Short");

    const response = await request(appAs())
      .post(GENERATE)
      .send({ includeResume: true });

    expect(response.status).toBe(422);

    expect(mockFetch)
      .not.toHaveBeenCalled();
  });

  it("handles resume parsing errors", async () => {
    mockExtractText.mockRejectedValue(
      new Error("Invalid PDF"),
    );

    const response = await request(appAs())
      .post(GENERATE)
      .send({ includeResume: true });

    expect(response.status).toBe(422);
  });

  it("handles AI provider timeouts", async () => {
    const error = new Error("Timed out");
    error.name = "TimeoutError";

    mockFetch.mockRejectedValue(error);

    const response = await request(appAs())
      .post(GENERATE)
      .send({});

    expect(response.status).toBe(504);
  });

  it("handles AI provider failures", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
    });

    const response = await request(appAs())
      .post(GENERATE)
      .send({});

    expect(response.status).toBe(502);
  });

  it("rejects invalid or empty AI output", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: { content: "" },
          },
        ],
      }),
    });

    const response = await request(appAs())
      .post(GENERATE)
      .send({});

    expect(response.status).toBe(502);
  });

  it("generates a fallback cover letter when no API key is configured", async () => {
  vi.stubEnv("OPENAI_API_KEY", "");

  const response = await request(appAs())
    .post(GENERATE)
    .send({ includeResume: false });

  expect(response.status).toBe(200);

  expect(response.body.model)
    .toBe("rule-based-fallback");

  expect(response.body.coverLetter)
    .toContain("Junior Software Developer");

  expect(response.body.coverLetter)
    .toContain("Maple Tech Solutions");

  expect(response.body.usedResume).toBe(0);

  expect(response.body.coverLetter.length)
    .toBeLessThanOrEqual(2000);

  expect(mockFetch)
    .not.toHaveBeenCalled();
});

it("generates a fallback cover letter using an uploaded resume", async () => {
  vi.stubEnv("OPENAI_API_KEY", "");

  const response = await request(appAs())
    .post(GENERATE)
    .send({ includeResume: true });

  expect(response.status).toBe(200);

  expect(response.body.model)
    .toBe("rule-based-fallback");

  expect(response.body.usedResume).toBe(1);

  expect(response.body.coverLetter)
    .toContain("React");

  expect(response.body.coverLetter)
    .toContain("Node.js");

  expect(mockExtractText)
    .toHaveBeenCalledTimes(1);

  expect(mockFetch)
    .not.toHaveBeenCalled();
});

it("generates a fallback letter with minimal candidate information", async () => {
  vi.stubEnv("OPENAI_API_KEY", "");

  const response = await request(
    appAs({ userId: seekerB }),
  )
    .post(GENERATE)
    .send({ includeResume: false });

  expect(response.status).toBe(200);

  expect(response.body.model)
    .toBe("rule-based-fallback");

  expect(response.body.coverLetter)
    .toContain("Junior Software Developer");

  expect(response.body.coverLetter.length)
    .toBeGreaterThan(0);

  expect(response.body.usedResume).toBe(0);

  expect(mockFetch)
    .not.toHaveBeenCalled();
});
});

describe("US-17 — Database and draft management", () => {
  it("stores the generated cover letter", async () => {
    await request(appAs())
      .post(GENERATE)
      .send({});

    const saved = db.prepare(`
      SELECT *
      FROM cover_letters
      WHERE user_id = ? AND job_id = ?
    `).get(seekerA, 1);

    expect(saved.generated_text).toBe(mockLetter);
    expect(saved.draft_text).toBe(mockLetter);
    expect(saved.resume_id).toBeNull();
  });

  it("retrieves a previously generated cover letter", async () => {
    const app = appAs();

    await request(app)
      .post(GENERATE)
      .send({});

    const response = await request(app).get(DRAFT);

    expect(response.status).toBe(200);
    expect(response.body.coverLetter).toBe(mockLetter);
  });

  it("saves edits while preserving the original AI output", async () => {
    const app = appAs();

    await request(app)
      .post(GENERATE)
      .send({});

    const editedLetter =
      "This is my updated personalized cover letter.";

    const response = await request(app)
      .patch(DRAFT)
      .send({ coverLetter: editedLetter });

    expect(response.status).toBe(200);

    expect(response.body.coverLetter)
      .toBe(editedLetter);

    expect(response.body.generatedText)
      .toBe(mockLetter);

    const saved = await request(app).get(DRAFT);

    expect(saved.body.coverLetter)
      .toBe(editedLetter);
  });

  it("regenerates without creating duplicate drafts", async () => {
    const app = appAs();

    await request(app)
      .post(GENERATE)
      .send({});

    await request(app)
      .post(GENERATE)
      .send({});

    const count = db.prepare(`
      SELECT COUNT(*) AS total
      FROM cover_letters
      WHERE user_id = ? AND job_id = ?
    `).get(seekerA, 1);

    expect(count.total).toBe(1);
  });

  it("rejects empty or oversized edited letters", async () => {
    const app = appAs();

    await request(app)
      .post(GENERATE)
      .send({});

    const empty = await request(app)
      .patch(DRAFT)
      .send({ coverLetter: "" });

    const oversized = await request(app)
      .patch(DRAFT)
      .send({ coverLetter: "A".repeat(2001) });

    expect(empty.status).toBe(400);
    expect(oversized.status).toBe(400);
  });
});

describe("US-17 — Authentication and authorization", () => {
  it("rejects unauthenticated requests", async () => {
    const response = await request(
      appAs({ userId: null }),
    )
      .post(GENERATE)
      .send({});

    expect(response.status).toBe(401);

    expect(mockFetch)
      .not.toHaveBeenCalled();
  });

  it("rejects recruiters", async () => {
    const response = await request(
      appAs({
        userId: 1,
        role: "RECRUITER",
      }),
    )
      .post(GENERATE)
      .send({});

    expect(response.status).toBe(403);

    expect(mockFetch)
      .not.toHaveBeenCalled();
  });

  it("prevents users from reading another user's draft", async () => {
    await request(appAs({ userId: seekerA }))
      .post(GENERATE)
      .send({});

    const response = await request(
      appAs({ userId: seekerB }),
    ).get(DRAFT);

    expect(response.status).toBe(404);
  });

  it("prevents users from modifying another user's draft", async () => {
    await request(appAs({ userId: seekerA }))
      .post(GENERATE)
      .send({});

    const response = await request(
      appAs({ userId: seekerB }),
    )
      .patch(DRAFT)
      .send({
        coverLetter: "Unauthorized modification",
      });

    expect(response.status).toBe(404);

    const original = await request(
      appAs({ userId: seekerA }),
    ).get(DRAFT);

    expect(original.body.coverLetter)
      .toBe(mockLetter);
  });
});

describe("US-17 — Rate limiting", () => {
  it("rejects generation after five requests per minute", async () => {
    const app = appAs();

    for (let i = 0; i < 5; i++) {
      const response = await request(app)
        .post(GENERATE)
        .send({});

      expect(response.status).toBe(200);
    }

    const blocked = await request(app)
      .post(GENERATE)
      .send({});

    expect(blocked.status).toBe(429);
    expect(blocked.headers["retry-after"])
      .toBeDefined();

    expect(mockFetch).toHaveBeenCalledTimes(5);

    // Retrieving drafts must remain available.
    const draft = await request(app).get(DRAFT);

    expect(draft.status).toBe(200);
  });
});