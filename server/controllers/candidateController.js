const db = require("../config/db");

const PAGE_SIZE = 24;
const filterColumns = {
  skill: "p.skills",
  qualification: "p.education",
  experience: "p.experience",
  location: "p.location",
};

function listCandidates(req, res) {
  const { page = "1", ...filters } = req.query;
  const pageNumber = Number(page);
  if (typeof page !== "string" || !/^[1-9]\d*$/.test(page) || !Number.isSafeInteger(pageNumber * PAGE_SIZE)) {
    return res.status(400).json({ message: "Invalid candidate page." });
  }

  const conditions = ["u.role = 'JOB_SEEKER'", "p.candidate_board_visible = 1"];
  const values = [];
  for (const [key, value] of Object.entries(filters)) {
    if ((key !== "search" && !Object.hasOwn(filterColumns, key)) || typeof value !== "string" || value.length > 200) {
      return res.status(400).json({ message: "Invalid candidate search filter." });
    }
    const term = value.trim();
    if (!term) continue;
    // Match literal text, including characters such as % found in qualifications.
    const field = key === "search"
      ? "concat_ws(' ', p.first_name, p.last_name, p.username, p.skills, p.education, p.experience, p.location, p.bio)"
      : filterColumns[key];
    conditions.push(`instr(lower(${field}), lower(?)) > 0`);
    values.push(term);
  }

  const rows = db.prepare(`
    SELECT p.username, p.first_name, p.last_name, p.location, p.skills,
           p.education, p.experience, p.bio
    FROM profiles p JOIN users u ON u.id = p.user_id
    WHERE ${conditions.join(" AND ")}
    ORDER BY p.last_name COLLATE NOCASE, p.first_name COLLATE NOCASE, p.user_id
    LIMIT ? OFFSET ?
  `).all(...values, PAGE_SIZE + 1, (pageNumber - 1) * PAGE_SIZE);
  res.set("Cache-Control", "no-store");
  res.json({ candidates: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE });
}

module.exports = { listCandidates };
