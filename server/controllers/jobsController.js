const db = require("../config/db");

<<<<<<< HEAD
=======
// Annual equivalents assume a 40-hour week and 52 weeks per year.
const PERIODS_PER_YEAR = { hour: 2080, hr: 2080, week: 52, "2 weeks": 26, month: 12, year: 1 };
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

  const amount = Number(match[1]) * (match[2] ? 1000 : 1);
  const period = salaryText.toLowerCase().match(/\/\s*(2 weeks|hour|hr|week|month|year)\b/)?.[1];
  const multiplier = PERIODS_PER_YEAR[period] ?? (/hour/i.test(salaryText) ? PERIODS_PER_YEAR.hour : 1);
  return amount * multiplier;
}

// Make the conversion available to SQL so filtering keeps working with
// pagination and the total count.
db.function("annual_salary", { deterministic: true }, annualSalary);


const SORT_ORDERS = {
  newest: "created_at DESC, id DESC",
  oldest: "created_at ASC, id ASC",
  salary_desc: "annual_salary(salary) DESC NULLS LAST, created_at DESC, id DESC",
  salary_asc: "annual_salary(salary) ASC NULLS LAST, created_at DESC, id DESC",
};
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7

function isInvalidPositiveInteger(value) {
  return (
    typeof value !== "string" ||
    !/^[1-9]\d*$/.test(value) ||
    !Number.isSafeInteger(Number(value))
  );
}


function getJobs(req, res) {
  try {
<<<<<<< HEAD
    const allowedParams = new Set([
  "search",
  "location",
  "category",
  "employment_type",
  "page",
  "limit"
]);
=======
    const allowedParams = new Set(["search", "location", "category", "employment_type", "min_salary", "sort", "page", "limit"]);
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7

    // Reject query parameters that are not supported
    const invalidParams = Object.keys(req.query).filter(
      (param) => !allowedParams.has(param)
    );

    if (invalidParams.length > 0) {
      return res.status(400).json({
        message: `Unsupported query parameter: ${invalidParams.join(", ")}`
      });
    }

    const sort = req.query.sort ?? "newest";
    if (typeof sort !== "string" || !Object.hasOwn(SORT_ORDERS, sort)) {
      return res.status(400).json({ message: "Unsupported sort order." });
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
<<<<<<< HEAD
=======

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
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7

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
      ORDER BY ${SORT_ORDERS[sort]}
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
