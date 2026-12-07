import { beforeAll, beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import express from "express";
import { createRequire } from "node:module";
import { setupDatabase } from "./helpers/testApp";

const require = createRequire(import.meta.url);
const db = require("../config/db");
const notificationRoutes = require("../routes/notifications");
const applicationRoutes = require("../routes/applications");
const recruiterRoutes = require("../routes/recruiter");
const { generateDeadlineReminders } = require("../services/reminderService");
<<<<<<< HEAD
=======
const { formatDateTime } = require("../services/dateFormat");
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7

let recruiterId;
let seekerId;
let otherSeekerId;

beforeAll(() => {
  setupDatabase();
  recruiterId = db.prepare("SELECT recruiter_id FROM jobs WHERE id = 1").get().recruiter_id;
  seekerId = Number(db.prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
    .run("notice-seeker@example.test", "hash", "JOB_SEEKER").lastInsertRowid);
  otherSeekerId = Number(db.prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
    .run("notice-other@example.test", "hash", "JOB_SEEKER").lastInsertRowid);
});

beforeEach(() => {
  db.prepare("DELETE FROM notifications").run();
  db.prepare("DELETE FROM saved_jobs").run();
  db.prepare("DELETE FROM application_status_history").run();
  db.prepare("DELETE FROM applications").run();
  db.prepare("UPDATE jobs SET application_deadline = NULL").run();
});

afterEach(() => vi.restoreAllMocks());

function appAs(userId = seekerId, role = "JOB_SEEKER") {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => { req.session = { userId, role }; next(); });
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/recruiter", recruiterRoutes);
  app.use("/api", applicationRoutes);
  return app;
}

function createApplication() {
  return Number(db.prepare(`
    INSERT INTO applications (user_id, job_id, status) VALUES (?, 1, 'Applied')
  `).run(seekerId).lastInsertRowid);
}

function createNotice(userId = seekerId, eventKey = null) {
  return Number(db.prepare(`
    INSERT INTO notifications (user_id, type, title, message, event_key)
    VALUES (?, 'APPLICATION_UPDATE', 'Status changed', 'Under Review', ?)
  `).run(userId, eventKey).lastInsertRowid);
}

const count = (table) => db.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get().total;

describe("Notification API: authentication, ownership and read state", () => {
  it("requires a signed-in user", async () => {
    expect((await request(appAs(null)).get("/api/notifications")).status).toBe(401);
    expect((await request(appAs(null)).get("/api/notifications/unread-count")).status).toBe(401);
  });

  it("lists only the owner's notifications and returns an unread count", async () => {
    createNotice(seekerId);
    createNotice(otherSeekerId);
    const res = await request(appAs()).get("/api/notifications");
    expect(res.status).toBe(200);
    expect(res.body.notifications).toHaveLength(1);
    expect(res.body.unreadCount).toBe(1);
    expect(res.body.hasMore).toBe(false);
  });

  it("paginates and rejects bad limits", async () => {
    createNotice(seekerId); createNotice(seekerId);
    const good = await request(appAs()).get("/api/notifications?page=1&limit=1");
    expect(good.status).toBe(200);
    expect(good.body.notifications).toHaveLength(1);
    expect(good.body.hasMore).toBe(true);
    expect((await request(appAs()).get("/api/notifications?limit=100")).status).toBe(400);
  });

  it("marks only the owner's notification as read", async () => {
    const own = createNotice(seekerId);
    const foreign = createNotice(otherSeekerId);
    expect((await request(appAs()).patch(`/api/notifications/${foreign}/read`)).status).toBe(404);
    expect((await request(appAs()).patch(`/api/notifications/${own}/read`)).status).toBe(200);
    const result = await request(appAs()).get("/api/notifications/unread-count");
    expect(result.body.unreadCount).toBe(0);
  });

  it("marks all of one user's notifications as read", async () => {
    createNotice(seekerId); createNotice(seekerId); createNotice(otherSeekerId);
    const response = await request(appAs()).patch("/api/notifications/read-all");
    expect(response.status).toBe(200);
    expect(response.body.updatedCount).toBe(2);
    expect(db.prepare("SELECT is_read FROM notifications WHERE user_id = ?").get(otherSeekerId).is_read).toBe(0);
  });
});

