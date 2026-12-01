const db = require("../config/db");
const { getJobStats, recordJobView } = require("../services/jobStatsService");

function parseJobId(value) {
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
    return null;
  }
  return Number(value);
}

function isOpenJob(jobId) {
  return Boolean(
    db.prepare("SELECT 1 FROM jobs WHERE id = ? AND status = 'OPEN'").get(jobId),
  );
}

// Checks shared by both endpoints. Sends the error response and returns null
// when the request cannot continue.
function resolveOpenJob(req, res) {
  const jobId = parseJobId(req.params.id);
  if (jobId === null) {
    res.status(400).json({ message: "Job ID must be a positive integer." });
    return null;
  }
  if (!isOpenJob(jobId)) {
    res.status(404).json({ message: "Open job not found." });
    return null;
  }
  return jobId;
}

/** GET /api/jobs/:id/stats - anonymous aggregates only, public like job details. */
function getStats(req, res) {
  try {
    const jobId = resolveOpenJob(req, res);
    if (jobId === null) return undefined;

    return res.json(getJobStats(jobId));
  } catch (error) {
    console.error("Error fetching job statistics:", error);
    return res.status(500).json({ message: "Failed to fetch job statistics." });
  }
}

/** POST /api/jobs/:id/view - counts each job seeker once per job. */
function recordView(req, res) {
  if (req.session.role !== "JOB_SEEKER") {
    return res.status(403).json({ message: "Only job seeker views are counted." });
  }

  try {
    const jobId = resolveOpenJob(req, res);
    if (jobId === null) return undefined;

    const counted = recordJobView(jobId, req.session.userId);
    return res.status(counted ? 201 : 200).json({ counted });
  } catch (error) {
    console.error("Error recording job view:", error);
    return res.status(500).json({ message: "Failed to record job view." });
  }
}

module.exports = { getStats, recordView };
