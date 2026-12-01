/**
 * US-16: job posting statistics, backend tests (Tasks 4.1 - 4.5).
 *
 * Integration-style tests (HTTP + controller + SQLite) on the isolated
 * in-memory database, plus direct checks of the stats service.
 * Fixture jobs come from helpers/testApp: job 1 and job 2 are OPEN,
 * job 8 is CLOSED, and user 1 is the recruiter who owns every job.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { createRequire } from "node:module";
import { db, setupDatabase } from "./helpers/testApp";

const require = createRequire(import.meta.url);
const jobsRoutes = require("../routes/jobs");
const applicationRoutes = require("../routes/applications");
const recruiterRoutes = require("../routes/recruiter");
const {
  CACHE_TTL_MS,
  MIN_APPLICATIONS_FOR_RATES,
  clearJobStatsCache,
  competitionLevel,
} = require("../services/jobStatsService");

const RECRUITER_ID = 1;
const OPEN_JOB = 1;
const OTHER_OPEN_JOB = 2;
const CLOSED_JOB = 8;

const seekers = [];

beforeAll(() => {
  setupDatabase();
  const insertUser = db.prepare(
    "INSERT INTO users (email, password, role) VALUES (?, ?, 'JOB_SEEKER')",
  );
  for (let i = 1; i <= 20; i += 1) {
    seekers.push(Number(insertUser.run(`stats-seeker-${i}@test.local`, "hash").lastInsertRowid));
  }
});

beforeEach(() => {
  db.prepare("DELETE FROM job_views").run();
  db.prepare("DELETE FROM application_status_history").run();
  db.prepare("DELETE FROM applications").run();
  db.prepare("DELETE FROM notifications").run();
  clearJobStatsCache();
});

afterEach(() => {
  vi.useRealTimers();
});

// session === null means a logged-out visitor.
function appAs(session = null) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.session = session ?? {};
    next();
  });
  app.use("/api/jobs", jobsRoutes);
  app.use("/api", applicationRoutes);
  app.use("/api/recruiter", recruiterRoutes);
  return app;
}

const asSeeker = (index = 0) => appAs({ userId: seekers[index], role: "JOB_SEEKER" });
const asRecruiter = () => appAs({ userId: RECRUITER_ID, role: "RECRUITER" });
const asVisitor = () => appAs(null);

// Insert an application plus its status history, as the real flow would.
function addApplication(seekerIndex, jobId, statuses = ["Applied"]) {
  const applicationId = Number(db.prepare(`
    INSERT INTO applications (user_id, job_id, status) VALUES (?, ?, ?)
  `).run(seekers[seekerIndex], jobId, statuses.at(-1)).lastInsertRowid);

  const insertHistory = db.prepare(`
    INSERT INTO application_status_history (application_id, status) VALUES (?, ?)
  `);
  for (const status of statuses) insertHistory.run(applicationId, status);
  return applicationId;
}

function addApplications(jobId, statusLists) {
  statusLists.forEach((statuses, index) => addApplication(index, jobId, statuses));
}

const getStats = (jobId, app = asVisitor()) => request(app).get(`/api/jobs/${jobId}/stats`);

// Task 4.1
describe("POST /api/jobs/:id/view - view count increments", () => {
  it("counts a job seeker's first view and stores the viewer and timestamp", async () => {
    const res = await request(asSeeker(0)).post(`/api/jobs/${OPEN_JOB}/view`);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ counted: true });

    const row = db.prepare("SELECT * FROM job_views WHERE job_id = ?").get(OPEN_JOB);
    expect(row.viewer_id).toBe(seekers[0]);
    expect(row.viewed_at).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    expect((await getStats(OPEN_JOB)).body.views).toBe(1);
  });

  it("does not count the same seeker twice for the same job", async () => {
    await request(asSeeker(0)).post(`/api/jobs/${OPEN_JOB}/view`);
    const repeat = await request(asSeeker(0)).post(`/api/jobs/${OPEN_JOB}/view`);

    expect(repeat.status).toBe(200);
    expect(repeat.body).toEqual({ counted: false });
    expect((await getStats(OPEN_JOB)).body.views).toBe(1);
  });

  it("counts different seekers separately and keeps jobs separate", async () => {
    await request(asSeeker(0)).post(`/api/jobs/${OPEN_JOB}/view`);
    await request(asSeeker(1)).post(`/api/jobs/${OPEN_JOB}/view`);
    await request(asSeeker(2)).post(`/api/jobs/${OPEN_JOB}/view`);
    await request(asSeeker(0)).post(`/api/jobs/${OTHER_OPEN_JOB}/view`);

    expect((await getStats(OPEN_JOB)).body.views).toBe(3);
    expect((await getStats(OTHER_OPEN_JOB)).body.views).toBe(1);
  });

  it("requires a logged-in user", async () => {
    const res = await request(asVisitor()).post(`/api/jobs/${OPEN_JOB}/view`);

    expect(res.status).toBe(401);
    expect(db.prepare("SELECT COUNT(*) AS n FROM job_views").get().n).toBe(0);
  });

  it("does not count recruiter views", async () => {
    const res = await request(asRecruiter()).post(`/api/jobs/${OPEN_JOB}/view`);

    expect(res.status).toBe(403);
    expect(db.prepare("SELECT COUNT(*) AS n FROM job_views").get().n).toBe(0);
  });

  it("rejects closed jobs, missing jobs and invalid IDs", async () => {
    expect((await request(asSeeker()).post(`/api/jobs/${CLOSED_JOB}/view`)).status).toBe(404);
    expect((await request(asSeeker()).post("/api/jobs/999/view")).status).toBe(404);
    expect((await request(asSeeker()).post("/api/jobs/abc/view")).status).toBe(400);
    expect((await request(asSeeker()).post("/api/jobs/0/view")).status).toBe(400);
    expect(db.prepare("SELECT COUNT(*) AS n FROM job_views").get().n).toBe(0);
  });
});

// Task 4.2
describe("GET /api/jobs/:id/stats - metric aggregation accuracy", () => {
  it("returns zeros and Low competition for a job with no activity", async () => {
    const res = await getStats(OPEN_JOB);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      jobId: OPEN_JOB,
      views: 0,
      applicants: 0,
      competitionLevel: "Low",
      ratesAvailable: false,
      responseRate: null,
      offerRate: null,
      minApplicationsForRates: MIN_APPLICATIONS_FOR_RATES,
    });
  });

  it("calculates response and offer rates from application statuses", async () => {
    addApplications(OPEN_JOB, [
      ["Applied"],
      ["Applied"],
      ["Applied", "Under Review"],
      ["Applied", "Interview"],
      ["Applied", "Interview", "Offered"],
      ["Applied", "Rejected"],
    ]);

    const { body } = await getStats(OPEN_JOB);

    expect(body.applicants).toBe(6);
    expect(body.ratesAvailable).toBe(true);
    expect(body.responseRate).toBe(67); // 4 of 6 got past Applied
    expect(body.offerRate).toBe(17); // 1 of 6 reached Offered
    expect(body.competitionLevel).toBe("Medium");
  });

  it("still counts an offer that was later rejected", async () => {
    addApplications(OPEN_JOB, [
      ["Applied", "Offered", "Rejected"],
      ["Applied"],
      ["Applied"],
      ["Applied"],
      ["Applied"],
    ]);

    const { body } = await getStats(OPEN_JOB);

    expect(body.responseRate).toBe(20);
    expect(body.offerRate).toBe(20);
  });

  it("reports 0% and 100% at the extremes", async () => {
    addApplications(OPEN_JOB, Array.from({ length: 5 }, () => ["Applied"]));
    addApplications(OTHER_OPEN_JOB, Array.from({ length: 5 }, () => ["Applied", "Offered"]));

    const none = (await getStats(OPEN_JOB)).body;
    const all = (await getStats(OTHER_OPEN_JOB)).body;

    expect([none.responseRate, none.offerRate]).toEqual([0, 0]);
    expect([all.responseRate, all.offerRate]).toEqual([100, 100]);
  });

  it("only counts applications for the requested job", async () => {
    addApplications(OPEN_JOB, [["Applied"], ["Applied", "Offered"]]);
    addApplication(5, OTHER_OPEN_JOB, ["Applied"]);

    expect((await getStats(OPEN_JOB)).body.applicants).toBe(2);
    expect((await getStats(OTHER_OPEN_JOB)).body.applicants).toBe(1);
  });

  it("maps applicant counts to competition levels at the boundaries", () => {
    expect(competitionLevel(0)).toBe("Low");
    expect(competitionLevel(4)).toBe("Low");
    expect(competitionLevel(5)).toBe("Medium");
    expect(competitionLevel(14)).toBe("Medium");
    expect(competitionLevel(15)).toBe("High");
    expect(competitionLevel(200)).toBe("High");
  });

  it("reports High competition once 15 seekers have applied", async () => {
    addApplications(OPEN_JOB, Array.from({ length: 15 }, () => ["Applied"]));

    expect((await getStats(OPEN_JOB)).body.competitionLevel).toBe("High");
  });

  it("returns 404 for closed or missing jobs and 400 for invalid IDs", async () => {
    expect((await getStats(CLOSED_JOB)).status).toBe(404);
    expect((await getStats(999)).status).toBe(404);
    expect((await getStats("abc")).status).toBe(400);
    expect((await getStats("1.5")).status).toBe(400);
  });
});

// Task 4.3
describe("job statistics cache", () => {
  it("serves cached stats until the cache entry expires", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    expect((await getStats(OPEN_JOB)).body.applicants).toBe(0);

    // Bypass the API so nothing clears the cache.
    addApplication(0, OPEN_JOB);
    expect((await getStats(OPEN_JOB)).body.applicants).toBe(0);

    vi.advanceTimersByTime(CACHE_TTL_MS + 1);
    expect((await getStats(OPEN_JOB)).body.applicants).toBe(1);
  });

  it("refreshes immediately after a new view", async () => {
    await getStats(OPEN_JOB);
    await request(asSeeker(0)).post(`/api/jobs/${OPEN_JOB}/view`);

    expect((await getStats(OPEN_JOB)).body.views).toBe(1);
  });

  it("refreshes immediately after a seeker applies and withdraws", async () => {
    await getStats(OPEN_JOB);

    const apply = await request(asSeeker(0)).post(`/api/jobs/${OPEN_JOB}/apply`).send({});
    expect(apply.status).toBe(201);
    expect((await getStats(OPEN_JOB)).body.applicants).toBe(1);

    const withdraw = await request(asSeeker(0)).delete(`/api/jobs/${OPEN_JOB}/apply`);
    expect(withdraw.status).toBe(200);
    expect((await getStats(OPEN_JOB)).body.applicants).toBe(0);
  });

  it("refreshes immediately after a recruiter changes an application status", async () => {
    addApplications(OPEN_JOB, Array.from({ length: 5 }, () => ["Applied"]));
    const target = db.prepare("SELECT id FROM applications WHERE job_id = ? LIMIT 1").get(OPEN_JOB);
    expect((await getStats(OPEN_JOB)).body.responseRate).toBe(0);

    const update = await request(asRecruiter())
      .patch(`/api/recruiter/applications/${target.id}/status`)
      .send({ status: "Under Review" });
    expect(update.status).toBe(200);

    expect((await getStats(OPEN_JOB)).body.responseRate).toBe(20);
  });

  it("keeps a separate cache entry for each job", async () => {
    await getStats(OPEN_JOB);
    await getStats(OTHER_OPEN_JOB);
    await request(asSeeker(0)).post(`/api/jobs/${OTHER_OPEN_JOB}/view`);

    expect((await getStats(OTHER_OPEN_JOB)).body.views).toBe(1);
    expect((await getStats(OPEN_JOB)).body.views).toBe(0);
  });
});

// Task 4.4
describe("job statistics privacy", () => {
  it("is readable by logged-out visitors, seekers and recruiters alike", async () => {
    for (const app of [asVisitor(), asSeeker(), asRecruiter()]) {
      expect((await getStats(OPEN_JOB, app)).status).toBe(200);
    }
  });

  it("returns only anonymous aggregate fields", async () => {
    addApplications(OPEN_JOB, Array.from({ length: 6 }, () => ["Applied", "Interview"]));
    for (let i = 0; i < 6; i += 1) {
      await request(asSeeker(i)).post(`/api/jobs/${OPEN_JOB}/view`);
    }

    const res = await getStats(OPEN_JOB);

    expect(Object.keys(res.body).sort()).toEqual([
      "applicants",
      "competitionLevel",
      "jobId",
      "minApplicationsForRates",
      "offerRate",
      "ratesAvailable",
      "responseRate",
      "views",
    ]);
    const text = JSON.stringify(res.body);
    expect(text).not.toMatch(/@|email|user_?id|viewer|cover|resume|status"/i);
  });

  it("hides rates below the minimum number of applications", async () => {
    // One applicant who got an offer: showing 100% would reveal their result.
    addApplication(0, OPEN_JOB, ["Applied", "Offered"]);
    addApplications(OTHER_OPEN_JOB, Array.from({ length: MIN_APPLICATIONS_FOR_RATES - 1 }, () => ["Applied", "Rejected"]));

    for (const jobId of [OPEN_JOB, OTHER_OPEN_JOB]) {
      const { body } = await getStats(jobId);
      expect(body.ratesAvailable).toBe(false);
      expect(body.responseRate).toBeNull();
      expect(body.offerRate).toBeNull();
    }
  });

  it("shows rates once the minimum is reached", async () => {
    addApplications(OPEN_JOB, Array.from({ length: MIN_APPLICATIONS_FOR_RATES }, () => ["Applied"]));

    const { body } = await getStats(OPEN_JOB);
    expect(body.ratesAvailable).toBe(true);
    expect(body.responseRate).toBe(0);
  });

  it("does not expose closed jobs' statistics", async () => {
    addApplications(CLOSED_JOB, Array.from({ length: 6 }, () => ["Applied"]));

    const res = await getStats(CLOSED_JOB);
    expect(res.status).toBe(404);
    expect(res.body).not.toHaveProperty("applicants");
  });
});

// Task 1.5: schema.sql is the migration; initDB re-applies it on every start.
describe("job statistics schema migration", () => {
  const schema = fs.readFileSync(path.join(__dirname, "../database/schema.sql"), "utf8");

  it("adds the table and indexes to an existing database without losing data", () => {
    const existing = new Database(":memory:");
    existing.exec(schema);
    existing.prepare("INSERT INTO users (email, password, role) VALUES ('r@x', 'h', 'RECRUITER')").run();
    existing.prepare("INSERT INTO jobs (recruiter_id, title, company, description) VALUES (1, 'T', 'C', 'D')").run();
    existing.exec("DROP TABLE job_views; DROP INDEX idx_applications_job_status;");

    existing.exec(schema);

    const objects = existing
      .prepare("SELECT name FROM sqlite_master WHERE name IN (?, ?, ?)")
      .all("job_views", "idx_applications_job_status", "idx_status_history_application_status")
      .map((row) => row.name)
      .sort();
    expect(objects).toEqual([
      "idx_applications_job_status",
      "idx_status_history_application_status",
      "job_views",
    ]);
    expect(existing.prepare("SELECT COUNT(*) AS n FROM jobs").get().n).toBe(1);
    existing.close();
  });

  it("removes a job's views when the job is deleted", () => {
    const job = Number(db.prepare(`
      INSERT INTO jobs (recruiter_id, title, company, description) VALUES (?, 'Temp', 'Co', 'D')
    `).run(RECRUITER_ID).lastInsertRowid);
    db.prepare("INSERT INTO job_views (job_id, viewer_id) VALUES (?, ?)").run(job, seekers[0]);

    db.prepare("DELETE FROM jobs WHERE id = ?").run(job);

    expect(db.prepare("SELECT COUNT(*) AS n FROM job_views WHERE job_id = ?").get(job).n).toBe(0);
  });
});
