const db = require("../config/db");

const FIELD_LIMITS = {
  title: 150,
  company: 150,
  location: 100,
  employment_type: 50,
  category: 50,
  salary: 100,
  description: 6000,
  requirements: 3000,
};

<<<<<<< HEAD
=======
const CAD_SALARY = /^CAD (?:0|[1-9]\d{0,2}(?:,\d{3})*)(?:\.\d{2})? \/ (?:hour|week|2 weeks|month|year)$/;
const SALARY_ERROR = "Enter a CAD amount and select a supported pay frequency.";

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
function readPostingField(body, field, required) {
  const value = body?.[field];
  if (value == null || value === "") {
    return required ? { error: "Job title, company, and description are required" } : { value: null };
  }
  if (typeof value !== "string") {
    return { error: "Invalid posting" };
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return required ? { error: "Job title, company, and description are required" } : { value: null };
  }
  if (trimmed.length > FIELD_LIMITS[field]) {
    return { error: "One of the posting fields is too long" };
  }
  return { value: trimmed };
}

function readPosting(body) {
  const posting = {};
  for (const field of Object.keys(FIELD_LIMITS)) {
    const parsed = readPostingField(body, field, field === "title" || field === "company" || field === "description");
    if (parsed.error) return { error: parsed.error };
    posting[field] = parsed.value;
  }
  return { posting };
}

const getMyJob = (req, res) => {
  const jobId = Number(req.params.id);
  if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(jobId)) {
    return res.status(400).json({ message: "Invalid job ID" });
  }

  try {
    const job = db.prepare("SELECT * FROM jobs WHERE id = ? AND recruiter_id = ?")
      .get(jobId, req.session.userId);
    if (!job) return res.status(404).json({ message: "Job not found" });
    return res.status(200).json(job);
  } catch (error) {
    console.error("Error fetching recruiter posting:", error);
    return res.status(500).json({ message: "Unable to load your posting" });
  }
};

const updateJob = (req, res) => {
  const jobId = Number(req.params.id);
  if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(jobId)) {
    return res.status(400).json({ message: "Invalid job ID" });
  }
  const { posting, error } = readPosting(req.body);
  if (error) return res.status(400).json({ message: error });

  try {
<<<<<<< HEAD
=======
    if (posting.salary && !CAD_SALARY.test(posting.salary)) {
      const current = db.prepare("SELECT salary FROM jobs WHERE id = ? AND recruiter_id = ?")
        .get(jobId, req.session.userId);
      if (!current) return res.status(404).json({ message: "Job not found" });
      if (current.salary !== posting.salary) return res.status(400).json({ message: SALARY_ERROR });
    }
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    const result = db.prepare(`
      UPDATE jobs SET
        title = ?, company = ?, location = ?, employment_type = ?,
        category = ?, salary = ?, description = ?, requirements = ?
      WHERE id = ? AND recruiter_id = ?
    `).run(
      posting.title,
      posting.company,
      posting.location,
      posting.employment_type,
      posting.category,
      posting.salary,
      posting.description,
      posting.requirements,
      jobId,
      req.session.userId,
    );
    if (result.changes === 0) return res.status(404).json({ message: "Job not found" });
    return res.status(200).json({ message: "Job posting updated", jobId });
  } catch (error) {
    console.error("Error updating job posting:", error);
    return res.status(500).json({ message: "Unable to update your posting" });
  }
};

const getMyJobs = (req, res) => {
  try {
    const jobs = db.prepare(`
      SELECT *
      FROM jobs
      WHERE recruiter_id = ?
      ORDER BY created_at DESC, id DESC
    `).all(req.session.userId);

    return res.status(200).json(jobs);
  } catch (error) {
    console.error("Error fetching recruiter postings:", error);
    return res.status(500).json({ message: "Unable to load your postings" });
  }
};

function applicantName(row) {
  const name = String(row.applicant_name || "").trim();
  return name || row.applicant_email;
}

const getMyApplications = (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT
        a.id,
        a.job_id,
        a.status,
        a.interview_at,
        a.applied_at,
        a.cover_letter,
        j.title AS job_title,
        u.email AS applicant_email,
        TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')) AS applicant_name
      FROM applications a
      JOIN jobs j ON j.id = a.job_id
      JOIN users u ON u.id = a.user_id
      LEFT JOIN profiles p ON p.user_id = a.user_id
      WHERE j.recruiter_id = ?
      ORDER BY a.applied_at DESC, a.id DESC
    `).all(req.session.userId);

    return res.status(200).json(rows.map((row) => ({
      id: row.id,
      job_id: row.job_id,
      job_title: row.job_title,
      applicant_name: applicantName(row),
      applicant_email: row.applicant_email,
      status: row.status,
      interview_at: row.interview_at,
      applied_at: row.applied_at,
      cover_letter: row.cover_letter,
    })));
  } catch (error) {
    console.error("Error fetching recruiter applications:", error);
    return res.status(500).json({ message: "Unable to load applications" });
  }
};

const createJob = (req, res) => {
  const { posting, error } = readPosting(req.body);
  if (error) return res.status(400).json({ message: error });

  try {
<<<<<<< HEAD
=======
    if (posting.salary && !CAD_SALARY.test(posting.salary)) {
      return res.status(400).json({ message: SALARY_ERROR });
    }
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    const result = db.prepare(`
      INSERT INTO jobs (
        recruiter_id, title, company, location, employment_type,
        description, requirements, salary, category, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN')
    `).run(
      req.session.userId,
      posting.title,
      posting.company,
      posting.location,
      posting.employment_type,
      posting.description,
      posting.requirements,
      posting.salary,
      posting.category,
    );
    return res.status(201).json({
      id: Number(result.lastInsertRowid),
      message: "Job posting published",
    });
  } catch (error) {
    console.error("Error creating job posting:", error);
    return res.status(500).json({ message: "Unable to publish your posting" });
  }
};

const updateJobStatus = (req, res) => {
  const jobId = Number(req.params.id);
  if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(jobId)) {
    return res.status(400).json({ message: "Invalid job ID" });
  }
<<<<<<< HEAD
  if (req.body?.status !== "CLOSED") {
    return res.status(400).json({ message: "Status must be CLOSED" });
=======
  const status = req.body?.status;
  if (status !== "OPEN" && status !== "CLOSED") {
    return res.status(400).json({ message: "Status must be OPEN or CLOSED" });
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  }

  try {
    const result = db.prepare(`
<<<<<<< HEAD
      UPDATE jobs SET status = 'CLOSED'
      WHERE id = ? AND recruiter_id = ?
    `).run(jobId, req.session.userId);
    if (result.changes === 0) {
      return res.status(404).json({ message: "Job not found" });
    }
    return res.status(200).json({ message: "Job posting closed", jobId, status: "CLOSED" });
  } catch (error) {
    console.error("Error closing job posting:", error);
    return res.status(500).json({ message: "Unable to close your posting" });
=======
      UPDATE jobs SET status = ?
      WHERE id = ? AND recruiter_id = ?
    `).run(status, jobId, req.session.userId);
    if (result.changes === 0) {
      return res.status(404).json({ message: "Job not found" });
    }
    return res.status(200).json({ message: status === "OPEN" ? "Job posting reopened" : "Job posting closed", jobId, status });
  } catch (error) {
    console.error("Error updating job status:", error);
    return res.status(500).json({ message: "Unable to update the posting status" });
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  }
};

module.exports = { getMyJobs, getMyJob, getMyApplications, createJob, updateJob, updateJobStatus };
