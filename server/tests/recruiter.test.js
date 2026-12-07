import { beforeAll, beforeEach, describe, expect, it } from "vitest";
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
  app.use("/api/jobs", require("../routes/jobs"));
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

<<<<<<< HEAD
=======
  it.each(["CAD 22.50 / hour", "CAD 950 / week", "CAD 1,900 / 2 weeks", "CAD 5,000 / month", "CAD 85,000 / year"])(
    "publishes and displays the salary %s", async (salary) => {
      const app = createApp({ userId: 3, role: "RECRUITER" });
      const created = await request(app).post("/api/recruiter/jobs")
        .send({ title: "Designer", company: "Studio", description: "Design products", salary }).expect(201);
      const job = await request(app).get(`/api/jobs/${created.body.id}`).expect(200);
      expect(job.body.salary).toBe(salary);
    },
  );

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  it("rejects a posting without a title, company, or description", async () => {
    await request(createApp({ userId: 3, role: "RECRUITER" }))
      .post("/api/recruiter/jobs")
      .send({ title: "   ", company: "CareerConnect", description: "Details" })
      .expect(400);
  });
});

<<<<<<< HEAD
describe("Closing a job posting", () => {
=======
describe("Changing a job posting status", () => {
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  let jobId;

  beforeEach(() => {
    const result = db.prepare(`
      INSERT INTO jobs (recruiter_id, title, company, description)
      VALUES (3, 'Role to close', 'CareerConnect', 'Description')
    `).run();
    jobId = Number(result.lastInsertRowid);
  });

  it("closes an owned posting, hides it publicly, and preserves its applications", async () => {
    const seeker = db.prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
      .run("closing-seeker@test.com", "unused", "JOB_SEEKER");
    const application = db.prepare("INSERT INTO applications (user_id, job_id) VALUES (?, ?)")
      .run(seeker.lastInsertRowid, jobId);
    const app = createApp({ userId: 3, role: "RECRUITER" });
    await request(app).get(`/api/jobs/${jobId}`).expect(200);
    const response = await request(app).patch(`/api/recruiter/jobs/${jobId}/status`)
      .send({ status: "CLOSED" }).expect(200);
    expect(response.body).toMatchObject({ jobId, status: "CLOSED" });
    expect(db.prepare("SELECT status FROM jobs WHERE id = ?").get(jobId).status).toBe("CLOSED");
    expect(db.prepare("SELECT job_id, status FROM applications WHERE id = ?")
      .get(application.lastInsertRowid)).toEqual({ job_id: jobId, status: "Applied" });
    await request(app).get(`/api/jobs/${jobId}`).expect(404);
    const search = await request(app).get("/api/jobs?search=Role%20to%20close&limit=50").expect(200);
    expect(search.body.data.some((job) => job.id === jobId)).toBe(false);
    const postings = await request(app).get("/api/recruiter/jobs").expect(200);
    expect(postings.body).toContainEqual(expect.objectContaining({ id: jobId, status: "CLOSED" }));
  });

<<<<<<< HEAD
=======
  it("lets the owner reopen a closed posting and restores it to public search", async () => {
    const app = createApp({ userId: 3, role: "RECRUITER" });
    const url = `/api/recruiter/jobs/${jobId}/status`;
    await request(app).patch(url).send({ status: "CLOSED" }).expect(200);
    await request(createApp({ userId: 1, role: "RECRUITER" }))
      .patch(url).send({ status: "OPEN" }).expect(404);
    await request(app).get(`/api/jobs/${jobId}`).expect(404);

    const reopened = await request(app).patch(url).send({ status: "OPEN" }).expect(200);
    expect(reopened.body).toMatchObject({ jobId, status: "OPEN" });
    await request(app).get(`/api/jobs/${jobId}`).expect(200);
    const search = await request(app).get("/api/jobs?search=Role%20to%20close&limit=50").expect(200);
    expect(search.body.data.some((job) => job.id === jobId)).toBe(true);
  });

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  it("allows retrying a close request", async () => {
    const app = createApp({ userId: 3, role: "RECRUITER" });
    await request(app).patch(`/api/recruiter/jobs/${jobId}/status`)
      .send({ status: "CLOSED" }).expect(200);
    await request(app).patch(`/api/recruiter/jobs/${jobId}/status`)
      .send({ status: "CLOSED" }).expect(200);
  });

  it("rejects closing another recruiter's posting", async () => {
    await request(createApp({ userId: 1, role: "RECRUITER" }))
      .patch(`/api/recruiter/jobs/${jobId}/status`).send({ status: "CLOSED" }).expect(404);
    expect(db.prepare("SELECT status FROM jobs WHERE id = ?").get(jobId).status).toBe("OPEN");
  });

  it("returns 404 for a missing posting", async () => {
    await request(createApp({ userId: 3, role: "RECRUITER" }))
      .patch("/api/recruiter/jobs/999999/status").send({ status: "CLOSED" }).expect(404);
  });

  it("requires authentication and the recruiter role", async () => {
    await request(createApp()).patch(`/api/recruiter/jobs/${jobId}/status`)
      .send({ status: "CLOSED" }).expect(401);
    await request(createApp({ userId: 3, role: "JOB_SEEKER" }))
      .patch(`/api/recruiter/jobs/${jobId}/status`).send({ status: "CLOSED" }).expect(403);
    expect(db.prepare("SELECT status FROM jobs WHERE id = ?").get(jobId).status).toBe("OPEN");
  });

  it.each(["abc", "0", "-1", "1.5", "9007199254740992"])("rejects invalid job ID %s", async (id) => {
    await request(createApp({ userId: 3, role: "RECRUITER" }))
      .patch(`/api/recruiter/jobs/${id}/status`).send({ status: "CLOSED" }).expect(400);
  });

<<<<<<< HEAD
  it.each([{}, { status: "OPEN" }, { status: "closed" }, { status: null }, { status: ["CLOSED"] }])(
=======
  it.each([{}, { status: "ARCHIVED" }, { status: "closed" }, { status: null }, { status: ["CLOSED"] }])(
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    "rejects an invalid status body %j", async (body) => {
      await request(createApp({ userId: 3, role: "RECRUITER" }))
        .patch(`/api/recruiter/jobs/${jobId}/status`).send(body).expect(400);
      expect(db.prepare("SELECT status FROM jobs WHERE id = ?").get(jobId).status).toBe("OPEN");
    },
  );
});

describe("Editing job postings", () => {
  let jobId;
  const originalPosting = {
    title: "Original role", company: "Original company", location: "Montreal",
    employment_type: "Full-time", category: "Software Engineering", salary: "CAD 70000/year",
    description: "Original description", requirements: "Original requirements",
  };
  const editedPosting = {
    title: "Updated role", company: "Updated company", location: "Remote",
<<<<<<< HEAD
    employment_type: "Contract", category: "Design", salary: "CAD 80000/year",
=======
    employment_type: "Contract", category: "Design", salary: "CAD 80,000 / year",
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    description: "Updated description", requirements: "Updated requirements",
  };

  beforeEach(() => {
    const result = db.prepare(`
      INSERT INTO jobs (
        recruiter_id, title, company, location, employment_type, category,
        salary, description, requirements, application_deadline, created_at
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, '2030-01-01T12:00:00.000Z', '2026-10-01 09:00:00')
    `).run(
      originalPosting.title, originalPosting.company, originalPosting.location,
      originalPosting.employment_type, originalPosting.category, originalPosting.salary,
      originalPosting.description, originalPosting.requirements,
    );
    jobId = Number(result.lastInsertRowid);
  });

  it("loads an owned posting and publishes edited fields through the public endpoint", async () => {
    const app = createApp({ userId: 1, role: "RECRUITER" });
    const original = await request(app).get(`/api/recruiter/jobs/${jobId}`).expect(200);
    expect(original.body).toMatchObject({ id: jobId, ...originalPosting });
    const seeker = db.prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
      .run("edit-seeker@test.com", "unused", "JOB_SEEKER");
    const application = db.prepare("INSERT INTO applications (user_id, job_id) VALUES (?, ?)")
      .run(seeker.lastInsertRowid, jobId);
    db.prepare("INSERT INTO application_status_history (application_id, status) VALUES (?, 'Applied')")
      .run(application.lastInsertRowid);
    const payload = Object.fromEntries(Object.entries(editedPosting).map(([field, value]) => [field, `  ${value}  `]));

    await request(app).put(`/api/recruiter/jobs/${jobId}`).send(payload).expect(200);

    const saved = await request(app).get(`/api/recruiter/jobs/${jobId}`).expect(200);
    expect(saved.body).toEqual({ ...original.body, ...editedPosting });
    const publicJob = await request(app).get(`/api/jobs/${jobId}`).expect(200);
    expect(publicJob.body).toMatchObject(editedPosting);
    expect(db.prepare("SELECT job_id, status FROM applications WHERE id = ?")
      .get(application.lastInsertRowid)).toEqual({ job_id: jobId, status: "Applied" });
    expect(db.prepare("SELECT status FROM application_status_history WHERE application_id = ?")
      .all(application.lastInsertRowid)).toEqual([{ status: "Applied" }]);
  });

  it("edits a closed posting while protecting ownership, status, deadline and creation date", async () => {
    const app = createApp({ userId: 1, role: "RECRUITER" });
    await request(app).patch(`/api/recruiter/jobs/${jobId}/status`).send({ status: "CLOSED" }).expect(200);
    const original = db.prepare("SELECT * FROM jobs WHERE id = ?").get(jobId);
    await request(app).get(`/api/recruiter/jobs/${jobId}`).expect(200);
    await request(app).put(`/api/recruiter/jobs/${jobId}`).send({
      ...editedPosting, recruiter_id: 2, status: "OPEN", application_deadline: null, created_at: "2030-01-01",
    }).expect(200);
    expect(db.prepare("SELECT * FROM jobs WHERE id = ?").get(jobId))
      .toEqual({ ...original, ...editedPosting });
    await request(app).get(`/api/jobs/${jobId}`).expect(404);
  });

  it("prevents another recruiter from reading or changing the posting", async () => {
    const original = db.prepare("SELECT * FROM jobs WHERE id = ?").get(jobId);
    const app = createApp({ userId: 2, role: "RECRUITER" });
    await request(app).get(`/api/recruiter/jobs/${jobId}`).expect(404);
    await request(app).put(`/api/recruiter/jobs/${jobId}`).send(editedPosting).expect(404);
    expect(db.prepare("SELECT * FROM jobs WHERE id = ?").get(jobId)).toEqual(original);
  });

  it.each([
    [{}, 401],
    [{ userId: 1, role: "JOB_SEEKER" }, 403],
  ])("restricts reading and editing for session %j", async (session, status) => {
    const app = createApp(session);
    await request(app).get(`/api/recruiter/jobs/${jobId}`).expect(status);
    await request(app).put(`/api/recruiter/jobs/${jobId}`).send(editedPosting).expect(status);
    expect(db.prepare("SELECT title FROM jobs WHERE id = ?").get(jobId).title).toBe(originalPosting.title);
  });

  it("returns 404 when the posting does not exist", async () => {
    const app = createApp({ userId: 1, role: "RECRUITER" });
    await request(app).get("/api/recruiter/jobs/999999").expect(404);
    await request(app).put("/api/recruiter/jobs/999999").send(editedPosting).expect(404);
  });

  it.each(["abc", "0", "-1", "1.5", "9007199254740992"])("rejects invalid job ID %s", async (id) => {
    const app = createApp({ userId: 1, role: "RECRUITER" });
    await request(app).get(`/api/recruiter/jobs/${id}`).expect(400);
    await request(app).put(`/api/recruiter/jobs/${id}`).send(editedPosting).expect(400);
  });

  it.each([
    { title: "   " },
    { company: null },
    { description: "" },
    { location: 123 },
    { requirements: ["JavaScript"] },
    { title: "x".repeat(151) },
    { description: "x".repeat(6001) },
    { requirements: "x".repeat(3001) },
    { salary: "x".repeat(101) },
<<<<<<< HEAD
=======
    { salary: "USD 80,000 per annum" },
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  ])("rejects invalid fields without partially updating the posting (%#)", async (invalidFields) => {
    const original = db.prepare("SELECT * FROM jobs WHERE id = ?").get(jobId);
    await request(createApp({ userId: 1, role: "RECRUITER" }))
      .put(`/api/recruiter/jobs/${jobId}`).send({ ...editedPosting, ...invalidFields }).expect(400);
    expect(db.prepare("SELECT * FROM jobs WHERE id = ?").get(jobId)).toEqual(original);
  });

  it("clears optional fields and accepts a retry of the same update", async () => {
    const app = createApp({ userId: 1, role: "RECRUITER" });
    const payload = { ...editedPosting, location: "   ", employment_type: null, category: "", salary: "", requirements: "" };
    await request(app).put(`/api/recruiter/jobs/${jobId}`).send(payload).expect(200);
    await request(app).put(`/api/recruiter/jobs/${jobId}`).send(payload).expect(200);
    const saved = db.prepare("SELECT * FROM jobs WHERE id = ?").get(jobId);
    expect(saved).toMatchObject({
      title: editedPosting.title, description: editedPosting.description,
      location: null, employment_type: null, category: null, salary: null, requirements: null,
    });
  });
});
