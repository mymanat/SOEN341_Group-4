import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
<<<<<<< HEAD
import { setupDatabase, createApp, OPEN_JOB_COUNT } from "./helpers/testApp";
=======
import { createRequire } from "node:module";
import { db, setupDatabase, createApp, OPEN_JOB_COUNT } from "./helpers/testApp";

const require = createRequire(import.meta.url);
const { annualSalary } = require("../controllers/jobsController");
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7

let app;

beforeAll(() => {
  setupDatabase();
  app = createApp();
});

const titles = (res) => res.body.data.map((job) => job.title);

// Task 4.1
describe("GET /api/jobs - keyword search", () => {
  it("returns jobs whose title matches the keyword", async () => {
    const res = await request(app).get("/api/jobs").query({ search: "designer" });

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["UX/UI Designer", "Product Designer"]);
    expect(res.body.pagination.total).toBe(2);
  });

  it("matches the company name", async () => {
    const res = await request(app).get("/api/jobs").query({ search: "Pixel Forge" });

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Frontend Developer Intern", "UX/UI Designer"]);
  });

  it("matches the job description", async () => {
    const res = await request(app).get("/api/jobs").query({ search: "dashboards" });

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Data Analyst"]);
  });

  it("is case-insensitive", async () => {
    const lower = await request(app).get("/api/jobs").query({ search: "data analyst" });
    const upper = await request(app).get("/api/jobs").query({ search: "DATA ANALYST" });

    expect(titles(lower)).toEqual(["Data Analyst"]);
    expect(titles(upper)).toEqual(["Data Analyst"]);
  });

  it("ignores leading and trailing spaces", async () => {
    const res = await request(app).get("/api/jobs").query({ search: "   intern   " });

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Frontend Developer Intern"]);
  });

  it("returns the fields needed to display a job card", async () => {
    const res = await request(app).get("/api/jobs").query({ search: "Data Analyst" });
    const job = res.body.data[0];

    expect(job).toMatchObject({
      title: "Data Analyst",
      company: "Laurentian Insights",
      location: "Toronto, ON",
      employment_type: "Full-time",
      category: "Data Science",
      salary: "$70,000"
    });
    expect(job).toHaveProperty("id");
    expect(job).toHaveProperty("description");
    expect(job).toHaveProperty("created_at");
  });
});

// Task 4.2
describe("GET /api/jobs - search with no matches", () => {
  it("returns an empty list instead of an error", async () => {
    const res = await request(app).get("/api/jobs").query({ search: "astronaut" });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination).toEqual({ page: 1, limit: 10, total: 0, totalPages: 0 });
  });

  it("returns an empty list when filters exclude every job", async () => {
    const res = await request(app)
      .get("/api/jobs")
      .query({ search: "designer", location: "Toronto" });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });
});

