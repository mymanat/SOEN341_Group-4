// US-19 Task 6: testing and validation of AI job matching.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import express from "express";
import session from "express-session";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { setupDatabase } from "./helpers/testApp";

const require = createRequire(import.meta.url);

const db = require("../config/db");
const authRoutes = require("../routes/auth");
const jobMatchingRoutes = require("../routes/jobMatching");
const mammoth = require("mammoth");

const uploadsDirectory = path.join(__dirname, "..", "uploads", "resumes");
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const PASSWORD = "validation-password";
const URL = "/api/jobs/recommendations";

const createdFiles = [];
let recruiterId;
let userCount = 0;

const app = express();
app.use(express.json());
app.use(session({ secret: "test-only", resave: false, saveUninitialized: false }));
app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobMatchingRoutes);

beforeAll(() => {
  setupDatabase();
  recruiterId = db.prepare("SELECT id FROM users WHERE role = 'RECRUITER'").get().id;
});

beforeEach(() => {
  db.prepare("DELETE FROM applications").run();
  db.prepare("DELETE FROM resumes").run();
  db.prepare("DELETE FROM jobs").run();
  delete process.env.OPENAI_API_KEY;
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.OPENAI_API_KEY;
  while (createdFiles.length) {
    fs.rmSync(path.join(uploadsDirectory, createdFiles.pop()), { force: true });
  }
});

function addJob(title, requirements, { status = "OPEN", deadline = null, createdAt = "2026-10-01 09:00:00" } = {}) {
  return Number(db.prepare(`
    INSERT INTO jobs (recruiter_id, title, company, description, requirements, status, application_deadline, created_at)
    VALUES (?, ?, 'Test Company', 'Join our team.', ?, ?, ?, ?)
  `).run(recruiterId, title, requirements, status, deadline, createdAt).lastInsertRowid);
}

function addStandardJobs() {
  return {
    frontend: addJob("Role Frontend", "HTML, CSS, JavaScript, React."),
    data: addJob("Role Data", "SQL, Python, Tableau."),
    backend: addJob("Role Backend", "Node.js, Express, SQL."),
  };
}

// Register and log in through the real authentication routes.
async function signUp(profile) {
  userCount += 1;
  const email = `validation${userCount}@example.test`;
  const agent = request.agent(app);

  await agent.post("/api/auth/register").send({
    firstName: `First${userCount}`,
    lastName: `Last${userCount}`,
    userName: `validation_${userCount}`,
    email,
    password: PASSWORD,
    role: "JOB_SEEKER",
  }).expect(201);
  const login = await agent.post("/api/auth/login").send({ email, password: PASSWORD }).expect(200);

  if (profile) {
    await agent.put("/api/auth/profile").send({
      firstname: `First${userCount}`,
      lastname: `Last${userCount}`,
      location: "Montreal",
      bio: "",
      skills: "",
      experience: "",
      education: "",
      ...profile,
    }).expect(200);
  }

  return { agent, email, id: login.body.user.id };
}

