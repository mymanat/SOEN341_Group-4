const db = require("../config/db");
const { generateDeadlineReminders } = require("../services/reminderService");

function parsePositiveId(raw) {
  if (typeof raw !== "string" || !/^[1-9]\d*$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}

function fail(res, error) {
  console.error("Notification operation failed:", error);
  return res.status(500).json({ message: "Notification operation failed" });
}

function listNotifications(req, res) {
  try {
    const limit = req.query.limit === undefined ? 25 : parsePositiveId(req.query.limit);
    const page = req.query.page === undefined ? 1 : parsePositiveId(req.query.page);
    if (!limit || limit > 50 || !page || !Number.isSafeInteger((page - 1) * limit)) {
      return res.status(400).json({ message: "Invalid pagination (limit 1-50, page >= 1)" });
    }
    generateDeadlineReminders({ userId: req.session.userId });
    const rows = db.prepare(`
      SELECT id, type, title, message, link, is_read, created_at
      FROM notifications
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC
      LIMIT ? OFFSET ?
    `).all(req.session.userId, limit + 1, (page - 1) * limit);
    const unreadCount = db.prepare(`
      SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0
    `).get(req.session.userId).count;
    return res.json({ notifications: rows.slice(0, limit), hasMore: rows.length > limit, unreadCount });
  } catch (error) { return fail(res, error); }
}

function getUnreadCount(req, res) {
  try {
    generateDeadlineReminders({ userId: req.session.userId });
    const { count } = db.prepare(`
      SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0
    `).get(req.session.userId);
    return res.json({ unreadCount: count });
  } catch (error) { return fail(res, error); }
}

function markNotificationRead(req, res) {
  const id = parsePositiveId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid notification ID" });
  try {
    const existing = db.prepare(`SELECT id FROM notifications WHERE id = ? AND user_id = ?`)
      .get(id, req.session.userId);
    if (!existing) return res.status(404).json({ message: "Notification not found" });
    db.prepare(`UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`)
      .run(id, req.session.userId);
    return res.json({ message: "Notification marked as read" });
  } catch (error) { return fail(res, error); }
}

function markAllNotificationsRead(req, res) {
  try {
    const result = db.prepare(`
      UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0
    `).run(req.session.userId);
    return res.json({ message: "Notifications marked as read", updatedCount: result.changes });
  } catch (error) { return fail(res, error); }
}

function listSavedJobs(req, res) {
  if (req.session.role !== "JOB_SEEKER") return res.status(403).json({ message: "Job seeker access required" });
  try {
    const jobs = db.prepare(`
      SELECT j.id, j.title, j.company, j.status, j.application_deadline,
        sj.saved_at, sj.is_favorite
      FROM saved_jobs sj JOIN jobs j ON j.id = sj.job_id
      WHERE sj.user_id = ? ORDER BY sj.is_favorite DESC, sj.saved_at DESC, j.id DESC
    `).all(req.session.userId);
    return res.json(jobs);
  } catch (error) { return fail(res, error); }
}

function saveJob(req, res) {
  if (req.session.role !== "JOB_SEEKER") return res.status(403).json({ message: "Job seeker access required" });
  const jobId = parsePositiveId(req.params.jobId);
  if (!jobId) return res.status(400).json({ message: "Invalid job ID" });
  try {
    const job = db.prepare("SELECT id, status FROM jobs WHERE id = ?").get(jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (job.status !== "OPEN") return res.status(400).json({ message: "Only open jobs can be saved" });
    const result = db.prepare(`INSERT OR IGNORE INTO saved_jobs (user_id, job_id) VALUES (?, ?)`)
      .run(req.session.userId, jobId);
    return res.status(result.changes ? 201 : 200).json({ saved: true, jobId });
  } catch (error) { return fail(res, error); }
}

function unsaveJob(req, res) {
  if (req.session.role !== "JOB_SEEKER") return res.status(403).json({ message: "Job seeker access required" });
  const jobId = parsePositiveId(req.params.jobId);
  if (!jobId) return res.status(400).json({ message: "Invalid job ID" });
  try {
    db.prepare("DELETE FROM saved_jobs WHERE user_id = ? AND job_id = ?")
      .run(req.session.userId, jobId);
    return res.status(204).end();
  } catch (error) { return fail(res, error); }
}

function setJobFavorite(req, res) {
  if (req.session.role !== "JOB_SEEKER") return res.status(403).json({ message: "Job seeker access required" });
  const jobId = parsePositiveId(req.params.jobId);
  if (!jobId) return res.status(400).json({ message: "Invalid job ID" });
  if (typeof req.body?.isFavorite !== "boolean") {
    return res.status(400).json({ message: "isFavorite must be a boolean" });
  }
  try {
    const result = db.prepare(`
      UPDATE saved_jobs SET is_favorite = ? WHERE user_id = ? AND job_id = ?
    `).run(req.body.isFavorite ? 1 : 0, req.session.userId, jobId);
    if (!result.changes) return res.status(404).json({ message: "Save this job before favoriting it" });
    return res.json({ jobId, isFavorite: req.body.isFavorite });
  } catch (error) { return fail(res, error); }
}

module.exports = {
  listNotifications, getUnreadCount, markNotificationRead, markAllNotificationsRead,
  listSavedJobs, saveJob, unsaveJob, setJobFavorite,
};
