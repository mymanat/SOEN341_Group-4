const crypto = require("node:crypto");
const db = require("../config/db");

const {
  extractCandidateData,
  generateAiRecommendations,
} = require("../services/jobMatchingService");

// Requests still being generated, so simultaneous visits share one AI call.
const pendingRequests = new Map();

// Changes whenever anything that affects the recommendations changes.
function createCacheKey(inputs) {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(inputs))
    .digest("hex");
}

// Reuse the results saved in the session, or generate and save new ones.
async function getSessionRecommendations(req, jobs, profile, resumeText) {
  const usesAi = Boolean(process.env.OPENAI_API_KEY?.trim());
  const key = createCacheKey({
    jobs,
    profile,
    resumeText,
    usesAi,
    model: process.env.OPENAI_MODEL,
  });

  if (req.session.recommendationCache?.key === key) {
    return req.session.recommendationCache.recommendations;
  }

  const pendingKey = `${req.session.userId}:${key}`;

  if (!pendingRequests.has(pendingKey)) {
    pendingRequests.set(
      pendingKey,
      generateAiRecommendations(jobs, profile, resumeText)
        .finally(() => pendingRequests.delete(pendingKey)),
    );
  }

  const recommendations = await pendingRequests.get(pendingKey);

  // Do not save fallback results after a failed AI request, so it is retried.
  const aiFailed =
    usesAi &&
    !recommendations.some((item) => item.matchingMethod === "ai-assisted");

  if (!aiFailed) {
    req.session.recommendationCache = { key, recommendations };
  }

  return recommendations;
}

async function getJobRecommendations(req, res) {
  try {
    const userId = req.session.userId;

    const { profile, resumeText } =
      await extractCandidateData(userId);

    const jobs = db.prepare(`
      SELECT
        jobs.id,
        jobs.title,
        jobs.company,
        jobs.location,
        jobs.employment_type,
        jobs.description,
        jobs.requirements,
        jobs.salary,
        jobs.category
      FROM jobs
      WHERE jobs.status = 'OPEN'
        AND (
          jobs.application_deadline IS NULL
          OR jobs.application_deadline >= date('now')
        )
        AND NOT EXISTS (
          SELECT 1
          FROM applications
          WHERE applications.job_id = jobs.id
            AND applications.user_id = ?
        )
      ORDER BY jobs.created_at DESC, jobs.id DESC
      LIMIT 50
    `).all(userId);

    if (jobs.length === 0) {
      return res.json({
        message: "No available jobs to recommend right now.",
        total: 0,
        recommendations: [],
      });
    }

    // Get AI-assisted recommendations.
    const recommendations = await getSessionRecommendations(
      req,
      jobs,
      profile,
      resumeText,
    );

    return res.json({
      message: "Job recommendations generated successfully.",
      total: recommendations.length,
      recommendations,
    });
  } catch (error) {
    console.error("Error generating job recommendations:", error);

    // Only errors with a status carry a message that is safe to show.
    return res.status(error.status || 500).json({
      message: error.status
        ? error.message
        : "Failed to generate job recommendations.",
    });
  }
}

module.exports = {
  getJobRecommendations,
};