// A minimal one-page PDF containing the given text.
function makePdf(text) {
  const stream = `BT /F1 12 Tf 72 720 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf);
}

function addResume(userId, content, mimeType = "application/pdf", { writeFile = true } = {}) {
  const storedFilename = `validation-${userId}-${Math.random().toString(36).slice(2)}`;
  if (writeFile) {
    fs.mkdirSync(uploadsDirectory, { recursive: true });
    fs.writeFileSync(path.join(uploadsDirectory, storedFilename), content);
    createdFiles.push(storedFilename);
  }
  db.prepare(`
    INSERT OR REPLACE INTO resumes (user_id, original_filename, stored_filename, mime_type, size_bytes)
    VALUES (?, 'resume', ?, ?, 100)
  `).run(userId, storedFilename, mimeType);
}

// Simplified view of the results: [title, score] in the order returned.
const ranking = (response) =>
  response.body.recommendations.map((item) => [item.title, item.matchScore]);

function mockAi(recommendations = []) {
  process.env.OPENAI_API_KEY = "test-api-key";
  return vi.spyOn(globalThis, "fetch").mockImplementation(async () => ({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: JSON.stringify({ recommendations }) } }],
    }),
  }));
}

const sentPrompt = (call) => JSON.parse(call[1].body).messages[1].content;

describe("6.1 different user profiles and resumes", () => {
  it.each([
    ["frontend", "HTML, CSS, JavaScript, React", [["Role Frontend", 100], ["Role Backend", 0], ["Role Data", 0]]],
    ["data", "SQL, Python, Tableau", [["Role Data", 100], ["Role Backend", 33], ["Role Frontend", 0]]],
    ["backend", "Node.js, Express, SQL", [["Role Backend", 100], ["Role Data", 33], ["Role Frontend", 0]]],
  ])("ranks jobs for a %s profile", async (_name, skills, expected) => {
    addStandardJobs();
    const { agent } = await signUp({ skills });

    const response = await agent.get(URL).expect(200);

    expect(ranking(response)).toEqual(expected);
  });

  it("reads skills from a real PDF resume", async () => {
    addStandardJobs();
    const { agent, id } = await signUp({});
    addResume(id, makePdf("Experienced with Python, SQL, Tableau dashboards."));

    const response = await agent.get(URL).expect(200);

    expect(ranking(response)[0]).toEqual(["Role Data", 100]);
  });

  it("reads skills from a DOCX resume", async () => {
    addStandardJobs();
    vi.spyOn(mammoth, "extractRawText").mockResolvedValue({
      value: "Built services with Node.js, Express and SQL.",
    });
    const { agent, id } = await signUp({});
    addResume(id, "docx", DOCX);

    const response = await agent.get(URL).expect(200);

    expect(ranking(response)[0]).toEqual(["Role Backend", 100]);
  });

  it("combines profile and resume skills", async () => {
    addStandardJobs();
    const { agent, id } = await signUp({ skills: "HTML, CSS" });
    addResume(id, makePdf("Projects using JavaScript and React."));

    const response = await agent.get(URL).expect(200);

    expect(ranking(response)[0]).toEqual(["Role Frontend", 100]);
  });

  it("updates the results when the resume is replaced", async () => {
    addStandardJobs();
    const { agent, id } = await signUp({});
    addResume(id, makePdf("HTML, CSS, JavaScript, React developer."));
    const before = await agent.get(URL).expect(200);

    addResume(id, makePdf("Python, SQL, Tableau analyst."));
    const after = await agent.get(URL).expect(200);

    expect(ranking(before)[0][0]).toBe("Role Frontend");
    expect(ranking(after)[0][0]).toBe("Role Data");
  });
});

describe("6.2 matching scores and ranking", () => {
  it("scores the share of detected job skills and sorts highest first", async () => {
    addJob("None", "Docker.");
    addJob("Third", "React, Docker, AWS.");
    addJob("All", "React, SQL.");
    addJob("ThreeQuarters", "React, SQL, Git, Docker.");
    addJob("TwoThirds", "React, SQL, AWS.");
    const { agent } = await signUp({ skills: "React, SQL, Git" });

    const response = await agent.get(URL).expect(200);

    expect(ranking(response)).toEqual([
      ["All", 100],
      ["ThreeQuarters", 75],
      ["TwoThirds", 67],
      ["Third", 33],
      ["None", 0],
    ]);
  });

  it("lists the newest job first when scores are equal", async () => {
    addJob("Older", "React.", { createdAt: "2026-10-01 09:00:00" });
    addJob("Newer", "React.", { createdAt: "2026-10-09 09:00:00" });
    const { agent } = await signUp({ skills: "React" });

    const response = await agent.get(URL).expect(200);

    expect(ranking(response)).toEqual([["Newer", 100], ["Older", 100]]);
  });

  it("ignores letter case and counts a repeated skill once", async () => {
    addJob("Repeat", "react REACT React, SQL.");
    const { agent } = await signUp({ skills: "ReAcT" });

    const response = await agent.get(URL).expect(200);

    expect(ranking(response)).toEqual([["Repeat", 50]]);
  });

  it("does not treat JavaScript as Java", async () => {
    addJob("Java role", "Java.");
    const { agent } = await signUp({ skills: "JavaScript" });

    const response = await agent.get(URL).expect(200);

    expect(ranking(response)).toEqual([["Java role", 0]]);
  });

  it("does not let the AI change scores or ranking", async () => {
    const jobs = addStandardJobs();
    mockAi([{ jobId: jobs.backend, explanation: "Best job.", matchScore: 100, matchingSkills: ["Docker"] }]);
    const { agent } = await signUp({ skills: "SQL, Python, Tableau" });

    const response = await agent.get(URL).expect(200);

    expect(ranking(response)).toEqual([["Role Data", 100], ["Role Backend", 33], ["Role Frontend", 0]]);
    expect(response.body.recommendations[1].matchingSkills).toEqual(["SQL"]);
  });

  // Known limitations of the keyword list. `it.fails` passes while the
  // limitation exists and starts failing once it is fixed.
  describe("known limitations", () => {
    it.fails("recognises common spellings such as NodeJS and REST API", async () => {
      addJob("Variants", "Node.js, REST APIs.");
      const { agent } = await signUp({ skills: "NodeJS, REST API" });

      const response = await agent.get(URL).expect(200);

      expect(ranking(response)).toEqual([["Variants", 100]]);
    });

    it.fails("ignores everyday words that look like skills", async () => {
      addJob("Wording", "We excel at service. Express your interest.");
      const { agent } = await signUp({ skills: "Excel, Express" });

      const response = await agent.get(URL).expect(200);

      expect(ranking(response)).toEqual([["Wording", 0]]);
    });

    it.fails("matches skills outside the fixed list, such as Figma", async () => {
      addJob("Designer", "Figma portfolio.");
      const { agent } = await signUp({ skills: "Figma" });

      const response = await agent.get(URL).expect(200);

      expect(ranking(response)).toEqual([["Designer", 100]]);
    });
  });
});

describe("6.3 incomplete profile or no resume", () => {
  it("handles a new account with an empty profile without calling the AI", async () => {
    addStandardJobs();
    const aiRequest = mockAi();
    const { agent } = await signUp();
    aiRequest.mockClear();

    const response = await agent.get(URL).expect(200);

    expect(response.body.recommendations.every((item) => item.matchScore === 0)).toBe(true);
    expect(aiRequest).not.toHaveBeenCalled();
  });

  it("works with a partly filled profile and no resume", async () => {
    addStandardJobs();
    const { agent } = await signUp({ education: "Studied Python at university." });

    const response = await agent.get(URL).expect(200);

    expect(ranking(response)[0]).toEqual(["Role Data", 33]);
  });

  it("asks for a profile when none exists", async () => {
    addStandardJobs();
    const { agent, id } = await signUp();
    db.prepare("DELETE FROM profiles WHERE user_id = ?").run(id);

    const response = await agent.get(URL).expect(404);

    expect(response.body.message).toBe("Complete your profile before requesting job recommendations");
  });

  it.each([
    ["a damaged PDF", "not really a pdf", "application/pdf", true],
    ["a PDF with almost no text", makePdf("Hi"), "application/pdf", true],
    ["a damaged DOCX", "not really a docx", DOCX, true],
    ["a resume file that is missing", "", "application/pdf", false],
  ])("returns a clear 422 for %s", async (_name, content, mimeType, writeFile) => {
    addStandardJobs();
    const { agent, id } = await signUp({ skills: "React" });
    addResume(id, content, mimeType, { writeFile });

    const response = await agent.get(URL);

    expect(response.status).toBe(422);
    expect(response.body.message).toBe("Could not extract enough readable text from your resume");
  });
});

describe("6.4 privacy between users", () => {
  async function twoUsers() {
    addStandardJobs();
    const alice = await signUp({ skills: "HTML, CSS, JavaScript, React", bio: "ALICE-PRIVATE-BIO" });
    const bob = await signUp({ skills: "SQL, Python, Tableau", bio: "BOB-PRIVATE-BIO" });
    addResume(alice.id, makePdf("ALICE-PRIVATE-RESUME React developer."));
    addResume(bob.id, makePdf("BOB-PRIVATE-RESUME Python analyst."));
    return { alice, bob };
  }

  it("rejects visitors who are not logged in", async () => {
    await request(app).get(URL).expect(401);
  });

  it("ignores attempts to request another user's recommendations", async () => {
    const { alice, bob } = await twoUsers();

    const response = await alice.agent
      .get(`${URL}?userId=${bob.id}&user_id=${bob.id}`)
      .set("X-User-Id", String(bob.id))
      .send({ userId: bob.id })
      .expect(200);

    expect(ranking(response)[0]).toEqual(["Role Frontend", 100]);
    await alice.agent.get(`${URL}/${bob.id}`).expect(404);
  });

  it("sends the AI only the signed-in user's data, without name or email", async () => {
    const { alice, bob } = await twoUsers();
    const aiRequest = mockAi();

    await alice.agent.get(URL).expect(200);

    const prompt = sentPrompt(aiRequest.mock.calls[0]);
    expect(prompt).toContain("ALICE-PRIVATE-BIO");
    expect(prompt).toContain("ALICE-PRIVATE-RESUME");
    expect(prompt).not.toContain("BOB-PRIVATE");
    expect(prompt).not.toContain(alice.email);
    expect(prompt).not.toContain(bob.email);
    expect(prompt).not.toMatch(/First\d|Last\d/);
  });

  it("never returns profile or resume text in the response", async () => {
    const { alice } = await twoUsers();

    const response = await alice.agent.get(URL).expect(200);

    expect(JSON.stringify(response.body)).not.toContain("PRIVATE");
  });

  it("keeps saved and simultaneous results separate for each user", async () => {
    const { alice, bob } = await twoUsers();
    const aiRequest = mockAi(
      db.prepare("SELECT id FROM jobs").all()
        .map(({ id }) => ({ jobId: id, explanation: "Good match." })),
    );

    const [first, second] = await Promise.all([alice.agent.get(URL), bob.agent.get(URL)]);
    const aliceAgain = await alice.agent.get(URL);

    expect(ranking(first)[0][0]).toBe("Role Frontend");
    expect(ranking(second)[0][0]).toBe("Role Data");
    expect(aliceAgain.body).toEqual(first.body);
    expect(aiRequest).toHaveBeenCalledTimes(2);
  });

  it("shows nothing from the previous user after logout and a new login", async () => {
    const { alice, bob } = await twoUsers();
    const browser = alice.agent;
    await browser.get(URL).expect(200);

    await browser.post("/api/auth/logout").expect(200);
    await browser.get(URL).expect(401);

    await browser.post("/api/auth/login").send({ email: bob.email, password: PASSWORD }).expect(200);
    const response = await browser.get(URL).expect(200);
    expect(ranking(response)[0][0]).toBe("Role Data");
  });

  it("does not reveal internal details when something goes wrong", async () => {
    const { alice } = await twoUsers();
    process.env.OPENAI_API_KEY = "test-api-key";
    const prepare = db.prepare.bind(db);
    vi.spyOn(db, "prepare").mockImplementation((sql) => {
      if (sql.includes("FROM jobs")) throw new Error("SQLITE_ERROR at /secret/path");
      return prepare(sql);
    });

    const response = await alice.agent.get(URL).expect(500);

    expect(response.body.message).toBe("Failed to generate job recommendations.");
  });
});

describe("6.5 no relevant recommendations", () => {
  async function expectNoJobs(agent) {
    const response = await agent.get(URL).expect(200);
    expect(response.body).toEqual({
      message: "No available jobs to recommend right now.",
      total: 0,
      recommendations: [],
    });
  }

  it("returns an empty list when there are no jobs", async () => {
    const aiRequest = mockAi();
    const { agent } = await signUp({ skills: "React" });

    await expectNoJobs(agent);
    expect(aiRequest).not.toHaveBeenCalled();
  });

  it("leaves out closed and expired jobs", async () => {
    addJob("Closed", "React.", { status: "CLOSED" });
    addJob("Expired", "React.", { deadline: "2020-01-01" });
    const { agent } = await signUp({ skills: "React" });

    await expectNoJobs(agent);
  });

  it("returns an empty list after applying to every job", async () => {
    const jobId = addJob("Applied already", "React.");
    const { agent, id } = await signUp({ skills: "React" });
    db.prepare("INSERT INTO applications (user_id, job_id) VALUES (?, ?)").run(id, jobId);

    await expectNoJobs(agent);
  });

  it("gives every job 0 and skips the AI when no skills overlap", async () => {
    addStandardJobs();
    const aiRequest = mockAi();
    const { agent } = await signUp({ skills: "Customer Service" });

    const response = await agent.get(URL).expect(200);

    expect(response.body.recommendations.map((item) => item.matchScore)).toEqual([0, 0, 0]);
    expect(aiRequest).not.toHaveBeenCalled();
  });
});
