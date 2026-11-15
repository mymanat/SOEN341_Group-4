/** Add nullable columns without deleting existing SQLite data. */
function ensureNotificationColumns(db) {
  const columns = (table) => db.prepare(`PRAGMA table_info(${table})`).all().map((row) => row.name);
  if (!columns("jobs").includes("application_deadline")) {
    db.exec("ALTER TABLE jobs ADD COLUMN application_deadline TEXT");
  }
  if (!columns("applications").includes("interview_at")) {
    db.exec("ALTER TABLE applications ADD COLUMN interview_at TEXT");
  }
}

module.exports = { ensureNotificationColumns };
