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
