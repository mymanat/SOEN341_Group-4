
const db = require("../config/db");

const applyToJob = (req, res) => {
  const userId = req.session.userId;
  const jobId = Number(req.params.id);
  const coverLetter =
    req.body.coverLetter === undefined || req.body.coverLetter === null
      ? ""
      : req.body.coverLetter;
  const rawResumeId = req.body.resumeId;

  // Only job seekers can submit applications
  if (req.session.role !== "JOB_SEEKER") {
    return res.status(403).json({
      message: "Only job seekers can apply"
    });
  }

  if (!Number.isSafeInteger(jobId) || jobId <= 0) {
    return res.status(400).json({
      message: "A valid job ID is required"
    });
  }

  if (typeof coverLetter !== "string" || coverLetter.length > 2000) {
    return res.status(400).json({
      message: "Invalid cover letter"
    });
  }

  let resumeId = null;
  if (rawResumeId !== undefined && rawResumeId !== null && rawResumeId !== "") {
    resumeId = Number(rawResumeId);
    if (!Number.isSafeInteger(resumeId) || resumeId <= 0) {
      return res.status(400).json({
        message: "Invalid resume selection"
      });
    }
  }

  try {
    // Adapt 'status' to the actual jobs table schema
    const job = db.prepare(
      "SELECT id, status FROM jobs WHERE id = ?"
    ).get(jobId);

    if (!job) {
      return res.status(404).json({
        message: "Job not found"
      });
    }

    if (job.status !== "OPEN") {
      return res.status(400).json({
        message: "This job is not accepting applications"
      });
    }

    if (resumeId) {
      const resume = db.prepare(
        "SELECT id FROM resumes WHERE id = ? AND user_id = ?"
      ).get(resumeId, userId);

      if (!resume) {
        return res.status(400).json({
          message: "Invalid resume selection"
        });
      }
    }

    const existing = db.prepare(`
      SELECT id FROM applications
      WHERE user_id = ? AND job_id = ?
    `).get(userId, jobId);

    if (existing) {
      return res.status(409).json({
        message: "You have already applied for this job"
      });
    }

    // Both inserts must succeed together
    const createApplication = db.transaction(() => {
      const result = db.prepare(`
        INSERT INTO applications
          (user_id, job_id, resume_id, cover_letter)
        VALUES (?, ?, ?, ?)
      `).run(userId, jobId, resumeId, coverLetter);

      const applicationId = Number(result.lastInsertRowid);

      db.prepare(`
        INSERT INTO application_status_history
          (application_id, status)
        VALUES (?, 'Applied')
      `).run(applicationId);

      return applicationId;
    });

    const applicationId = createApplication();

    return res.status(201).json({
      message: "Application submitted successfully",
      applicationId,
      status: "Applied"
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({
        message: "You have already applied for this job"
      });
    }

    console.error(error);
    return res.status(500).json({
      message: "Failed to submit application"
    });
  }
};


const getMyApplications = (req, res) => {
  try {
    // Get logged-in user from the session
    const userId = req.session.userId;

    // Retrieve applications for this user
    const applications = db.prepare(`
      SELECT
        a.id,
        a.job_id,
        j.title AS job_title,
        a.status,
        a.applied_at
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      WHERE a.user_id = ?
      ORDER BY a.applied_at DESC, a.id DESC
    `).all(userId);

    return res.status(200).json(applications);

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Error retrieving applications"
    });
  }
};


const getApplicationDetails = (req, res) => {
  try {
    const userId = req.session.userId;
    const applicationId = Number(req.params.id);

    if (!Number.isSafeInteger(applicationId) || applicationId <= 0) {
      return res.status(400).json({
        message: "Invalid application ID"
      });
    }

    // Find the application and verify ownership
    const application = db.prepare(`
      SELECT *
      FROM applications
      WHERE id = ? AND user_id = ?
    `).get(applicationId, userId);

    if (!application) {
      return res.status(404).json({
        message: "Application not found"
      });
    }

    // Retrieve status history
    const history = db.prepare(`
      SELECT status, changed_at
      FROM application_status_history
      WHERE application_id = ?
      ORDER BY changed_at ASC, id ASC
    `).all(applicationId);

    return res.status(200).json({
      application,
      history
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Error retrieving application details"
    });
  }
};

const withdrawApplication = (req, res) => {
  const userId = req.session.userId;
  const jobId = Number(req.params.id);

  if (req.session.role !== "JOB_SEEKER") {
    return res.status(403).json({
      message: "Only job seekers can withdraw applications",
    });
  }

  if (!Number.isSafeInteger(jobId) || jobId <= 0) {
    return res.status(400).json({
      message: "A valid job ID is required",
    });
  }

  try {
    const application = db
      .prepare(
        "SELECT id FROM applications WHERE user_id = ? AND job_id = ?",
      )
      .get(userId, jobId);

    if (!application) {
      return res.status(404).json({
        message: "Application not found",
      });
    }

    db.transaction(() => {
      db.prepare(
        "DELETE FROM application_status_history WHERE application_id = ?",
      ).run(application.id);
      db.prepare("DELETE FROM applications WHERE id = ? AND user_id = ?").run(
        application.id,
        userId,
      );
    })();

    return res.status(200).json({
      message: "Application withdrawn",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Failed to withdraw application",
    });
  }
};

module.exports = {
  applyToJob,
  getMyApplications,
  getApplicationDetails,
  withdrawApplication,
};