describe("Recruiter notifications on new applications", () => {
  it("notifies the posting's recruiter after a successful application", async () => {
    const response = await request(appAs()).post("/api/jobs/1/apply").send({});
    expect(response.status).toBe(201);
    const note = db.prepare("SELECT * FROM notifications WHERE user_id = ?").get(recruiterId);
    expect(note.type).toBe("NEW_APPLICATION");
    expect(note.event_key).toBe(`new-application:${response.body.applicationId}`);
    expect(note.message).toContain("Junior Software Developer");
  });

  it("creates no extra notification for a duplicate application", async () => {
    expect((await request(appAs()).post("/api/jobs/1/apply").send({})).status).toBe(201);
    expect((await request(appAs()).post("/api/jobs/1/apply").send({})).status).toBe(409);
    expect(count("notifications")).toBe(1);
  });

  it("rolls back the application if creating its notification fails", async () => {
    db.exec(`CREATE TRIGGER notification_error BEFORE INSERT ON notifications
      BEGIN SELECT RAISE(ABORT, 'test failure'); END;`);
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect((await request(appAs()).post("/api/jobs/1/apply").send({})).status).toBe(500);
      expect(count("applications")).toBe(0);
      expect(count("application_status_history")).toBe(0);
    } finally {
      db.exec("DROP TRIGGER notification_error");
      spy.mockRestore();
    }
  });
});

describe("Recruiter status updates and interview invitations", () => {
  it("notifies job seekers when recruiter changes status", async () => {
    const id = createApplication();
    const response = await request(appAs(recruiterId, "RECRUITER"))
      .patch(`/api/recruiter/applications/${id}/status`).send({ status: "Under Review" });
    expect(response.status).toBe(200);
    const note = db.prepare("SELECT * FROM notifications WHERE user_id = ?").get(seekerId);
    expect(note.type).toBe("APPLICATION_UPDATE");
    expect(note.message).toContain("Under Review");
    expect(db.prepare("SELECT status FROM applications WHERE id = ?").get(id).status).toBe("Under Review");
  });

  it("sends interview invitation with a scheduled time", async () => {
    const id = createApplication();
    const interviewAt = new Date(Date.now() + 3 * 86400000).toISOString();
    const response = await request(appAs(recruiterId, "RECRUITER"))
      .patch(`/api/recruiter/applications/${id}/status`).send({ status: "Interview", interviewAt });
    expect(response.status).toBe(200);
    const note = db.prepare("SELECT * FROM notifications WHERE user_id = ?").get(seekerId);
    expect(note.type).toBe("INTERVIEW_INVITATION");
<<<<<<< HEAD
    expect(note.message).toContain(interviewAt);
=======
    expect(note.message).toContain(formatDateTime(interviewAt));
    expect(note.message).not.toContain(interviewAt);
  });

  it("formats interview times as readable text", () => {
    expect(formatDateTime("2026-12-02T17:09:00.000Z"))
      .toBe("Wednesday, December 2, 2026 at 12:09 PM EST");
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  });

  it("rejects a past interview time without changing the application", async () => {
    const id = createApplication();
    const pastInterviewAt = new Date(Date.now() - 60_000).toISOString();
    const response = await request(appAs(recruiterId, "RECRUITER"))
      .patch(`/api/recruiter/applications/${id}/status`)
      .send({ status: "Interview", interviewAt: pastInterviewAt });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Interview time must be in the future");
    expect(db.prepare("SELECT status, interview_at FROM applications WHERE id = ?").get(id))
      .toEqual({ status: "Applied", interview_at: null });
    expect(count("notifications")).toBe(0);
  });

  it("does not create duplicates for an unchanged status", async () => {
    const id = createApplication();
    const recruiter = appAs(recruiterId, "RECRUITER");
    expect((await request(recruiter).patch(`/api/recruiter/applications/${id}/status`).send({ status: "Applied" })).status).toBe(200);
    expect(count("notifications")).toBe(0);
    expect(count("application_status_history")).toBe(0);
  });

  it("rejects non-recruiters and invalid statuses", async () => {
    const id = createApplication();
    expect((await request(appAs()).patch(`/api/recruiter/applications/${id}/status`).send({ status: "Interview" })).status).toBe(403);
    expect((await request(appAs(recruiterId, "RECRUITER")).patch(`/api/recruiter/applications/${id}/status`).send({ status: "Hired" })).status).toBe(400);
  });

  it("prevents other recruiters from changing an application", async () => {
    const id = createApplication();
    const anotherRecruiter = Number(db.prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
      .run(`recruiter-${Date.now()}@test.local`, "hash", "RECRUITER").lastInsertRowid);
    expect((await request(appAs(anotherRecruiter, "RECRUITER"))
      .patch(`/api/recruiter/applications/${id}/status`).send({ status: "Interview" })).status).toBe(404);
  });
});

