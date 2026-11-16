import { beforeAll, beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { setupDatabase } from "./helpers/testApp";

const require = createRequire(import.meta.url);
const db = require("../config/db");
const resumeRoutes = require("../routes/resume");
const pdfParseModule = require("pdf-parse");

const uploadsDirectory = path.join(__dirname, "..", "uploads", "resumes");
const createdTestFiles = [];

let seekerId;
let otherSeekerId;
let recruiterId;

beforeAll(() => {
  setupDatabase();
  recruiterId = Number(db.prepare("SELECT recruiter_id FROM jobs WHERE id = 1").get().recruiter_id);
  seekerId = Number(
    db.prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
      .run("ai-seeker@example.test", "hash", "JOB_SEEKER").lastInsertRowid
  );
  otherSeekerId = Number(
    db.prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
      .run("ai-other@example.test", "hash", "JOB_SEEKER").lastInsertRowid
  );
});

beforeEach(() => {
  db.prepare("DELETE FROM resume_feedbacks").run();
  db.prepare("DELETE FROM resumes").run();
  delete process.env.OPENAI_API_KEY;
});

afterEach(() => {
  vi.restoreAllMocks();
  while (createdTestFiles.length > 0) {
    const filename = createdTestFiles.pop();
    try {
      fs.unlinkSync(path.join(uploadsDirectory, filename));
    } catch (_) {
      // Ignore already-deleted test files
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
  app.use("/api/resume", resumeRoutes);
  return app;
}

function seedResumeForUser(userId, storedFilename = `test-${Date.now()}-${Math.random().toString(36).slice(2)}.pdf`) {
  fs.mkdirSync(uploadsDirectory, { recursive: true });
  fs.writeFileSync(path.join(uploadsDirectory, storedFilename), "%PDF-1.4 dummy test content");
  createdTestFiles.push(storedFilename);

  return Number(
    db.prepare(`
      INSERT INTO resumes (user_id, original_filename, stored_filename, mime_type, size_bytes)
      VALUES (?, ?, ?, ?, ?)
    `).run(userId, "Sample_Resume.pdf", storedFilename, "application/pdf", 1024).lastInsertRowid
  );
}

function mockPdfText(text) {
  return vi.spyOn(pdfParseModule.PDFParse.prototype, "getText").mockResolvedValue({ text });
}

describe("AI Resume Feedback API: Authentication & Authorization (Task 4.4)", () => {
  it("rejects unauthenticated requests with 401", async () => {
    const getRes = await request(appAs(null)).get("/api/resume/feedback");
    const postRes = await request(appAs(null)).post("/api/resume/feedback");

    expect(getRes.status).toBe(401);
    expect(postRes.status).toBe(401);
  });

  it("blocks recruiters from requesting or viewing job seeker resume feedback with 403", async () => {
    const getRes = await request(appAs(recruiterId, "RECRUITER")).get("/api/resume/feedback");
    const postRes = await request(appAs(recruiterId, "RECRUITER")).post("/api/resume/feedback");

    expect(getRes.status).toBe(403);
    expect(postRes.status).toBe(403);
  });

  it("isolates feedback per user so another job seeker cannot see someone else's report", async () => {
    const resumeId = seedResumeForUser(seekerId);
    db.prepare(`
      INSERT INTO resume_feedbacks (resume_id, user_id, overall_score, strengths, improvements, summary)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(resumeId, seekerId, 88, JSON.stringify(["Strong SQL"]), JSON.stringify(["Add metrics"]), "Solid profile");

    seedResumeForUser(otherSeekerId);
    const otherRes = await request(appAs(otherSeekerId)).get("/api/resume/feedback");
    expect(otherRes.status).toBe(404);
  });
});

describe("AI Resume Feedback API: Text Parsing & Analysis (Tasks 4.1 & 4.3)", () => {
  it("returns 404 when requesting feedback without an uploaded resume", async () => {
    const res = await request(appAs()).post("/api/resume/feedback");
    expect(res.status).toBe(404);
    expect(res.body.message).toMatch(/upload a resume/i);
  });

  it("returns 422 when the uploaded file has insufficient readable text", async () => {
    seedResumeForUser(seekerId);
    mockPdfText("Too short");

    const res = await request(appAs()).post("/api/resume/feedback");
    expect(res.status).toBe(422);
    expect(res.body.message).toMatch(/readable text/i);
  });

  it("generates, persists, and retrieves structured AI feedback using the built-in analyzer", async () => {
    seedResumeForUser(seekerId);
    mockPdfText(
      "Education: Bachelor of Engineering at Concordia University. Technical Skills: JavaScript, React, Node.js, SQL. Experience: Software Developer Intern where I built REST APIs and increased performance by 30%."
    );

    const postRes = await request(appAs()).post("/api/resume/feedback");
    expect(postRes.status).toBe(201);
    expect(postRes.body.feedback.overallScore).toBeGreaterThanOrEqual(80);
    expect(Array.isArray(postRes.body.feedback.strengths)).toBe(true);
    expect(Array.isArray(postRes.body.feedback.improvements)).toBe(true);
    expect(typeof postRes.body.feedback.summary).toBe("string");

    const getRes = await request(appAs()).get("/api/resume/feedback");
    expect(getRes.status).toBe(200);
    expect(getRes.body.id).toBe(postRes.body.feedback.id);
    expect(getRes.body.overallScore).toBe(postRes.body.feedback.overallScore);
  });

  it("supports external OpenAI LLM responses when OPENAI_API_KEY is configured", async () => {
    seedResumeForUser(seekerId);
    process.env.OPENAI_API_KEY = "sk-test-mock-key";

    mockPdfText(
      "Software Engineer with 3 years of experience building scalable web applications in React and Node.js."
    );
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                overallScore: 91,
                summary: "Strong full-stack engineering resume.",
                strengths: ["Clear React and Node.js stack"],
                improvements: ["Add link to live portfolio"],
              }),
            },
          },
        ],
      }),
    });

    const res = await request(appAs()).post("/api/resume/feedback");
    expect(res.status).toBe(201);
    expect(res.body.feedback.overallScore).toBe(91);
    expect(res.body.feedback.summary).toBe("Strong full-stack engineering resume.");
  });
});