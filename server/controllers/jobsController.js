const db = require("../config/db");

// US-05: hourly rates are compared as yearly pay (40 hours x 52 weeks).
const HOURS_PER_YEAR = 2080;
const MAX_MIN_SALARY = 10000000;

/**
 * Convert free-text salary such as "$65,000 - $75,000", "$24/hour" or "$80k"
 * to yearly pay. A range counts by its starting pay. Returns null when the
 * text has no amount, so jobs without a salary never match a salary filter.
 */
function annualSalary(salaryText) {
  if (typeof salaryText !== "string") return null;

  const match = salaryText.replaceAll(",", "").match(/(\d+(?:\.\d+)?)\s*(k)?/i);
  if (!match) return null;

  let amount = Number(match[1]) * (match[2] ? 1000 : 1);
  if (/hour|\/hr\b/i.test(salaryText)) amount *= HOURS_PER_YEAR;
  return amount;
}

// Make the conversion available to SQL so filtering keeps working with
// pagination and the total count.
db.function("annual_salary", { deterministic: true }, annualSalary);


function isInvalidPositiveInteger(value) {
  return (
    typeof value !== "string" ||
    !/^[1-9]\d*$/.test(value) ||
    !Number.isSafeInteger(Number(value))
  );
}


function getJobs(req, res) {
  try {
    const allowedParams = new Set([
  "search",
  "location",
  "category",
  "employment_type",
  "min_salary",
  "page",
  "limit"
]);

    // Reject query parameters that are not supported
    const invalidParams = Object.keys(req.query).filter(
      (param) => !allowedParams.has(param)
    );

    if (invalidParams.length > 0) {
      return res.status(400).json({
        message: `Unsupported query parameter: ${invalidParams.join(", ")}`
      });
    }

    // Validate search and filter inputs
    const filters = {};

    for (const field of [
      "search",
      "location",
      "category",
      "employment_type"
    ]) {
      const value = req.query[field];

      // Ignore fields that were not provided
      if (value === undefined) {
        filters[field] = "";
        continue;
      }

      // Each filter must be a single string
      if (typeof value !== "string") {
        return res.status(400).json({
          message: `${field} must be a single text value.`
        });
      }

      filters[field] = value.trim();

      // Prevent excessively long input
      if (filters[field].length > 100) {
        return res.status(400).json({
          message: `${field} must not exceed 100 characters.`
        });
      }
    }

    // Validate page and limit
    const pageText = req.query.page ?? "1";
    const limitText = req.query.limit ?? "10";

    if (isInvalidPositiveInteger(pageText)) {
  return res.status(400).json({
    message: "Page must be a positive integer."
  });
}

if (isInvalidPositiveInteger(limitText) || Number(limitText) > 50) {
  return res.status(400).json({
    message: "Limit must be an integer between 1 and 50."
  });
}

    // Validate the minimum yearly salary
    const minSalaryText = req.query.min_salary;
    if (
      minSalaryText !== undefined &&
      (isInvalidPositiveInteger(minSalaryText) || Number(minSalaryText) > MAX_MIN_SALARY)
    ) {
      return res.status(400).json({
        message: `min_salary must be a whole number between 1 and ${MAX_MIN_SALARY}.`
      });
    }

    const page = Number(pageText);
    const limit = Number(limitText);
    const offset = (page - 1) * limit;

    if (!Number.isSafeInteger(offset)) {
      return res.status(400).json({
        message: "Page number is too large."
      });
    }

    // Build the shared filter conditions
    let whereSql = " WHERE status = 'OPEN'";
    const params = [];

    // Search job title, company, or description
    if (filters.search) {
      whereSql += `
        AND (
          title LIKE ?
          OR company LIKE ?
          OR description LIKE ?
        )
      `;

      const keyword = `%${filters.search}%`;
      params.push(keyword, keyword, keyword);
    }

    // Filter by location
    if (filters.location) {
      whereSql += " AND location LIKE ?";
      params.push(`%${filters.location}%`);
    }

    // Filter by category
    if (filters.category) {
      whereSql += " AND category = ?";
      params.push(filters.category);
    }

    // Filter by employment type
    if (filters.employment_type) {
      whereSql += " AND employment_type = ?";
      params.push(filters.employment_type);
    }

    // Filter by minimum yearly salary; jobs with no listed salary are excluded
    if (minSalaryText !== undefined) {
      whereSql += " AND annual_salary(salary) >= ?";
      params.push(Number(minSalaryText));
    }

    // Count matching open jobs before pagination
    const countResult = db.prepare(`
      SELECT COUNT(*) AS total
      FROM jobs
      ${whereSql}
    `).get(...params);

    const total = countResult.total;
    const totalPages = Math.ceil(total / limit);

    // Retrieve the requested page
    const jobs = db.prepare(`
      SELECT
        id,
        title,
        company,
        location,
        employment_type,
        description,
        requirements,
        salary,
        category,
        created_at
      FROM jobs
      ${whereSql}
      ORDER BY created_at DESC, id DESC
      LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    // Return jobs and pagination information
    res.json({
      data: jobs,
      pagination: {
        page,
        limit,
        total,
        totalPages
      }
    });
  } catch (error) {
    console.error("Error fetching jobs:", error);

    res.status(500).json({
      message: "Failed to fetch jobs."
    });
  }
}

// Get one open job using its ID
function getJobById(req, res) {
  try {
    const id = req.params.id;

    // Job ID must be a positive integer
    if (!/^[1-9]\d*$/.test(id) ||
        !Number.isSafeInteger(Number(id))) {
      return res.status(400).json({
        message: "Job ID must be a positive integer."
      });
    }

    const job = db.prepare(`
      SELECT *
      FROM jobs
      WHERE id = ? AND status = 'OPEN'
    `).get(Number(id));

    if (!job) {
      return res.status(404).json({
        message: "Open job not found."
      });
    }

    res.json(job);
  } catch (error) {
    console.error("Error fetching job:", error);

    res.status(500).json({
      message: "Failed to fetch job."
    });
  }
}

module.exports = {
  annualSalary,
  getJobs,
  getJobById
};