// Task 4.3
describe("GET /api/jobs - empty and invalid input", () => {
  it("returns all open jobs when no search is given", async () => {
    const res = await request(app).get("/api/jobs");

    expect(res.status).toBe(200);
    expect(res.body.pagination.total).toBe(OPEN_JOB_COUNT);
  });

  it("treats an empty or whitespace-only search as no search", async () => {
    const empty = await request(app).get("/api/jobs?search=");
    const spaces = await request(app).get("/api/jobs").query({ search: "    " });

    expect(empty.status).toBe(200);
    expect(empty.body.pagination.total).toBe(OPEN_JOB_COUNT);
    expect(spaces.status).toBe(200);
    expect(spaces.body.pagination.total).toBe(OPEN_JOB_COUNT);
  });

  it("rejects a search longer than 100 characters", async () => {
    const res = await request(app).get("/api/jobs").query({ search: "a".repeat(101) });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("search must not exceed 100 characters.");
  });

  it("accepts a search of exactly 100 characters", async () => {
    const res = await request(app).get("/api/jobs").query({ search: "a".repeat(100) });

    expect(res.status).toBe(200);
  });

  it("rejects the same parameter given more than once", async () => {
    const res = await request(app).get("/api/jobs?search=data&search=design");

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("search must be a single text value.");
  });

  it("rejects unsupported query parameters", async () => {
    const res = await request(app).get("/api/jobs").query({ salary: "100000" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Unsupported query parameter: salary");
  });

  it("treats SQL characters as plain text", async () => {
    const res = await request(app).get("/api/jobs").query({ search: "' OR 1=1 --" });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it.each(["0", "-1", "abc", "1.5"])("rejects page=%s", async (page) => {
    const res = await request(app).get("/api/jobs").query({ page });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Page must be a positive integer.");
  });

  it.each(["0", "51", "abc"])("rejects limit=%s", async (limit) => {
    const res = await request(app).get("/api/jobs").query({ limit });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Limit must be an integer between 1 and 50.");
  });
});

// Task 4.4
describe("GET /api/jobs - closed jobs are excluded", () => {
  it("does not count closed jobs in the total", async () => {
    const res = await request(app).get("/api/jobs").query({ limit: "50" });

    expect(res.body.pagination.total).toBe(OPEN_JOB_COUNT);
    expect(titles(res)).not.toContain("Senior Blockchain Architect");
    expect(titles(res)).not.toContain("Retired Data Role");
  });

  it("does not return a closed job even when the keyword matches it exactly", async () => {
    const res = await request(app)
      .get("/api/jobs")
      .query({ search: "Senior Blockchain Architect" });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it("does not return closed jobs when filtering", async () => {
    const res = await request(app)
      .get("/api/jobs")
      .query({ location: "Toronto", category: "Data Science" });

    expect(titles(res)).toEqual(["Data Analyst"]);
  });

  it("does not expose the job status field in results", async () => {
    const res = await request(app).get("/api/jobs");

    for (const job of res.body.data) {
      expect(job).not.toHaveProperty("status");
    }
  });
});

// Task 4.5
describe("GET /api/jobs - sorting and pagination", () => {
  it("sorts by newest first, using the id to break ties", async () => {
    const res = await request(app).get("/api/jobs");

    expect(titles(res)).toEqual([
      "Frontend Developer Intern", // 2026-10-05
      "UX/UI Designer", // 2026-10-04
      "Data Analyst", // 2026-10-03
      "Machine Learning Engineer", // 2026-10-02, id 6
      "Product Designer", // 2026-10-02, id 5
      "Junior Software Developer", // 2026-10-01
      "IT Support Technician" // 2026-09-30
    ]);
  });

<<<<<<< HEAD
=======
  it("sorts oldest first before paginating", async () => {
    const result = await request(app).get("/api/jobs").query({ sort: "oldest", limit: 2, page: 2 }).expect(200);
    expect(titles(result)).toEqual(["Product Designer", "Machine Learning Engineer"]);
  });

  it("compares pay periods and ranges on the same scale and places missing salaries last", async () => {
    const salaries = [
      "CAD 60 / hour", "$65,000 - $75,000", "CAD 1,000 / week", "CAD 3,000 / 2 weeks",
      "CAD 7,000 / month", "CAD 85,000 / year", null,
    ];
    const recruiter = db.prepare("SELECT id FROM users WHERE role = 'RECRUITER' LIMIT 1").get();
    const insert = db.prepare("INSERT INTO jobs (recruiter_id, title, company, description, salary) VALUES (?, ?, ?, ?, ?)");
    try {
      salaries.forEach((salary, index) => insert.run(recruiter.id, String(index), "Sort fixture", "Test", salary));
      const sorted = (sort, page = 1, limit = 10) => request(app).get("/api/jobs")
        .query({ search: "Sort fixture", sort, page, limit }).expect(200);
      expect(titles(await sorted("salary_desc"))).toEqual(["0", "5", "4", "3", "1", "2", "6"]);
      expect(titles(await sorted("salary_asc"))).toEqual(["2", "1", "3", "4", "5", "0", "6"]);
      expect(titles(await sorted("salary_desc", 2, 2))).toEqual(["4", "3"]);
      const filtered = await request(app).get("/api/jobs")
        .query({ search: "Sort fixture", min_salary: 70000, sort: "salary_asc" }).expect(200);
      expect(titles(filtered)).toEqual(["3", "4", "5", "0"]);
    } finally {
      db.prepare("DELETE FROM jobs WHERE company = ?").run("Sort fixture");
    }
  });

  it("rejects unsupported sort orders", async () => {
    await request(app).get("/api/jobs").query({ sort: "alphabetical" }).expect(400);
  });

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  it("uses page 1 and a limit of 10 by default", async () => {
    const res = await request(app).get("/api/jobs");

    expect(res.body.pagination).toEqual({
      page: 1,
      limit: 10,
      total: OPEN_JOB_COUNT,
      totalPages: 1
    });
  });

  it("splits results into pages using the limit", async () => {
    const page1 = await request(app).get("/api/jobs").query({ limit: "3", page: "1" });
    const page2 = await request(app).get("/api/jobs").query({ limit: "3", page: "2" });
    const page3 = await request(app).get("/api/jobs").query({ limit: "3", page: "3" });

    expect(titles(page1)).toEqual(["Frontend Developer Intern", "UX/UI Designer", "Data Analyst"]);
    expect(titles(page2)).toEqual(["Machine Learning Engineer", "Product Designer", "Junior Software Developer"]);
    expect(titles(page3)).toEqual(["IT Support Technician"]);
    expect(page2.body.pagination).toEqual({ page: 2, limit: 3, total: 7, totalPages: 3 });
  });

  it("never repeats a job across pages", async () => {
    const ids = [];
    for (const page of ["1", "2", "3"]) {
      const res = await request(app).get("/api/jobs").query({ limit: "3", page });
      ids.push(...res.body.data.map((job) => job.id));
    }

    expect(new Set(ids).size).toBe(OPEN_JOB_COUNT);
  });

  it("returns an empty page past the last page", async () => {
    const res = await request(app).get("/api/jobs").query({ limit: "3", page: "4" });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination.totalPages).toBe(3);
  });

  it("paginates filtered results", async () => {
    const res = await request(app)
      .get("/api/jobs")
      .query({ location: "Montreal", limit: "2", page: "2" });

    expect(titles(res)).toEqual(["Junior Software Developer", "IT Support Technician"]);
    expect(res.body.pagination).toEqual({ page: 2, limit: 2, total: 4, totalPages: 2 });
  });
});

// Task 4.7
describe("GET /api/jobs - filtering by location and category", () => {
  it("filters by location", async () => {
    const res = await request(app).get("/api/jobs").query({ location: "Toronto, ON" });

    expect(titles(res)).toEqual(["Data Analyst"]);
  });

  it("matches part of the location, ignoring case", async () => {
    const res = await request(app).get("/api/jobs").query({ location: "montreal" });

    expect(res.body.pagination.total).toBe(4);
    for (const job of res.body.data) {
      expect(job.location).toBe("Montreal, QC");
    }
  });

  it("filters by category", async () => {
    const res = await request(app).get("/api/jobs").query({ category: "Data Science" });

    expect(titles(res)).toEqual(["Data Analyst", "Machine Learning Engineer"]);
  });

  it("requires the exact category name", async () => {
    const res = await request(app).get("/api/jobs").query({ category: "Data" });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it("filters by employment type", async () => {
    const res = await request(app).get("/api/jobs").query({ employment_type: "Internship" });

    expect(titles(res)).toEqual(["Frontend Developer Intern"]);
  });

  it("combines location and category", async () => {
    const res = await request(app)
      .get("/api/jobs")
      .query({ location: "Montreal", category: "Design" });

    expect(titles(res)).toEqual(["Product Designer"]);
  });

  it("combines a keyword with every filter", async () => {
    const res = await request(app).get("/api/jobs").query({
      search: "React",
      location: "Montreal",
      category: "Software Engineering",
      employment_type: "Full-time"
    });

    expect(titles(res)).toEqual(["Junior Software Developer"]);
  });

  it("rejects a filter longer than 100 characters", async () => {
    const res = await request(app).get("/api/jobs").query({ location: "x".repeat(101) });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("location must not exceed 100 characters.");
  });
});
<<<<<<< HEAD
=======

// US-05: minimum salary filter
describe("GET /api/jobs - filtering by minimum salary", () => {
  it("converts salary text to yearly pay", () => {
    expect(annualSalary("$65,000")).toBe(65000);
    expect(annualSalary("$70,000 - $82,000")).toBe(70000);
    expect(annualSalary("$80k")).toBe(80000);
    expect(annualSalary("$24/hour")).toBe(24 * 2080);
    expect(annualSalary("$45 - $55/hour")).toBe(45 * 2080);
    expect(annualSalary("Competitive")).toBeNull();
    expect(annualSalary(null)).toBeNull();
  });

  it("returns only open jobs paying at least the minimum, including hourly jobs", async () => {
    // $50/hour is $104,000 a year; jobs with no salary and closed jobs are excluded
    const res = await request(app).get("/api/jobs").query({ min_salary: "100000" });

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["UX/UI Designer", "Machine Learning Engineer"]);
    expect(res.body.pagination.total).toBe(2);
  });

  it("rejects a minimum salary that is not a positive whole number", async () => {
    for (const value of ["abc", "0", "-5", "1.5", "10000001"]) {
      const res = await request(app).get("/api/jobs").query({ min_salary: value });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe("min_salary must be a whole number between 1 and 10000000.");
    }
  });
});
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
