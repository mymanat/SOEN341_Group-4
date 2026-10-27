const db = require("../config/db");

const getMyJobs = (req, res) => {
  try {
    const jobs = db.prepare(`
      SELECT *
      FROM jobs
      WHERE recruiter_id = ?
      ORDER BY created_at DESC, id DESC
    `).all(req.session.userId);

    return res.status(200).json(jobs);
  } catch (error) {
    console.error("Error fetching recruiter postings:", error);
    return res.status(500).json({ message: "Unable to load your postings" });
  }
};

module.exports = { getMyJobs };
