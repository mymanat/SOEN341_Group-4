const db = require("../config/db");
const { createNotification, NOTIFICATION_TYPES } = require("../services/notificationService");
<<<<<<< HEAD
=======
const { formatDateTime } = require("../services/dateFormat");
const { invalidateJobStats } = require("../services/jobStatsService");
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7

const ALLOWED_STATUSES = ["Applied", "Under Review", "Interview", "Offered", "Rejected"];

/** Recruiter-only handler: application status + interview scheduling + notification in one transaction. */
function updateApplicationStatus(req, res) {
  if (req.session.role !== "RECRUITER") {
    return res.status(403).json({ message: "Recruiter access required" });
  }
  const id = Number(req.params.id);
  if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(id)) {
    return res.status(400).json({ message: "Invalid application ID" });
  }
  const { status, interviewAt } = req.body || {};
  if (!ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({ message: "Invalid application status" });
  }
  if (status !== "Interview" && interviewAt !== undefined && interviewAt !== null) {
    return res.status(400).json({ message: "Interview time is valid only for Interview status" });
  }
  let scheduledTime = null;
  if (interviewAt !== undefined && interviewAt !== null) {
    if (typeof interviewAt !== "string" || !/Z$|[+-]\d{2}:\d{2}$/.test(interviewAt)) {
      return res.status(400).json({ message: "Interview time must be ISO-8601 with a timezone" });
    }
    const ms = Date.parse(interviewAt);
    if (!Number.isFinite(ms) || ms <= Date.now()) {
      return res.status(400).json({ message: "Interview time must be in the future" });
    }
    scheduledTime = new Date(ms).toISOString();
  }

  try {
    const application = db.prepare(`
      SELECT a.id, a.user_id, a.status, a.interview_at, j.title AS job_title, j.id AS job_id
      FROM applications a JOIN jobs j ON j.id = a.job_id
      WHERE a.id = ? AND j.recruiter_id = ?
    `).get(id, req.session.userId);
    if (!application) return res.status(404).json({ message: "Application not found" });

    // Retain existing interview schedule on a no-date Interview update; otherwise clear it.
    if (status === "Interview" && interviewAt === undefined && application.status === "Interview") {
      scheduledTime = application.interview_at;
    }
    const changed = status !== application.status || scheduledTime !== application.interview_at;
    if (!changed) return res.json({ message: "No changes", status, interviewAt: scheduledTime });

    db.transaction(() => {
      db.prepare("UPDATE applications SET status = ?, interview_at = ? WHERE id = ?")
        .run(status, scheduledTime, id);
      const history = db.prepare(`
        INSERT INTO application_status_history (application_id, status) VALUES (?, ?)
      `).run(id, status);
      const interview = status === "Interview";
      createNotification({
        userId: application.user_id,
        type: interview ? NOTIFICATION_TYPES.INTERVIEW_INVITATION : NOTIFICATION_TYPES.APPLICATION_UPDATE,
        title: interview ? "Interview invitation" : "Application status updated",
        message: interview
          ? (scheduledTime
<<<<<<< HEAD
              ? `Your interview for ${application.job_title} is scheduled for ${scheduledTime}.`
=======
              ? `Your interview for ${application.job_title} is scheduled for ${formatDateTime(scheduledTime)}.`
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
              : `Your application for ${application.job_title} has moved to the interview stage.`)
          : `Your application for ${application.job_title} is now ${status}.`,
        link: `/jobs/${application.job_id}`,
        eventKey: `application-status:${history.lastInsertRowid}`,
      });
    })();
<<<<<<< HEAD
=======
    invalidateJobStats(application.job_id);
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    return res.json({ message: "Application updated", status, interviewAt: scheduledTime });
  } catch (error) {
    console.error("Unable to update application status:", error);
    return res.status(500).json({ message: "Unable to update application status" });
  }
}

module.exports = { updateApplicationStatus };
