/** Add nullable columns without deleting existing SQLite data. */
function ensureNotificationColumns(db) {
  const columns = (table) => db.prepare(`PRAGMA table_info(${table})`).all().map((row) => row.name);
  if (!columns("jobs").includes("application_deadline")) {
    db.exec("ALTER TABLE jobs ADD COLUMN application_deadline TEXT");
  }
  if (!columns("applications").includes("interview_at")) {
    db.exec("ALTER TABLE applications ADD COLUMN interview_at TEXT");
  }
  const savedJobColumns = columns("saved_jobs");
  if (savedJobColumns.length > 0 && !savedJobColumns.includes("is_favorite")) {
    db.exec(`ALTER TABLE saved_jobs ADD COLUMN is_favorite INTEGER NOT NULL DEFAULT 0
      CHECK (is_favorite IN (0, 1))`);
  }
}

module.exports = { ensureNotificationColumns };
