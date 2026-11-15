const db = require("../config/db");

const NOTIFICATION_TYPES = Object.freeze({
  NEW_APPLICATION: "NEW_APPLICATION",
  APPLICATION_UPDATE: "APPLICATION_UPDATE",
  INTERVIEW_INVITATION: "INTERVIEW_INVITATION",
  DEADLINE_REMINDER: "DEADLINE_REMINDER",
});

/** Persist one user-facing notification. Intended to run in the caller's DB transaction. */
function createNotification({ userId, type, title, message, link = null, eventKey = null }) {
  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw new TypeError("Notification requires a valid recipient");
  }
  if (!Object.values(NOTIFICATION_TYPES).includes(type)) {
    throw new TypeError("Invalid notification type");
  }
  if (typeof title !== "string" || !title.trim() || typeof message !== "string" || !message.trim()) {
    throw new TypeError("Notification title and message are required");
  }
  const result = db.prepare(`
    INSERT INTO notifications (user_id, type, title, message, link, event_key)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(event_key) DO NOTHING
  `).run(userId, type, title, message, link, eventKey);

  return { created: result.changes === 1, id: result.changes ? Number(result.lastInsertRowid) : null };
}

module.exports = { createNotification, NOTIFICATION_TYPES };
