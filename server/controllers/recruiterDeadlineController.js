const db = require("../config/db");

/** Recruiter may set/clear a posting's UTC application deadline. */
function updateJobDeadline(req, res) {
  if (req.session.role !== "RECRUITER") {
    return res.status(403).json({ message: "Recruiter access required" });
  }
  const jobId = Number(req.params.id);
  if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(jobId)) {
    return res.status(400).json({ message: "Invalid job ID" });
  }
  const body = req.body || {};
  if (!Object.hasOwn(body, "applicationDeadline")) {
    return res.status(400).json({ message: "applicationDeadline is required (ISO-8601 or null)" });
  }
  const raw = body.applicationDeadline;
  let deadline = null;
  if (raw !== null) {
    if (typeof raw !== "string" || !/(Z|[+-]\d{2}:\d{2})$/.test(raw)) {
      return res.status(400).json({ message: "Use ISO-8601 with a timezone or null" });
    }
    const ms = Date.parse(raw);
    if (!Number.isFinite(ms) || ms <= Date.now()) {
      return res.status(400).json({ message: "Application deadline must be in the future" });
    }
    deadline = new Date(ms).toISOString();
  }

  try {
    const job = db.prepare("SELECT id, status FROM jobs WHERE id = ? AND recruiter_id = ?")
      .get(jobId, req.session.userId);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (job.status !== "OPEN") {
      return res.status(400).json({ message: "Cannot modify a closed posting" });
    }
    db.prepare("UPDATE jobs SET application_deadline = ? WHERE id = ?")
      .run(deadline, jobId);
    return res.json({ message: "Application deadline updated", jobId, applicationDeadline: deadline });
  } catch (error) {
    console.error("Unable to update deadline:", error);
    return res.status(500).json({ message: "Unable to update deadline" });
  }
}

module.exports = { updateJobDeadline };
