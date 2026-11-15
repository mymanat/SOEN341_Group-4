const db = require("../config/db");
const { createNotification, NOTIFICATION_TYPES } = require("./notificationService");

const REMINDER_WINDOW_MS = 48 * 60 * 60 * 1000;

/**
 * Generate reminders for users watching OPEN jobs whose application deadline
 * falls in the next 48 hours. Deduplicated with a unique event_key.
 *
 * Store all application_deadline values as UTC ISO-8601 strings from
 * new Date(value).toISOString(). Invalid/missing deadlines are skipped.
 */
function generateDeadlineReminders({ now = new Date(), userId = null } = {}) {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError("now must be a valid Date");
  }
  if (userId !== null && (!Number.isSafeInteger(userId) || userId < 1)) {
    throw new TypeError("userId must be a positive integer");
  }

  const rows = db.prepare(`
    SELECT sj.user_id, j.id AS job_id, j.title, j.application_deadline
    FROM saved_jobs sj
    JOIN jobs j ON j.id = sj.job_id
    WHERE j.status = 'OPEN'
      AND j.application_deadline IS NOT NULL
      AND (? IS NULL OR sj.user_id = ?)
  `).all(userId, userId);

  let created = 0;
  db.transaction(() => {
    for (const row of rows) {
      const deadlineMs = Date.parse(row.application_deadline);
      const remainingMs = deadlineMs - now.getTime();
      if (!Number.isFinite(deadlineMs) || remainingMs <= 0 || remainingMs > REMINDER_WINDOW_MS) {
        continue;
      }
      const deadlineIso = new Date(deadlineMs).toISOString();
      const result = createNotification({
        userId: row.user_id,
        type: NOTIFICATION_TYPES.DEADLINE_REMINDER,
        title: "Application deadline approaching",
        message: `The deadline to apply for ${row.title} is ${deadlineIso}.`,
        link: `/jobs/${row.job_id}`,
        eventKey: `job-deadline:${row.user_id}:${row.job_id}:${deadlineIso}`,
      });
      if (result.created) created += 1;
    }
  })();
  return created;
}

module.exports = { generateDeadlineReminders, REMINDER_WINDOW_MS };
