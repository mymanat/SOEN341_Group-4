const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const db = require("../../config/db");
const jobsRoutes = require("../../routes/jobs");

// Job fixtures with fixed dates so sorting is predictable.
// Ids are assigned 1..9 in this order. Jobs 5 and 6 share a date to test the id tie-breaker.
const jobFixtures = [
  {
    title: "Junior Software Developer",
    company: "Maple Tech Solutions",
    location: "Montreal, QC",
    employment_type: "Full-time",
    category: "Software Engineering",
    description: "Build web applications with React and Node.js.",
    requirements: "JavaScript, Git, REST APIs.",
    salary: "$65,000",
    status: "OPEN",
    created_at: "2026-10-01 09:00:00"
  },
  {
    title: "Frontend Developer Intern",
    company: "Pixel Forge Studio",
    location: "Montreal, QC",
    employment_type: "Internship",
    category: "Software Engineering",
    description: "Create responsive user interfaces.",
    requirements: "HTML, CSS, JavaScript.",
    salary: "$24/hour",
    status: "OPEN",
    created_at: "2026-10-05 09:00:00"
  },
  {
    title: "Data Analyst",
    company: "Laurentian Insights",
    location: "Toronto, ON",
    employment_type: "Full-time",
    category: "Data Science",
    description: "Turn business data into dashboards.",
    requirements: "SQL and Python.",
    salary: "$70,000",
    status: "OPEN",
    created_at: "2026-10-03 09:00:00"
  },
  {
    title: "UX/UI Designer",
    company: "Pixel Forge Studio",
    location: "Vancouver, BC",
    employment_type: "Contract",
    category: "Design",
    description: "Redesign our mobile booking experience.",
    requirements: "Figma portfolio.",
    salary: "$50/hour",
    status: "OPEN",
    created_at: "2026-10-04 09:00:00"
  },
  {
    title: "Product Designer",
    company: "Maple Tech Solutions",
    location: "Montreal, QC",
    employment_type: "Full-time",
    category: "Design",
    description: "Own the design of new product features.",
    requirements: "Product design experience.",
    salary: null,
    status: "OPEN",
    created_at: "2026-10-02 09:00:00"
  },
  {
    title: "Machine Learning Engineer",
    company: "Aurora AI Labs",
    location: "Remote",
    employment_type: "Full-time",
    category: "Data Science",
    description: "Deploy machine learning models to production.",
    requirements: "Python and PyTorch.",
    salary: "$120,000",
    status: "OPEN",
    created_at: "2026-10-02 09:00:00"
  },
  {
    title: "IT Support Technician",
    company: "Concordia Systems Group",
    location: "Montreal, QC",
    employment_type: "Part-time",
    category: "IT Support",
    description: "Help employees solve hardware issues.",
    requirements: "Customer service mindset.",
    salary: "$22/hour",
    status: "OPEN",
    created_at: "2026-09-30 09:00:00"
  },
  // Closed postings: must never be returned
  {
    title: "Senior Blockchain Architect",
    company: "Closed Chain Inc",
    location: "Montreal, QC",
    employment_type: "Full-time",
    category: "Software Engineering",
    description: "This position has been filled.",
    requirements: "10+ years of experience.",
    salary: "$150,000",
    status: "CLOSED",
    created_at: "2026-10-10 09:00:00"
  },
  {
    title: "Retired Data Role",
    company: "Laurentian Insights",
    location: "Toronto, ON",
    employment_type: "Full-time",
    category: "Data Science",
    description: "No longer hiring.",
    requirements: "None.",
    salary: null,
    status: "CLOSED",
    created_at: "2026-10-09 09:00:00"
  }
];

const OPEN_JOB_COUNT = jobFixtures.filter((job) => job.status === "OPEN").length;

// Create the tables and insert the fixtures into the in-memory database
function setupDatabase() {
  const schema = fs.readFileSync(
    path.join(__dirname, "../../database/schema.sql"),
    "utf8"
  );
  db.exec(schema);

  const recruiter = db
    .prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
    .run("recruiter@test.com", "not-a-real-hash", "RECRUITER");

  const insertJob = db.prepare(`
    INSERT INTO jobs (
      recruiter_id, title, company, location, employment_type,
      description, requirements, salary, category, status, created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const job of jobFixtures) {
    insertJob.run(
      recruiter.lastInsertRowid,
      job.title,
      job.company,
      job.location,
      job.employment_type,
      job.description,
      job.requirements,
      job.salary,
      job.category,
      job.status,
      job.created_at
    );
  }
}

// Minimal app with only the jobs routes, so tests do not start a server
function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/jobs", jobsRoutes);
  return app;
}

module.exports = {
  db,
  jobFixtures,
  OPEN_JOB_COUNT,
  setupDatabase,
  createApp
};
