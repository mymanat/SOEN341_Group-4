import {
  afterEach,  
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import request from "supertest";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { setupDatabase } from "./helpers/testApp";

const require = createRequire(import.meta.url);

const db = require("../config/db");
const jobMatchingRoutes = require("../routes/jobMatching");
const pdfParseModule = require("pdf-parse");

const uploadsDirectory = path.join(
  __dirname,
  "..",
  "uploads",
  "resumes",
);

const createdTestFiles = [];

let seekerId;
let recruiterId;

beforeAll(() => {
  setupDatabase();

  recruiterId = Number(
    db.prepare("SELECT recruiter_id FROM jobs WHERE id = 1").get()
      .recruiter_id,
  );

  seekerId = Number(
    db.prepare(`
      INSERT INTO users (email, password, role)
      VALUES (?, ?, ?)
    `).run("matching-seeker@example.test", "hash", "JOB_SEEKER")
      .lastInsertRowid,
  );
});

beforeEach(() => {
  db.prepare("DELETE FROM applications").run();
  db.prepare("DELETE FROM resumes").run();
  db.prepare("DELETE FROM profiles").run();

  delete process.env.OPENAI_API_KEY;
});

afterEach(() => {
  vi.restoreAllMocks();

  while (createdTestFiles.length > 0) {
    const filename = createdTestFiles.pop();

    try {
      fs.unlinkSync(path.join(uploadsDirectory, filename));
    } catch (_) {
      // Ignore files that have already been deleted.
    }
  }
});

function appAs(userId = seekerId, role = "JOB_SEEKER") {
  const app = express();

  app.use(express.json());

  app.use((req, _res, next) => {
    req.session = userId ? { userId, role } : {};
    next();
  });

  app.use("/api/jobs", jobMatchingRoutes);

  return app;
}

function createSeekerProfile(userId = seekerId) {
  db.prepare(`
    INSERT INTO profiles (
      user_id,
      username,
      first_name,
      last_name,
      location,
      bio,
      skills,
      experience,
      education
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    "testcandidate",
    "Test",
    "Candidate",
    "Montreal",
    "Interested in software development and data analysis.",
    "JavaScript, React, Python, SQL",
    "Experience building web applications.",
    "Bachelor of Engineering",
  );
}

function seedResumeForUser(userId) {
  const storedFilename = `matching-test-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}.pdf`;

  fs.mkdirSync(uploadsDirectory, { recursive: true });

  fs.writeFileSync(
    path.join(uploadsDirectory, storedFilename),
    "%PDF-1.4 dummy test content",
  );

  createdTestFiles.push(storedFilename);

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
    userId,
    "Sample_Resume.pdf",
    storedFilename,
    "application/pdf",
    1024,
  );
}

function mockPdfText(text) {
  return vi.spyOn(
    pdfParseModule.PDFParse.prototype,
    "getText",
  ).mockResolvedValue({ text });
}

describe("GET /api/jobs/recommendations", () => {
  it("returns 401 when the user is not authenticated", async () => {
    const response = await request(appAs(null))
      .get("/api/jobs/recommendations");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Not authenticated");
  });

  it("returns 403 when a recruiter requests recommendations", async () => {
    const response = await request(appAs(recruiterId, "RECRUITER"))
      .get("/api/jobs/recommendations");

    expect(response.status).toBe(403);
    expect(response.body.message).toBe(
      "You do not have permission to access this resource",
    );
  });

  it("returns 404 when the job seeker has no profile", async () => {
    const response = await request(appAs())
      .get("/api/jobs/recommendations");

    expect(response.status).toBe(404);
    expect(response.body.message).toBe(
      "Complete your profile before requesting job recommendations",
    );
  });

  it("returns job recommendations for a job seeker with a profile", async () => {
    createSeekerProfile();

    const response = await request(appAs())
      .get("/api/jobs/recommendations");

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty("recommendations");
    expect(response.body.recommendations.length).toBeGreaterThan(0);
    expect(response.body.recommendations[0]).toHaveProperty("matchScore");
    expect(response.body.recommendations[0]).toHaveProperty("matchingSkills");
    expect(response.body.recommendations[0]).toHaveProperty("missingSkills");
  });

  it("identifies matching skills and calculates the match score", async () => {
    createSeekerProfile();

    const response = await request(appAs())
      .get("/api/jobs/recommendations");

    expect(response.status).toBe(200);

    const jobOne = response.body.recommendations.find(
      (recommendation) => recommendation.jobId === 1,
    );

    expect(jobOne).toBeDefined();
    expect(jobOne.matchingSkills).toContain("JavaScript");
    expect(jobOne.matchingSkills).toContain("React");

    const totalSkills =
      jobOne.matchingSkills.length + jobOne.missingSkills.length;

    expect(jobOne.matchScore).toBe(
      Math.round((jobOne.matchingSkills.length / totalSkills) * 100),
    );
  });

  it("does not recommend jobs the candidate has already applied to", async () => {
    createSeekerProfile();

    db.prepare(`
      INSERT INTO applications (user_id, job_id)
      VALUES (?, ?)
    `).run(seekerId, 1);

    const response = await request(appAs())
      .get("/api/jobs/recommendations");

    expect(response.status).toBe(200);

    const recommendedJobIds = response.body.recommendations.map(
      (recommendation) => recommendation.jobId,
    );

    expect(recommendedJobIds).not.toContain(1);
  });

  it("uses AI-generated explanations when the AI request succeeds", async () => {
    createSeekerProfile();

    process.env.OPENAI_API_KEY = "test-api-key";

    const mockExplanation = "Your JavaScript and React skills match this role.";

    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                recommendations: [
                  {
                    jobId: 1,
                    explanation: mockExplanation,
                  },
                ],
              }),
            },
          },
        ],
      }),
    });

    const response = await request(appAs())
      .get("/api/jobs/recommendations");

    expect(response.status).toBe(200);

    const jobOne = response.body.recommendations.find(
      (recommendation) => recommendation.jobId === 1,
    );

    expect(jobOne).toBeDefined();
    expect(jobOne.explanation).toBe(mockExplanation);
    expect(jobOne.matchingMethod).toBe("ai-assisted");
    expect(jobOne.matchScore).toBeGreaterThan(0);
  });

  it("falls back to local recommendations when the AI request fails", async () => {
    createSeekerProfile();

    process.env.OPENAI_API_KEY = "test-api-key";

    vi.spyOn(globalThis, "fetch").mockRejectedValue(
      new Error("Simulated OpenAI connection failure"),
    );

    const response = await request(appAs())
      .get("/api/jobs/recommendations");

    expect(response.status).toBe(200);
    expect(response.body.recommendations.length).toBeGreaterThan(0);

    const jobOne = response.body.recommendations.find(
      (recommendation) => recommendation.jobId === 1,
    );

    expect(jobOne).toBeDefined();
    expect(jobOne.matchScore).toBeGreaterThan(0);
    expect(jobOne.matchingMethod).toBe("rule-based");
  });

  it("uses extracted resume skills when generating recommendations", async () => {
    createSeekerProfile();

    seedResumeForUser(seekerId);

    mockPdfText(
      "Software developer with experience using Git and REST APIs.",
    );

    const response = await request(appAs())
      .get("/api/jobs/recommendations");

    expect(response.status).toBe(200);

    const jobOne = response.body.recommendations.find(
      (recommendation) => recommendation.jobId === 1,
    );

    expect(jobOne).toBeDefined();
    expect(jobOne.matchingSkills).toContain("Git");
    expect(jobOne.matchingSkills).toContain("REST APIs");
  });

  // Same session object across requests, like a signed-in browser.
  function appWithSession() {
    const session = { userId: seekerId, role: "JOB_SEEKER" };
    const app = express();
    app.use((req, _res, next) => {
      req.session = session;
      next();
    });
    app.use("/api/jobs", jobMatchingRoutes);
    return app;
  }

  function mockAi() {
    process.env.OPENAI_API_KEY = "test-api-key";

    return vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{
          message: {
            content: JSON.stringify({
              recommendations: [{ jobId: 1, explanation: "Good match." }],
            }),
          },
        }],
      }),
    });
  }

  it("reuses the session results without calling the AI again", async () => {
    createSeekerProfile();
    const aiRequest = mockAi();
    const app = appWithSession();

    const first = await request(app).get("/api/jobs/recommendations");
    const second = await request(app).get("/api/jobs/recommendations");

    expect(second.body).toEqual(first.body);
    expect(aiRequest).toHaveBeenCalledTimes(1);
  });

  it("calls the AI again after the profile changes", async () => {
    createSeekerProfile();
    const aiRequest = mockAi();
    const app = appWithSession();

    await request(app).get("/api/jobs/recommendations");
    db.prepare("UPDATE profiles SET skills = ? WHERE user_id = ?")
      .run("SQL", seekerId);
    await request(app).get("/api/jobs/recommendations");

    expect(aiRequest).toHaveBeenCalledTimes(2);
  });

  it("shares one AI call between simultaneous requests", async () => {
    createSeekerProfile();
    const aiRequest = mockAi();
    const app = appWithSession();

    await Promise.all([
      request(app).get("/api/jobs/recommendations"),
      request(app).get("/api/jobs/recommendations"),
    ]);

    expect(aiRequest).toHaveBeenCalledTimes(1);
  });

  it("retries the AI after a failed request instead of saving the fallback", async () => {
    createSeekerProfile();
    const aiRequest = mockAi().mockRejectedValueOnce(new Error("Simulated failure"));
    const app = appWithSession();

    await request(app).get("/api/jobs/recommendations");
    const second = await request(app).get("/api/jobs/recommendations");

    expect(aiRequest).toHaveBeenCalledTimes(2);
    expect(
      second.body.recommendations.find((item) => item.jobId === 1).matchingMethod,
    ).toBe("ai-assisted");
  });

  it("returns AI qualifications and only requirements found in the posting", async () => {
    createSeekerProfile();
    const aiRequest = mockAi().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{
          message: {
            content: JSON.stringify({
              recommendations: [{
                jobId: 1,
                explanation: "Good match.",
                matchingQualifications: ["Bachelor of Engineering", "react", 42, ""],
                additionalSkills: ["web applications", "Git", "Security clearance"],
              }],
            }),
          },
        }],
      }),
    });

    const response = await request(appWithSession())
      .get("/api/jobs/recommendations");
    const jobOne = response.body.recommendations.find((item) => item.jobId === 1);

    expect(jobOne.matchingQualifications).toEqual(["Bachelor of Engineering"]);
    // "Git" is already a missing skill and the posting never asks for clearance.
    expect(jobOne.additionalSkills).toEqual(["web applications"]);

    const sent = JSON.parse(
      JSON.parse(aiRequest.mock.calls[0][1].body).messages[1].content,
    );
    const postingOne = sent.jobPostings.find((posting) => posting.jobId === 1);
    expect(sent.jobPostings.length).toBeLessThanOrEqual(5);
    expect(postingOne.matchingSkills).toEqual(jobOne.matchingSkills);
    expect(postingOne.missingSkills).toEqual(jobOne.missingSkills);
  });

  it("returns an explanation and empty AI lists without an API key", async () => {
    createSeekerProfile();

    const response = await request(appWithSession())
      .get("/api/jobs/recommendations");
    const jobOne = response.body.recommendations.find((item) => item.jobId === 1);

    expect(jobOne.explanation).toContain("Your background matches");
    expect(jobOne.matchingQualifications).toEqual([]);
    expect(jobOne.additionalSkills).toEqual([]);
  });
});
