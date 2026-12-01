
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import express from "express";
import session from "express-session";
import request from "supertest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const db = require("../config/db");
const authRoutes = require("../routes/auth");
const resumeRoutes = require("../routes/resume");

const app = express();
app.use(express.json());

app.use(
  session({
    secret: "test-session-secret",
    resave: false,
    saveUninitialized: false,
  }),
);

app.use("/api/auth", authRoutes);
app.use("/api/resume", resumeRoutes);

const seeker = {
  firstName: "Resume",
  lastName: "Tester",
  userName: "resumetester",
  email: "resume@test.com",
  password: "ResumeTest#2026",
  role: "JOB_SEEKER",
};

const recruiter = {
  firstName: "Recruiter",
  lastName: "Tester",
  userName: "recruitertester",
  email: "recruiter@test.com",
  password: "RecruiterTest#2026",
  role: "RECRUITER",
};

const pdfFile = Buffer.from("%PDF-1.4\nTest resume content");

let seekerAgent;
let recruiterAgent;
let resumeId;
let recruiterId;
let seekerId;

beforeAll(async () => {
  db.exec(
    readFileSync(
      new URL("../database/schema.sql", import.meta.url),
      "utf8",
    ),
  );

  await request(app).post("/api/auth/register").send(seeker).expect(201);
  await request(app).post("/api/auth/register").send(recruiter).expect(201);

  seekerId = db.prepare("SELECT id FROM users WHERE email = ?")
    .get(seeker.email).id;

  recruiterId = db.prepare("SELECT id FROM users WHERE email = ?")
    .get(recruiter.email).id;

  seekerAgent = request.agent(app);
  recruiterAgent = request.agent(app);

  await seekerAgent.post("/api/auth/login")
    .send({ email: seeker.email, password: seeker.password })
    .expect(200);

  await recruiterAgent.post("/api/auth/login")
    .send({ email: recruiter.email, password: recruiter.password })
    .expect(200);
});

afterAll(async () => {
  // Remove only files belonging to resumes created by this test database.
  const resumes = db.prepare("SELECT stored_filename FROM resumes").all();

  for (const resume of resumes) {
    await fs.rm(
      path.join(__dirname, "..", "uploads", "resumes", resume.stored_filename),
      { force: true },
    );
  }
});

describe("Resume management", () => {
  it("uploads a valid PDF resume", async () => {
    const response = await seekerAgent
      .post("/api/resume")
      .attach("resume", pdfFile, "my-resume.pdf")
      .expect(201);

    expect(response.body.message).toBe("Resume uploaded successfully");
    expect(response.body.resume.originalFilename).toBe("my-resume.pdf");
    expect(response.body.resume.mimeType).toBe("application/pdf");
    expect(response.body.resume.sizeBytes).toBe(pdfFile.length);

    resumeId = response.body.resume.id;
  });

  it("retrieves the uploaded resume metadata", async () => {
    const response = await seekerAgent
      .get("/api/resume")
      .expect(200);

    expect(response.body).toMatchObject({
      id: resumeId,
      originalFilename: "my-resume.pdf",
      mimeType: "application/pdf",
    });
  });

  it("downloads the uploaded resume", async () => {
    const response = await seekerAgent
      .get("/api/resume/download")
      .expect(200);

    expect(response.headers["content-type"]).toContain("application/pdf");
    expect(response.headers["content-disposition"]).toContain("my-resume.pdf");
    expect(response.body).toEqual(pdfFile);
  });

  it("replaces an existing resume while preserving its ID", async () => {
    const replacement = Buffer.from("%PDF-1.4\nUpdated resume");

    const response = await seekerAgent
      .post("/api/resume")
      .attach("resume", replacement, "updated-resume.pdf")
      .expect(200);

    expect(response.body.message).toBe("Resume replaced successfully");
    expect(response.body.resume.id).toBe(resumeId);
    expect(response.body.resume.originalFilename).toBe("updated-resume.pdf");
    expect(response.body.resume.sizeBytes).toBe(replacement.length);
  });

  it("rejects uploads without a file", async () => {
    await seekerAgent.post("/api/resume").expect(400);
  });

  it("rejects files with an invalid extension or signature", async () => {
    await seekerAgent
      .post("/api/resume")
      .attach("resume", Buffer.from("This is not a PDF"), "fake.pdf")
      .expect(400);

    await seekerAgent
      .post("/api/resume")
      .attach("resume", pdfFile, "resume.txt")
      .expect(400);
  });

  it("prevents recruiters from accessing resume endpoints", async () => {
    await recruiterAgent.get("/api/resume").expect(403);

    await recruiterAgent
      .post("/api/resume")
      .attach("resume", pdfFile, "resume.pdf")
      .expect(403);

    await recruiterAgent.get("/api/resume/download").expect(403);
    await recruiterAgent.delete("/api/resume").expect(403);
  });

  it("prevents unauthenticated users from accessing resumes", async () => {
    await request(app).get("/api/resume").expect(401);
    await request(app).post("/api/resume").expect(401);
    await request(app).get("/api/resume/download").expect(401);
    await request(app).delete("/api/resume").expect(401);
  });

  it("prevents deleting a resume attached to an application", async () => {
    const job = db.prepare(`
      INSERT INTO jobs (recruiter_id, title, company, description)
      VALUES (?, ?, ?, ?)
    `).run(recruiterId, "Test Job", "Test Company", "Test description");

    db.prepare(`
      INSERT INTO applications (user_id, job_id, resume_id)
      VALUES (?, ?, ?)
    `).run(seekerId, job.lastInsertRowid, resumeId);

    await seekerAgent
      .delete("/api/resume")
      .expect(409);
  });

  it("deletes a resume when it is no longer attached to an application", async () => {
    db.prepare("DELETE FROM applications WHERE user_id = ?")
      .run(seekerId);

    const response = await seekerAgent
      .delete("/api/resume")
      .expect(200);

    expect(response.body.message).toBe("Resume deleted successfully");
  });

  it("returns 404 when no resume exists", async () => {
    await seekerAgent.get("/api/resume").expect(404);
    await seekerAgent.get("/api/resume/download").expect(404);
    await seekerAgent.delete("/api/resume").expect(404);
  });
});
