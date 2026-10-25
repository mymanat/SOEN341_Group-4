const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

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
  db.close();
}

initializeDatabase();
