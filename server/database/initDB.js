const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const {
  ensureNotificationColumns,
} = require("./ensureNotificationColumns");

const dbPath = path.join(__dirname, "careerconnect.db");
const schemaPath = path.join(__dirname, "schema.sql");

function getColumns(db, table) {
  const tableExists = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?",
    )
    .get(table);

  if (!tableExists) {
    return [];
  }

  return db.prepare(`PRAGMA table_info(${table})`).all().map((column) => column.name);
}

function needsRebuild(db) {
  const usersColumns = getColumns(db, "users");
  if (usersColumns.length === 0) {
    return false;
  }

  const profilesColumns = getColumns(db, "profiles");
  return (
    !usersColumns.includes("password") || !profilesColumns.includes("username")
  );
}

function initializeDatabase() {
  let db = new Database(dbPath);

  if (needsRebuild(db)) {
    console.log(
      "Outdated database schema detected. Recreating careerconnect.db...",
    );
    db.close();
    fs.unlinkSync(dbPath);
    db = new Database(dbPath);
  }

  const schema = fs.readFileSync(schemaPath, "utf8");
  db.exec(schema);
  makeResumeOptional(db);
  // Upgrade existing databases without deleting their data.
  ensureNotificationColumns(db);
<<<<<<< HEAD
  addSeekerStatus(db);
  db.close();
}

function addSeekerStatus(db) {
  const columns = getColumns(db, "applications");
  if (columns.length === 0 || columns.includes("seeker_status")) {
    return;
  }

  db.exec(`
    ALTER TABLE applications
    ADD COLUMN seeker_status TEXT NOT NULL DEFAULT 'Applied'
      CHECK (seeker_status IN (
        'Applied',
        'Under Review',
        'Interview',
        'Offered',
        'Rejected'
      ))
  `);
=======
  if (!getColumns(db, "profiles").includes("candidate_board_visible")) {
    db.exec("ALTER TABLE profiles ADD COLUMN candidate_board_visible INTEGER NOT NULL DEFAULT 0 CHECK (candidate_board_visible IN (0, 1))");
  }
  dropSeekerStatus(db);
  db.close();
}

// The personal seeker_status column belonged to a removed feature.
// Drop it from local databases created before it was removed.
function dropSeekerStatus(db) {
  if (getColumns(db, "applications").includes("seeker_status")) {
    db.exec("ALTER TABLE applications DROP COLUMN seeker_status");
  }
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
}

function makeResumeOptional(db) {
  const table = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'applications'",
    )
    .get();
  if (!table) {
    return;
  }

  const resumeColumn = db
    .prepare("PRAGMA table_info(applications)")
    .all()
    .find((column) => column.name === "resume_id");
  if (!resumeColumn || resumeColumn.notnull === 0) {
    return;
  }

  db.pragma("foreign_keys = OFF");
  db.exec(`
    CREATE TABLE applications_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      job_id INTEGER NOT NULL,
      resume_id INTEGER,
      cover_letter TEXT,
      status TEXT NOT NULL DEFAULT 'Applied'
        CHECK (status IN (
          'Applied',
          'Under Review',
          'Interview',
          'Offered',
          'Rejected'
        )),
      applied_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (job_id) REFERENCES jobs(id),
      FOREIGN KEY (resume_id) REFERENCES resumes(id),
      UNIQUE(user_id, job_id)
    );
    INSERT INTO applications_new
      (id, user_id, job_id, resume_id, cover_letter, status, applied_at)
    SELECT id, user_id, job_id, resume_id, cover_letter, status, applied_at
    FROM applications;
    DROP TABLE applications;
    ALTER TABLE applications_new RENAME TO applications;
  `);
  db.pragma("foreign_keys = ON");
}

initializeDatabase();
