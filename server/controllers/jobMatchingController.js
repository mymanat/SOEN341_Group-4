const db = require("../config/db");

const {
  extractCandidateData,
  generateAiRecommendations,
} = require("../services/jobMatchingService");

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

    // Generate AI-assisted recommendations.
    const recommendations = await generateAiRecommendations(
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

    return res.status(error.status || 500).json({
      message:
        error.message || "Failed to generate job recommendations.",
    });
  }
}

module.exports = {
  getJobRecommendations,
};