const db = require("./config/db");


const columns = db.pragma("table_info(jobs)").map(column => column.name);


if (!columns.includes("status")) {
  db.exec(`
    ALTER TABLE jobs
    ADD COLUMN status TEXT NOT NULL DEFAULT 'OPEN'
  `);
}


db.exec(`
  CREATE INDEX IF NOT EXISTS idx_jobs_status
  ON jobs(status);

  CREATE INDEX IF NOT EXISTS idx_jobs_location
  ON jobs(location);

  CREATE INDEX IF NOT EXISTS idx_jobs_category
  ON jobs(category);

  CREATE INDEX IF NOT EXISTS idx_jobs_employment_type
  ON jobs(employment_type);

  CREATE INDEX IF NOT EXISTS idx_jobs_created_at
  ON jobs(created_at);
`);

console.log("JOB FIELDS:");
console.log(db.pragma("table_info(jobs)").map(column => column.name));

console.log("JOB INDEXES:");
console.log(db.pragma("index_list(jobs)").map(index => index.name));

db.close();