describe("Saved jobs and deadline reminders", () => {
  it("only job seekers can watch open jobs", async () => {
    expect((await request(appAs(recruiterId, "RECRUITER")).post("/api/notifications/saved-jobs/1")).status).toBe(403);
    expect((await request(appAs()).post("/api/notifications/saved-jobs/8")).status).toBe(400);
    expect((await request(appAs()).post("/api/notifications/saved-jobs/1")).status).toBe(201);
    expect((await request(appAs()).post("/api/notifications/saved-jobs/1")).status).toBe(200);
    expect(count("saved_jobs")).toBe(1);
  });

  it("lets seekers favorite saved jobs and lists favorites first", async () => {
    const client = appAs();
    await request(client).post("/api/notifications/saved-jobs/1").expect(201);
    await request(client).post("/api/notifications/saved-jobs/2").expect(201);

    await request(client).patch("/api/notifications/saved-jobs/2/favorite")
      .send({ isFavorite: true }).expect(200, { jobId: 2, isFavorite: true });
    const favoritesFirst = await request(client).get("/api/notifications/saved-jobs").expect(200);
    expect(favoritesFirst.body.map((job) => job.id)).toEqual([2, 1]);
    expect(favoritesFirst.body[0].is_favorite).toBe(1);

    await request(client).patch("/api/notifications/saved-jobs/2/favorite")
      .send({ isFavorite: false }).expect(200);
    await request(client).patch("/api/notifications/saved-jobs/1/favorite")
      .send({ isFavorite: true }).expect(200);
    const updated = await request(client).get("/api/notifications/saved-jobs").expect(200);
    expect(updated.body.map((job) => job.id)).toEqual([1, 2]);
  });

  it("validates favorite updates and limits them to job seekers", async () => {
    const client = appAs();
    await request(client).post("/api/notifications/saved-jobs/1");
    await request(client).patch("/api/notifications/saved-jobs/1/favorite")
      .send({ isFavorite: "yes" }).expect(400);
    await request(client).patch("/api/notifications/saved-jobs/2/favorite")
      .send({ isFavorite: true }).expect(404);
    await request(appAs(recruiterId, "RECRUITER"))
      .patch("/api/notifications/saved-jobs/1/favorite").send({ isFavorite: true }).expect(403);
  });

  it("creates one reminder in the 48-hour window, never duplicates", () => {
    db.prepare("INSERT INTO saved_jobs (user_id, job_id) VALUES (?, 1)").run(seekerId);
    db.prepare("UPDATE jobs SET application_deadline = ? WHERE id = 1")
      .run("2026-11-16T06:00:00.000Z");
    const now = new Date("2026-11-14T12:00:00.000Z");
    expect(generateDeadlineReminders({ now })).toBe(1);
    expect(generateDeadlineReminders({ now })).toBe(0);
    expect(count("notifications")).toBe(1);
    expect(db.prepare("SELECT type FROM notifications").get().type).toBe("DEADLINE_REMINDER");
  });

  it("never creates reminders for expired deadlines", () => {
    db.prepare("INSERT INTO saved_jobs (user_id, job_id) VALUES (?, 1)").run(seekerId);
    db.prepare("UPDATE jobs SET application_deadline = ? WHERE id = 1")
      .run("2026-11-13T06:00:00.000Z");
    expect(generateDeadlineReminders({ now: new Date("2026-11-14T12:00:00.000Z") })).toBe(0);
  });

  it("does not remind the user after they unwatch a job", async () => {
    db.prepare("UPDATE jobs SET application_deadline = ? WHERE id = 1")
      .run("2026-11-16T06:00:00.000Z");
    await request(appAs()).post("/api/notifications/saved-jobs/1");
    expect((await request(appAs()).delete("/api/notifications/saved-jobs/1")).status).toBe(204);
    expect(generateDeadlineReminders({ now: new Date("2026-11-14T12:00:00.000Z") })).toBe(0);
  });
});
