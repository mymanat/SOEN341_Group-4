
const db = require("../config/db");

const {
  createNotification,
  NOTIFICATION_TYPES,
} = require("../services/notificationService");
const SEEKER_STATUSES = [
  "Applied",
  "Under Review",
  "Interview",
  "Offered",
  "Rejected",
];

// Query options for the analytics endpoint.
// range: how far back the activity chart goes (in days, or "all").
const ANALYTICS_RANGES = { "30d": 30, "90d": 90, "180d": 180, "365d": 365, all: null };
const ANALYTICS_INTERVALS = {
  // Weeks start on Monday: jump to the next Sunday, then back 6 days
  week: "date(applied_at, 'weekday 0', '-6 days')",
  month: "strftime('%Y-%m', applied_at)",
};
const DEFAULT_ANALYTICS_RANGE = "all";
const DEFAULT_ANALYTICS_INTERVAL = "week";

function isPositiveId(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function parseCoverLetter(coverLetter) {
  if (coverLetter == null) {
    return { value: "" };
  }

  if (typeof coverLetter !== "string" || coverLetter.length > 2000) {
    return { error: { status: 400, message: "Invalid cover letter" } };
  }

  return { value: coverLetter };
}

function parseResumeId(rawResumeId) {
  if (rawResumeId == null || rawResumeId === "") {
    return { value: null };
  }

  const resumeId = Number(rawResumeId);
  if (!isPositiveId(resumeId)) {
    return { error: { status: 400, message: "Invalid resume selection" } };
  }

  return { value: resumeId };
}

function parseApplyRequest(req) {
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

    // 3. Get the recruiter who owns the job
    const job = db.prepare(`
      SELECT recruiter_id, title
      FROM jobs
      WHERE id = ?
    `).get(jobId);

    // 4. Create a notification for the recruiter
    createNotification({
      userId: job.recruiter_id,
      type: NOTIFICATION_TYPES.NEW_APPLICATION,
      title: "New job application",
      message: `A candidate applied for ${job.title}.`,
      link: "/recruiter/dashboard",
      eventKey: `new-application:${applicationId}`,
    });

    return applicationId;

  })();
}

function sendApplyError(res, error) {
  if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
    return res.status(409).json({
      message: "You have already applied for this job",
    });
  }

  console.error(error);
  return res.status(500).json({
    message: "Failed to submit application",
  });
}

const applyToJob = (req, res) => {
  if (req.session.role !== "JOB_SEEKER") {
    return res.status(403).json({
      message: "Only job seekers can apply",
    });
  }

  const parsed = parseApplyRequest(req);
  if (parsed.error) {
    return res.status(parsed.error.status).json({
      message: parsed.error.message,
    });
  }

  try {
    const conflict = getApplyConflict(parsed);
    if (conflict) {
      return res.status(conflict.status).json({
        message: conflict.message,
      });
    }

    const applicationId = insertApplication(
      parsed.userId,
      parsed.jobId,
      parsed.resumeId,
      parsed.coverLetter,
    );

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
      (typeof status !== "string" || !SEEKER_STATUSES.includes(status))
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
        a.seeker_status,
        a.applied_at
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      WHERE a.user_id = ?
    `;

  const params = [userId];

  if (status !== undefined) {
  query += " AND a.seeker_status = ?";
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
      SEEKER_STATUSES.map((status) => [status, 0])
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

const updateSeekerStatus = (req, res) => {
  if (req.session.role !== "JOB_SEEKER") {
    return res.status(403).json({
      message: "Only job seekers can update their own application status",
    });
  }

  const applicationId = Number(req.params.id);
  if (!Number.isSafeInteger(applicationId) || applicationId <= 0) {
    return res.status(400).json({
      message: "Invalid application ID",
    });
  }

  const status = req.body?.status;
  if (!SEEKER_STATUSES.includes(status)) {
    return res.status(400).json({
      message:
        "Status must be Applied, Under Review, Interview, Offered, or Rejected",
    });
  }

  try {
    const application = db
      .prepare("SELECT id FROM applications WHERE id = ? AND user_id = ?")
      .get(applicationId, req.session.userId);

    if (!application) {
      return res.status(404).json({
        message: "Application not found",
      });
    }

    db.prepare(
      "UPDATE applications SET seeker_status = ? WHERE id = ? AND user_id = ?",
    ).run(status, applicationId, req.session.userId);

    return res.status(200).json({
      message: "Your status was updated",
      seeker_status: status,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Failed to update your status",
    });
  }
};

module.exports = {
  applyToJob,
  getMyApplications,
  getApplicationAnalytics,
  getApplicationDetails,
  withdrawApplication,
  updateSeekerStatus,
};
