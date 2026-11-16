import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import express from "express";
import request from "supertest";
import { createRequire } from "node:module";

// Use the same CommonJS database instance as the Express controller.
const require = createRequire(import.meta.url);
const db = require("../config/db");
const recruiterRoutes = require("../routes/recruiter");

// The test configuration supplies an isolated in-memory database.
beforeAll(() => {
  db.exec(readFileSync(new URL("../database/schema.sql", import.meta.url), "utf8"));
  const insertUser = db.prepare("INSERT INTO users (id, email, password, role) VALUES (?, ?, ?, ?)");
  insertUser.run(1, "first@test.com", "unused", "RECRUITER");
  insertUser.run(2, "second@test.com", "unused", "RECRUITER");
  insertUser.run(3, "empty@test.com", "unused", "RECRUITER");
  const insertJob = db.prepare("INSERT INTO jobs (recruiter_id, title, company, description, status, created_at) VALUES (?, ?, ?, ?, ?, ?)");
  insertJob.run(1, "Open role", "First company", "Description", "OPEN", "2026-10-25 09:00:00");
  insertJob.run(1, "Closed role", "First company", "Description", "CLOSED", "2026-10-26 09:00:00");
  insertJob.run(2, "Other recruiter's role", "Second company", "Description", "OPEN", "2026-10-26 10:00:00");
});

function createApp(session = {}) {
  const app = express();
  // Supply a known session to exercise the actual auth and recruiter middleware.
  app.use(express.json());
  app.use((req, res, next) => { req.session = session; next(); });
  app.use("/api/recruiter", recruiterRoutes);
  return app;
}

describe("Recruiter route registration and own postings", () => {
  it("registers a valid handler and returns only the recruiter's open and closed postings", async () => {
    const response = await request(createApp({ userId: 1, role: "RECRUITER" }))
      .get("/api/recruiter/jobs").expect(200);
    expect(response.body.map((job) => job.title)).toEqual(["Closed role", "Open role"]);
    expect(response.body.every((job) => job.recruiter_id === 1)).toBe(true);
  });

  it("returns an empty array for a recruiter without postings", async () => {
    const response = await request(createApp({ userId: 3, role: "RECRUITER" }))
      .get("/api/recruiter/jobs").expect(200);
    expect(response.body).toEqual([]);
  });

  it("rejects an unauthenticated request", async () => {
    await request(createApp()).get("/api/recruiter/jobs").expect(401);
  });

  it("rejects a job seeker", async () => {
    await request(createApp({ userId: 4, role: "JOB_SEEKER" }))
      .get("/api/recruiter/jobs").expect(403);
  });
});

describe("Recruiter applications", () => {
  it("returns only applications for the recruiter's own jobs", async () => {
    const seeker = db.prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
      .run("seeker@test.com", "unused", "JOB_SEEKER");
    db.prepare("INSERT INTO profiles (user_id, username, first_name, last_name) VALUES (?, ?, ?, ?)")
      .run(seeker.lastInsertRowid, "ada", "Ada", "Lovelace");
    const unnamed = db.prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
      .run("unnamed@test.com", "unused", "JOB_SEEKER");
    const openJobId = db.prepare("SELECT id FROM jobs WHERE title = ?").get("Open role").id;
    const otherJobId = db.prepare("SELECT id FROM jobs WHERE title = ?").get("Other recruiter's role").id;
    db.prepare("INSERT INTO applications (user_id, job_id, status, cover_letter, applied_at) VALUES (?, ?, ?, ?, ?)")
      .run(seeker.lastInsertRowid, openJobId, "Applied", "Hello", "2026-11-02 12:00:00");
    db.prepare("INSERT INTO applications (user_id, job_id, status, applied_at) VALUES (?, ?, ?, ?)")
      .run(unnamed.lastInsertRowid, openJobId, "Under Review", "2026-11-03 12:00:00");
    db.prepare("INSERT INTO applications (user_id, job_id, status) VALUES (?, ?, ?)")
      .run(seeker.lastInsertRowid, otherJobId, "Applied");

    const response = await request(createApp({ userId: 1, role: "RECRUITER" }))
      .get("/api/recruiter/applications").expect(200);

    expect(response.body.map((application) => application.applicant_name)).toEqual([
      "unnamed@test.com",
      "Ada Lovelace",
    ]);
    expect(response.body[1]).toMatchObject({
      job_title: "Open role",
      applicant_email: "seeker@test.com",
      status: "Applied",
      cover_letter: "Hello",
    });
    expect(response.body.every((application) => application.job_title === "Open role")).toBe(true);
  });

  it("returns an empty list when nobody has applied", async () => {
    const response = await request(createApp({ userId: 3, role: "RECRUITER" }))
      .get("/api/recruiter/applications").expect(200);
    expect(response.body).toEqual([]);
  });

  it("rejects an unauthenticated request", async () => {
    await request(createApp()).get("/api/recruiter/applications").expect(401);
  });
});

describe("Creating a job posting", () => {
  it("publishes an open posting for the signed-in recruiter", async () => {
    const response = await request(createApp({ userId: 3, role: "RECRUITER" }))
      .post("/api/recruiter/jobs")
      .send({
        title: "  Notification Demo  ",
        company: "CareerConnect",
        description: "A role used to show notifications.",
        location: "",
        employment_type: "",
        category: "",
        salary: "",
        requirements: "",
      })
      .expect(201);

    const saved = db.prepare("SELECT * FROM jobs WHERE id = ?").get(response.body.id);
    expect(saved).toMatchObject({
      recruiter_id: 3,
      title: "Notification Demo",
      company: "CareerConnect",
      description: "A role used to show notifications.",
      status: "OPEN",
      location: null,
    });
  });

  it("rejects a posting without a title, company, or description", async () => {
    await request(createApp({ userId: 3, role: "RECRUITER" }))
      .post("/api/recruiter/jobs")
      .send({ title: "   ", company: "CareerConnect", description: "Details" })
      .expect(400);
  });
});
