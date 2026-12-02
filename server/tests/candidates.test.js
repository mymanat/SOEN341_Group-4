import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import express from "express";
import request from "supertest";

const require = createRequire(import.meta.url);
const db = require("../config/db");
const recruiterRoutes = require("../routes/recruiter");
const authRoutes = require("../routes/auth");

function appFor(userId, role) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => { req.session = { userId, role }; next(); });
  app.use("/api/recruiter", recruiterRoutes);
  app.use("/api/auth", authRoutes);
  return app;
}

const directory = "/api/recruiter/candidates";
const recruiter = appFor(1, "RECRUITER");
const seeker = appFor(2, "JOB_SEEKER");
const profile = {
  firstname: "Ada", lastname: "King", location: "Montreal", bio: "Seeking engineering roles",
  skills: "C++, SQL", education: "BEng", experience: "3 years",
};

beforeAll(() => {
  db.exec(readFileSync(new URL("../database/schema.sql", import.meta.url), "utf8"));
  for (const [id, role, name] of [[1, "RECRUITER", "staff"], [2, "JOB_SEEKER", "ada"], [3, "JOB_SEEKER", "private"]]) {
    db.prepare("INSERT INTO users (id, email, role, password) VALUES (?, ?, ?, 'unused')")
      .run(id, name + "@example.com", role);
    db.prepare("INSERT INTO profiles (user_id, username) VALUES (?, ?)").run(id, name);
  }
});

describe("Recruiter candidate discovery", () => {
  it("requires a recruiter and rejects invalid filters", async () => {
    await request(appFor()).get(directory).expect(401);
    await request(seeker).get(directory).expect(403);
    await request(recruiter).get(directory).query({ page: "-1" }).expect(400);
    await request(recruiter).get(directory).query({ skill: ["sql", "js"] }).expect(400);
    await request(recruiter).put("/api/auth/profile").send({ ...profile, candidate_board_visible: true }).expect(400);
  });

  it("finds an opted-in non-applicant, combines literal filters, and honors withdrawal", async () => {
    const search = async (params = {}) => (await request(recruiter).get(directory).query(params).expect(200)).body.candidates;
    expect(await search()).toEqual([]);
    const update = (body) => request(seeker).put("/api/auth/profile").send(body);
    await update({ ...profile, candidate_board_visible: "false" }).expect(400);
    await update({ ...profile, candidate_board_visible: true }).expect(200);
    await update(profile).expect(200); // Older clients omit the visibility setting.
    const found = await search({ search: "ada king", skill: "c++", qualification: "beng", experience: "3 years", location: "Montreal" });
    expect(found).toEqual([{
      username: "ada", first_name: "Ada", last_name: "King", skills: "C++, SQL",
      education: "BEng", experience: "3 years", location: "montreal", bio: profile.bio,
    }]);
    for (const key of ["skill", "qualification", "experience", "location", "search"]) {
      expect(await search({ [key]: "%" })).toEqual([]);
    }
    expect(await search({ skill: "sql", location: "Toronto" })).toEqual([]);
    await update({ ...profile, candidate_board_visible: false }).expect(200);
    expect(await search({ search: "ada" })).toEqual([]);
  });

  it("publishes and withdraws the signed-in seeker's listing independently of profile edits", async () => {
    const path = "/api/auth/profile/board-visibility";
    const body = { user_id: 2, candidate_board_visible: true };
    await request(appFor()).patch(path).send(body).expect(401);
    await request(recruiter).patch(path).send(body).expect(403);
    await request(seeker).patch(path).send({ ...body, user_id: 3 }).expect(403);
    await request(seeker).patch(path).send({ ...body, candidate_board_visible: "true" }).expect(400);
    await request(seeker).patch(path).send(body).expect(200, { candidate_board_visible: true });
    const listing = await request(recruiter).get(directory).query({ search: "ada" }).expect(200);
    expect(listing.body.candidates.map(p => p.username)).toEqual(["ada"]);
    await request(seeker).patch(path).send({ ...body, candidate_board_visible: false }).expect(200);
    const withdrawn = await request(recruiter).get(directory).query({ search: "ada" }).expect(200);
    expect(withdrawn.body.candidates).toEqual([]);
  });

  it("pages through listed seekers without including recruiter profiles", async () => {
    db.prepare("UPDATE profiles SET candidate_board_visible = 1 WHERE user_id = 1").run();
    for (let id = 10; id < 35; id++) {
      db.prepare("INSERT INTO users (id, email, password, role) VALUES (?, ?, 'unused', 'JOB_SEEKER')").run(id, id + "@example.com");
      db.prepare("INSERT INTO profiles (user_id, username, candidate_board_visible) VALUES (?, ?, 1)").run(id, "person" + id);
    }
    const first = await request(recruiter).get(directory).expect(200);
    const last = await request(recruiter).get(directory).query({ page: 2 }).expect(200);
    expect(first.body.hasMore).toBe(true);
    expect(first.body.candidates).toHaveLength(24);
    expect(last.body.hasMore).toBe(false);
    expect(last.body.candidates.map(p => p.username)).toEqual(["person34"]);
    expect(first.body.candidates.map(p => p.username)).not.toContain("staff");
  });
});
