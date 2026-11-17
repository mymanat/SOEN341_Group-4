/**
 * CareerConnect — US-06 submission + US-07 tracking, backend API tests.
 *
 * Uses the project's existing Vitest + Supertest dependencies, routes,
 * and isolated in-memory SQLite setup. No production database is touched.
 *
 * These are integration-style API tests (HTTP + controller + SQLite).
 * Place in server/tests/applications.test.js.
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import express from "express";
import { createRequire } from "node:module";
import { db, setupDatabase } from "./helpers/testApp";

const require = createRequire(import.meta.url);
const applicationRoutes = require("../routes/applications");

let seekerA;
let seekerB;
let resumeA;
let resumeB;

beforeAll(() => {
  // The existing helper creates the schema and job fixtures in :memory:.
  // Job 1 is OPEN; job 8 is CLOSED.
  setupDatabase();

  seekerA = Number(
    db.prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
      .run("applicant-a@test.local", "test-hash", "JOB_SEEKER").lastInsertRowid,
  );
  seekerB = Number(
    db.prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
      .run("applicant-b@test.local", "test-hash", "JOB_SEEKER").lastInsertRowid,
  );

  const saveResume = db.prepare(`
    INSERT INTO resumes
      (user_id, original_filename, stored_filename, mime_type, size_bytes)
    VALUES (?, ?, ?, ?, ?)
  `);
  resumeA = Number(saveResume.run(
    seekerA, "resume-a.pdf", "saved-a.pdf", "application/pdf", 1024,
  ).lastInsertRowid);
  resumeB = Number(saveResume.run(
    seekerB, "resume-b.pdf", "saved-b.pdf", "application/pdf", 2048,
  ).lastInsertRowid);
});

beforeEach(() => {
  db.prepare("DELETE FROM application_status_history").run();
  db.prepare("DELETE FROM applications").run();
});

// Inject a test-only authenticated session. Production uses express-session;
// the actual requireAuth middleware is still exercised by these tests.
function appAs({ userId = seekerA, role = "JOB_SEEKER" } = {}) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.session = { userId, role };
    next();
  });
  app.use("/api", applicationRoutes);
  return app;
}

function insertApplication({
  userId = seekerA,
  jobId = 1,
  resumeId = null,
  coverLetter = "",
  status = "Applied",
  seekerStatus = "Applied",
  appliedAt = "2026-10-20 10:00:00",
} = {}) {
  return Number(db.prepare(`
    INSERT INTO applications
      (user_id, job_id, resume_id, cover_letter, status, seeker_status, applied_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(userId, jobId, resumeId, coverLetter, status, seekerStatus, appliedAt).lastInsertRowid);
}

function insertHistory(applicationId, status, changedAt) {
  db.prepare(`
    INSERT INTO application_status_history
      (application_id, status, changed_at)
    VALUES (?, ?, ?)
  `).run(applicationId, status, changedAt);
}

function count(table) {
  const queries = {
    applications: "SELECT COUNT(*) AS n FROM applications",
    application_status_history:
      "SELECT COUNT(*) AS n FROM application_status_history",
  };
  return db.prepare(queries[table]).get().n;
}

describe("US-06 — POST /api/jobs/:id/apply", () => {
  it("submits successfully without optional resume/letter, saves Applied and history", async () => {
    const response = await request(appAs()).post("/api/jobs/1/apply").send({});
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      message: "Application submitted successfully",
      status: "Applied",
    });
    expect(response.body.applicationId).toEqual(expect.any(Number));

    const saved = db.prepare("SELECT * FROM applications WHERE id = ?")
      .get(response.body.applicationId);
    expect(saved).toMatchObject({
      user_id: seekerA,
      job_id: 1,
      resume_id: null,
      cover_letter: "",
      status: "Applied",
      seeker_status: "Applied",
    });
    expect(db.prepare("SELECT status FROM application_status_history WHERE application_id = ?")
      .all(saved.id)).toEqual([{ status: "Applied" }]);
  });

  it("persists an optional resume and cover letter", async () => {
    const response = await request(appAs()).post("/api/jobs/1/apply")
      .send({ resumeId: resumeA, coverLetter: "I am interested in this role." });
    expect(response.status).toBe(201);
    const saved = db.prepare("SELECT * FROM applications WHERE id = ?")
      .get(response.body.applicationId);
    expect(saved.resume_id).toBe(resumeA);
    expect(saved.cover_letter).toBe("I am interested in this role.");
  });

  it("accepts a cover letter of exactly 2000 characters", async () => {
    const letter = "x".repeat(2000);
    const response = await request(appAs()).post("/api/jobs/1/apply")
      .send({ coverLetter: letter });
    expect(response.status).toBe(201);
    expect(db.prepare("SELECT cover_letter FROM applications WHERE id = ?")
      .get(response.body.applicationId).cover_letter).toBe(letter);
  });

  it("returns 409 and does not create duplicates or extra history", async () => {
    expect((await request(appAs()).post("/api/jobs/1/apply").send({})).status).toBe(201);
    const again = await request(appAs()).post("/api/jobs/1/apply").send({});
    expect(again.status).toBe(409);
    expect(again.body.message).toBe("You have already applied for this job");
    expect(count("applications")).toBe(1);
    expect(count("application_status_history")).toBe(1);
  });

  it("rejects unauthenticated users with 401", async () => {
    const response = await request(appAs({ userId: null }))
      .post("/api/jobs/1/apply").send({});
    expect(response.status).toBe(401);
    expect(count("applications")).toBe(0);
  });

  it("rejects recruiters with 403", async () => {
    const response = await request(appAs({ role: "RECRUITER" }))
      .post("/api/jobs/1/apply").send({});
    expect(response.status).toBe(403);
    expect(count("applications")).toBe(0);
  });

  it("returns 404 for a job that does not exist", async () => {
    const response = await request(appAs()).post("/api/jobs/99999/apply").send({});
    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Job not found");
    expect(count("applications")).toBe(0);
  });

  it("returns 400 for a CLOSED job", async () => {
    const response = await request(appAs()).post("/api/jobs/8/apply").send({});
    expect(response.status).toBe(400);
    expect(response.body.message).toBe("This job is not accepting applications");
    expect(count("applications")).toBe(0);
  });

  it.each(["0", "-1", "abc", "1.5"])(
    "returns 400 for invalid job ID '%s'", async (id) => {
      const response = await request(appAs()).post(`/api/jobs/${id}/apply`).send({});
      expect(response.status).toBe(400);
    },
  );

  it("rejects cover letters longer than 2000 characters", async () => {
    const response = await request(appAs()).post("/api/jobs/1/apply")
      .send({ coverLetter: "x".repeat(2001) });
    expect(response.status).toBe(400);
    expect(count("applications")).toBe(0);
  });

  it("rejects resume IDs belonging to another user", async () => {
    const response = await request(appAs()).post("/api/jobs/1/apply")
      .send({ resumeId: resumeB });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Invalid resume selection");
    expect(count("applications")).toBe(0);
  });

  it("rejects a non-existent resume ID", async () => {
    const response = await request(appAs()).post("/api/jobs/1/apply")
      .send({ resumeId: 99999 });
    expect(response.status).toBe(400);
  });

  it("rolls back the application when inserting initial history fails", async () => {
    db.exec(`
      CREATE TRIGGER fail_history_for_test
      BEFORE INSERT ON application_status_history
      BEGIN
        SELECT RAISE(ABORT, 'test-forced history error');
      END;
    `);
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const response = await request(appAs()).post("/api/jobs/1/apply").send({});
      expect(response.status).toBe(500);
      expect(count("applications")).toBe(0);
      expect(count("application_status_history")).toBe(0);
    } finally {
      db.exec("DROP TRIGGER IF EXISTS fail_history_for_test");
      consoleSpy.mockRestore();
    }
  });
});

describe("US-07 — GET /api/applications/me", () => {
  it("returns an empty list for a new job seeker", async () => {
    const response = await request(appAs()).get("/api/applications/me");
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it("returns only the user's applications, with jobs and newest first", async () => {
    const oldId = insertApplication({ jobId: 1, appliedAt: "2026-10-20 10:00:00" });
    const newId = insertApplication({
      jobId: 2, status: "Under Review", appliedAt: "2026-10-22 10:00:00",
    });
    insertApplication({ userId: seekerB, jobId: 3, appliedAt: "2026-10-23 10:00:00" });

    const response = await request(appAs()).get("/api/applications/me");
    expect(response.status).toBe(200);
    expect(response.body.map((a) => a.id)).toEqual([newId, oldId]);
    expect(response.body.map((a) => a.job_title)).toEqual([
      "Frontend Developer Intern", "Junior Software Developer",
    ]);
    expect(response.body[0].status).toBe("Under Review");
    expect(response.body[0].seeker_status).toBe("Applied");
  });

  it("filters applications by seeker status", async () => {
  insertApplication({
    jobId: 1,
    seekerStatus: "Applied",
  });

  insertApplication({
    jobId: 2,
    seekerStatus: "Interview",
  });

  const response = await request(appAs())
    .get("/api/applications/me?status=Interview");

  expect(response.status).toBe(200);
  expect(response.body).toHaveLength(1);
  expect(response.body[0].seeker_status).toBe("Interview");
});

it("sorts applications oldest first", async () => {
  insertApplication({
    jobId: 1,
    appliedAt: "2026-10-20 10:00:00",
  });

  insertApplication({
    jobId: 2,
    appliedAt: "2026-10-22 10:00:00",
  });

  const response = await request(appAs())
    .get("/api/applications/me?sort=oldest");

  expect(response.status).toBe(200);
  expect(response.body[0].job_id).toBe(1);
  expect(response.body[1].job_id).toBe(2);
});

it("rejects an invalid status filter", async () => {
  const response = await request(appAs())
    .get("/api/applications/me?status=Opened");

  expect(response.status).toBe(400);
});

it("rejects an invalid sorting option", async () => {
  const response = await request(appAs())
    .get("/api/applications/me?sort=random");

  expect(response.status).toBe(400);
});

  it("requires authentication", async () => {
    const response = await request(appAs({ userId: null }))
      .get("/api/applications/me");
    expect(response.status).toBe(401);
  });
});

describe("US-07 — GET /api/applications/me/analytics", () => {
  it("returns zero counts when the seeker has no applications", async () => {
    const response = await request(appAs())
      .get("/api/applications/me/analytics");

    expect(response.status).toBe(200);
    expect(response.body.totalApplications).toBe(0);

    expect(response.body.statusCounts).toEqual({
      Applied: 0,
      "Under Review": 0,
      Interview: 0,
      Offered: 0,
      Rejected: 0,
    });

    expect(response.body.applicationsOverTime).toEqual([]);
  });

  it("returns status counts and weekly application totals for the logged-in seeker", async () => {
    insertApplication({
      userId: seekerA,
      jobId: 1,
      status: "Applied",
      appliedAt: "2026-10-10 10:00:00",
    });

    insertApplication({
      userId: seekerA,
      jobId: 2,
      status: "Interview",
      appliedAt: "2026-10-15 10:00:00",
    });

    insertApplication({
      userId: seekerA,
      jobId: 3,
      status: "Rejected",
      appliedAt: "2026-11-02 10:00:00",
    });

    // Another seeker's application must not be included.
    insertApplication({
      userId: seekerB,
      jobId: 4,
      status: "Offered",
      appliedAt: "2026-11-03 10:00:00",
    });

    const response = await request(appAs({ userId: seekerA }))
      .get("/api/applications/me/analytics");

    expect(response.status).toBe(200);
    expect(response.body.totalApplications).toBe(3);

    expect(response.body.statusCounts).toEqual({
      Applied: 1,
      "Under Review": 0,
      Interview: 1,
      Offered: 0,
      Rejected: 1,
    });

    // Default interval is "week"; weeks are labelled by their Monday.
    expect(response.body.interval).toBe("week");
    expect(response.body.range).toBe("all");
    expect(response.body.applicationsOverTime).toEqual([
      { period: "2026-10-05", count: 1 }, // Sat 10 Oct
      { period: "2026-10-12", count: 1 }, // Thu 15 Oct
      { period: "2026-11-02", count: 1 }, // Mon 2 Nov
    ]);
  });

  it("groups applications by week with Monday as the first day", async () => {
    // Sunday 11 Oct belongs to the week of Mon 5 Oct; Monday 12 Oct starts a new week.
    insertApplication({ jobId: 1, appliedAt: "2026-10-11 23:59:00" });
    insertApplication({ jobId: 2, appliedAt: "2026-10-12 00:00:00" });
    insertApplication({ jobId: 3, appliedAt: "2026-10-18 12:00:00" });

    const response = await request(appAs())
      .get("/api/applications/me/analytics?interval=week");

    expect(response.status).toBe(200);
    expect(response.body.applicationsOverTime).toEqual([
      { period: "2026-10-05", count: 1 },
      { period: "2026-10-12", count: 2 },
    ]);
  });

  it("groups applications by month when interval=month", async () => {
    insertApplication({ jobId: 1, appliedAt: "2026-10-10 10:00:00" });
    insertApplication({ jobId: 2, appliedAt: "2026-10-15 10:00:00" });
    insertApplication({ jobId: 3, appliedAt: "2026-11-02 10:00:00" });

    const response = await request(appAs())
      .get("/api/applications/me/analytics?interval=month");

    expect(response.status).toBe(200);
    expect(response.body.interval).toBe("month");
    expect(response.body.applicationsOverTime).toEqual([
      { period: "2026-10", count: 2 },
      { period: "2026-11", count: 1 },
    ]);
  });

  it("limits activity to the selected range but keeps all-time totals", async () => {
    const daysAgo = (days) =>
      new Date(Date.now() - days * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 19)
        .replace("T", " ");

    insertApplication({ jobId: 1, appliedAt: daysAgo(5) });
    insertApplication({ jobId: 2, appliedAt: daysAgo(60) });
    insertApplication({ jobId: 3, appliedAt: daysAgo(200) });

    const count = async (range) => {
      const response = await request(appAs())
        .get(`/api/applications/me/analytics?range=${range}&interval=month`);
      expect(response.status).toBe(200);
      expect(response.body.range).toBe(range);
      expect(response.body.totalApplications).toBe(3);
      return response.body.applicationsOverTime
        .reduce((total, item) => total + item.count, 0);
    };

    expect(await count("30d")).toBe(1);
    expect(await count("90d")).toBe(2);
    expect(await count("180d")).toBe(2);
    expect(await count("365d")).toBe(3);
    expect(await count("all")).toBe(3);
  });

  it("returns an empty activity list when no applications fall in the range", async () => {
    insertApplication({ jobId: 1, appliedAt: "2020-01-01 10:00:00" });

    const response = await request(appAs())
      .get("/api/applications/me/analytics?range=30d");

    expect(response.status).toBe(200);
    expect(response.body.totalApplications).toBe(1);
    expect(response.body.applicationsOverTime).toEqual([]);
  });

  it.each([
    ["range=1d"],
    ["range=forever"],
    ["range="],
    ["range=30d&range=90d"],
    ["interval=day"],
    ["interval=year"],
    ["interval="],
    ["interval=week&interval=month"],
    ["range=toString"],
    ["interval=constructor"],
    ["range=30d&interval=day"],
  ])("returns 400 for invalid query parameters (%s)", async (query) => {
    const response = await request(appAs())
      .get(`/api/applications/me/analytics?${query}`);

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/Invalid (range|interval)/);
  });

  it("checks the role before validating query parameters", async () => {
    const response = await request(appAs({ role: "RECRUITER" }))
      .get("/api/applications/me/analytics?range=bogus");

    expect(response.status).toBe(403);
  });

  it("requires authentication", async () => {
  const response = await request(appAs({ userId: null }))
    .get("/api/applications/me/analytics");

  expect(response.status).toBe(401);
});

  it("rejects recruiters", async () => {
    const response = await request(
      appAs({ userId: seekerA, role: "RECRUITER" })
    ).get("/api/applications/me/analytics");

    expect(response.status).toBe(403);
  });
});

describe("US-07 — GET /api/applications/:id", () => {
  it.each(["Applied", "Under Review", "Interview", "Offered", "Rejected"])(
    "returns allowed application status '%s' with matching history",
    async (status) => {
      const id = insertApplication({ status });
      insertHistory(id, status, "2026-10-20 10:00:00");
      const response = await request(appAs()).get(`/api/applications/${id}`);
      expect(response.status).toBe(200);
      expect(response.body.application.status).toBe(status);
      expect(response.body.history[0].status).toBe(status);
    },
  );
  it("returns one application and ordered status history", async () => {
    const id = insertApplication({ status: "Interview" });
    insertHistory(id, "Applied", "2026-10-20 10:00:00");
    insertHistory(id, "Under Review", "2026-10-21 10:00:00");
    insertHistory(id, "Interview", "2026-10-22 10:00:00");

    const response = await request(appAs()).get(`/api/applications/${id}`);
    expect(response.status).toBe(200);
    expect(response.body.application).toMatchObject({
      id, user_id: seekerA, status: "Interview",
    });
    expect(response.body.history.map((entry) => entry.status)).toEqual([
      "Applied", "Under Review", "Interview",
    ]);
  });

  it("returns 404 for another user's application", async () => {
    const id = insertApplication({ userId: seekerB });
    const response = await request(appAs()).get(`/api/applications/${id}`);
    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Application not found");
  });

  it("returns 404 for a missing application", async () => {
    const response = await request(appAs()).get("/api/applications/99999");
    expect(response.status).toBe(404);
  });

  it.each(["0", "-1", "abc", "1.5"])(
    "returns 400 for invalid application ID '%s'", async (id) => {
      const response = await request(appAs()).get(`/api/applications/${id}`);
      expect(response.status).toBe(400);
    },
  );

  it("requires authentication", async () => {
    const response = await request(appAs({ userId: null }))
      .get("/api/applications/1");
    expect(response.status).toBe(401);
  });
});

describe("PATCH /api/applications/:id/seeker-status", () => {
  it("updates the seeker's status without changing the recruiter status or history", async () => {
    const id = insertApplication({ status: "Under Review" });
    insertHistory(id, "Applied", "2026-10-20 10:00:00");
    insertHistory(id, "Under Review", "2026-10-21 10:00:00");

    const response = await request(appAs())
      .patch(`/api/applications/${id}/seeker-status`)
      .send({ status: "Interview" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      message: "Your status was updated",
      seeker_status: "Interview",
    });
    expect(db.prepare("SELECT status, seeker_status FROM applications WHERE id = ?").get(id))
      .toEqual({ status: "Under Review", seeker_status: "Interview" });
    expect(count("application_status_history")).toBe(2);
  });

  it.each(["Applied", "Under Review", "Interview", "Offered", "Rejected"])(
    "accepts seeker status '%s'",
    async (status) => {
      const id = insertApplication();
      const response = await request(appAs())
        .patch(`/api/applications/${id}/seeker-status`)
        .send({ status });
      expect(response.status).toBe(200);
      expect(response.body.seeker_status).toBe(status);
    },
  );

  it.each(["Opened", "interview", "", null])(
    "rejects invalid seeker status %j",
    async (status) => {
      const id = insertApplication({ status: "Applied" });
      const response = await request(appAs())
        .patch(`/api/applications/${id}/seeker-status`)
        .send({ status });
      expect(response.status).toBe(400);
      expect(db.prepare("SELECT seeker_status FROM applications WHERE id = ?").get(id))
        .toEqual({ seeker_status: "Applied" });
    },
  );

  it("returns 404 for another user's application and does not change it", async () => {
    const id = insertApplication({ userId: seekerB, status: "Offered" });
    const response = await request(appAs())
      .patch(`/api/applications/${id}/seeker-status`)
      .send({ status: "Rejected" });
    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Application not found");
    expect(db.prepare("SELECT status, seeker_status FROM applications WHERE id = ?").get(id))
      .toEqual({ status: "Offered", seeker_status: "Applied" });
  });

  it("returns 404 for a missing application", async () => {
    const response = await request(appAs())
      .patch("/api/applications/99999/seeker-status")
      .send({ status: "Interview" });
    expect(response.status).toBe(404);
  });

  it.each(["0", "-1", "abc", "1.5"])(
    "returns 400 for invalid application ID '%s'",
    async (id) => {
      const response = await request(appAs())
        .patch(`/api/applications/${id}/seeker-status`)
        .send({ status: "Interview" });
      expect(response.status).toBe(400);
    },
  );

  it("rejects recruiters with 403", async () => {
    const id = insertApplication();
    const response = await request(appAs({ role: "RECRUITER" }))
      .patch(`/api/applications/${id}/seeker-status`)
      .send({ status: "Rejected" });
    expect(response.status).toBe(403);
    expect(db.prepare("SELECT seeker_status FROM applications WHERE id = ?").get(id))
      .toEqual({ seeker_status: "Applied" });
  });

  it("requires authentication", async () => {
    const response = await request(appAs({ userId: null }))
      .patch("/api/applications/1/seeker-status")
      .send({ status: "Interview" });
    expect(response.status).toBe(401);
  });
});

describe("DELETE /api/jobs/:id/apply — withdraw an application", () => {
  it("deletes the user's application and status history", async () => {
    const id = insertApplication();
    insertHistory(id, "Applied", "2026-10-20 10:00:00");

    const response = await request(appAs()).delete("/api/jobs/1/apply");
    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Application withdrawn");
    expect(count("applications")).toBe(0);
    expect(count("application_status_history")).toBe(0);
  });

  it("returns 404 when the user has not applied to that job", async () => {
    const response = await request(appAs()).delete("/api/jobs/1/apply");
    expect(response.status).toBe(404);
  });

  it("cannot withdraw another user's application", async () => {
    insertApplication({ userId: seekerB });
    const response = await request(appAs()).delete("/api/jobs/1/apply");
    expect(response.status).toBe(404);
    expect(count("applications")).toBe(1);
  });

  it("rejects recruiters with 403", async () => {
    const response = await request(appAs({ role: "RECRUITER" }))
      .delete("/api/jobs/1/apply");
    expect(response.status).toBe(403);
  });

  it("requires authentication", async () => {
    const response = await request(appAs({ userId: null }))
      .delete("/api/jobs/1/apply");
    expect(response.status).toBe(401);
  });

  it("allows applying again after withdrawal", async () => {
    expect((await request(appAs()).post("/api/jobs/1/apply").send({})).status)
      .toBe(201);
    expect((await request(appAs()).delete("/api/jobs/1/apply")).status)
      .toBe(200);
    expect((await request(appAs()).post("/api/jobs/1/apply").send({})).status)
      .toBe(201);
    expect(count("applications")).toBe(1);
  });
});
