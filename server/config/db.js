const path = require("path");
const Database = require("better-sqlite3");

// Tests set DB_PATH (e.g. ":memory:") so they never touch the real database
const dbPath = process.env.DB_PATH || path.join(__dirname, "../database/careerconnect.db");

const db = new Database(dbPath);

db.pragma("foreign_keys = ON");

module.exports = db;
