
const db = require("../config/db");

const applyToJob = (req, res) => {
  const userId = req.session.userId;
  const { resumeId, coverLetter = "" } = req.body;
  const jobId = Number(req.params.id);
  if (!isPositiveId(jobId)) {
    return { error: { status: 400, message: "A valid job ID is required" } };
  }

  const coverLetter = parseCoverLetter(req.body.coverLetter);
  if (coverLetter.error) {
    return coverLetter;
  }

  const resumeId = parseResumeId(req.body.resumeId);
  if (resumeId.error) {
    return resumeId;
  }

  return {
    userId: req.session.userId,
    jobId,
    coverLetter: coverLetter.value,
    resumeId: resumeId.value,
  };
}

function getApplyConflict({ userId, jobId, resumeId }) {
  const job = db.prepare("SELECT id, status FROM jobs WHERE id = ?").get(jobId);
  if (!job) {
    return { status: 404, message: "Job not found" };
  }

  if (job.status !== "OPEN") {
    return { status: 400, message: "This job is not accepting applications" };
  }

  if (resumeId) {
    const resume = db
      .prepare("SELECT id FROM resumes WHERE id = ? AND user_id = ?")
      .get(resumeId, userId);

    if (!resume) {
      return { status: 400, message: "Invalid resume selection" };
    }
  }

  const existing = db
    .prepare(
      "SELECT id FROM applications WHERE user_id = ? AND job_id = ?",
    )
    .get(userId, jobId);

  if (existing) {
    return { status: 409, message: "You have already applied for this job" };
  }

  return null;
}

function insertApplication(userId, jobId, resumeId, coverLetter) {
  return db.transaction(() => {

    // 1. Insert the new application
    const result = db.prepare(`
      INSERT INTO applications
        (user_id, job_id, resume_id, cover_letter)
      VALUES (?, ?, ?, ?)
    `).run(userId, jobId, resumeId, coverLetter);

    const applicationId = Number(result.lastInsertRowid);

    // 2. Insert initial application status history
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
      status: "Applied",
    });
  } catch (error) {
    return sendApplyError(res, error);
  }
};


const getMyApplications = (req, res) => {
  try {
    const userId = req.session.userId;

    // Read and validate query parameters
    const { status, sort = "newest" } = req.query;

    if (
      status !== undefined &&
      (typeof status !== "string" || !APPLICATION_STATUSES.includes(status))
    ) {
      return res.status(400).json({
        message: "Invalid application status",
      });
    }

    if (
      typeof sort !== "string" ||
      !["newest", "oldest"].includes(sort)
    ) {
      return res.status(400).json({
        message: "Invalid sort option",
      });
    }

    const direction = sort === "oldest" ? "ASC" : "DESC";

    let query = `
      SELECT
        a.id,
        a.job_id,
        j.title AS job_title,
        j.company AS company,
        a.status,
        a.interview_at,
        a.applied_at
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      WHERE a.user_id = ?
    `;

  const params = [userId];

  if (status !== undefined) {
  query += " AND a.status = ?";
  params.push(status);
  }

    query += `
      ORDER BY a.applied_at ${direction}, a.id ${direction}
    `;

    const applications = db.prepare(query).all(...params);

    return res.status(200).json(applications);

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Error retrieving applications",
    });
  }
};

const getApplicationAnalytics = (req, res) => {
  // Only job seekers can access application analytics
  if (req.session.role !== "JOB_SEEKER") {
    return res.status(403).json({
      message: "Job seeker access required",
    });
  }

  // Read and validate query parameters
  const {
    range = DEFAULT_ANALYTICS_RANGE,
    interval = DEFAULT_ANALYTICS_INTERVAL,
  } = req.query;

  if (typeof range !== "string" || !Object.hasOwn(ANALYTICS_RANGES, range)) {
    return res.status(400).json({
      message: `Invalid range. Use one of: ${Object.keys(ANALYTICS_RANGES).join(", ")}`,
    });
  }

  if (typeof interval !== "string" || !Object.hasOwn(ANALYTICS_INTERVALS, interval)) {
    return res.status(400).json({
      message: `Invalid interval. Use one of: ${Object.keys(ANALYTICS_INTERVALS).join(", ")}`,
    });
  }

  try {
    const userId = req.session.userId;

    // Count applications for each status
    const statusResults = db.prepare(`
      SELECT status, COUNT(*) AS count
      FROM applications
      WHERE user_id = ?
      GROUP BY status
    `).all(userId);

    // Include all statuses, even when their count is zero
    const statusCounts = Object.fromEntries(
      APPLICATION_STATUSES.map((status) => [status, 0])
    );

    statusResults.forEach((item) => {
      statusCounts[item.status] = item.count;
    });

    // Count total applications
    const totalApplications = Object.values(statusCounts)
      .reduce((total, count) => total + count, 0);

    // Group application submissions by week or month within the chosen range.
    // Both values come from the fixed lookup tables above, never from user input.
    const periodExpression = ANALYTICS_INTERVALS[interval];
    const rangeDays = ANALYTICS_RANGES[range];
    const params = [userId];
    let rangeFilter = "";

    if (rangeDays !== null) {
      rangeFilter = "AND applied_at >= datetime('now', ?)";
      params.push(`-${rangeDays} days`);
    }

    const applicationsOverTime = db.prepare(`
      SELECT
        ${periodExpression} AS period,
        COUNT(*) AS count
      FROM applications
      WHERE user_id = ? ${rangeFilter}
      GROUP BY period
      ORDER BY period ASC
    `).all(...params);

    return res.status(200).json({
      totalApplications,
      statusCounts,
      range,
      interval,
      applicationsOverTime,
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Error retrieving application analytics",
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

module.exports = {
  applyToJob,
  getMyApplications,
  getApplicationAnalytics,
  getApplicationDetails,
  withdrawApplication,
};
