const db = require("../config/db");

const {
  generateCoverLetter,
} = require("../services/coverLetterService");

function getJobId(req) {
  const jobId = Number(req.params.id);

  return Number.isSafeInteger(jobId) && jobId > 0
    ? jobId
    : null;
}

function findDraft(userId, jobId) {
  return db.prepare(`
    SELECT
      id,
      job_id AS jobId,
      resume_id AS resumeId,
      generated_text AS generatedText,
      draft_text AS coverLetter,
      used_resume AS usedResume,
      model,
      created_at AS createdAt,
      updated_at AS updatedAt
    FROM cover_letters
    WHERE user_id = ? AND job_id = ?
  `).get(userId, jobId);
}

function createCoverLetterController(
  { generate = generateCoverLetter } = {},
) {
  const generateLetter = async (req, res) => {
    const userId = req.session.userId;
    const jobId = getJobId(req);
    const { includeResume = false } = req.body || {};

    if (!jobId) {
      return res.status(400).json({
        message: "Invalid job ID.",
      });
    }

    if (typeof includeResume !== "boolean") {
      return res.status(400).json({
        message: "includeResume must be a boolean.",
      });
    }

    try {
      // 1. Retrieve the selected job posting.

      const job = db.prepare(`
        SELECT *
        FROM jobs
        WHERE id = ? AND status = 'OPEN'
      `).get(jobId);

      if (!job) {
        return res.status(404).json({
          message: "Job posting not found or closed.",
        });
      }

      // 2. Retrieve the job seeker's profile.

      const profile = db.prepare(`
        SELECT
          first_name,
          last_name,
          bio,
          skills,
          experience,
          education
        FROM profiles
        WHERE user_id = ?
      `).get(userId);

      // 3. Optionally retrieve their uploaded resume.

      const resume = includeResume
        ? db.prepare(`
            SELECT *
            FROM resumes
            WHERE user_id = ?
          `).get(userId)
        : null;

      if (includeResume && !resume) {
        return res.status(400).json({
          message:
            "No resume found. Generate using your profile instead.",
        });
      }

      // 4. Generate the personalized cover letter.

      const result = await generate({
        job,
        profile: profile || {},
        resume,
      });

      console.log("Generation result:", {
        model: result?.model,
        usedResume: result?.usedResume,
        letterLength: result?.coverLetter?.length,
      });

      // 5. Verify that the data is still valid after the AI call.

      const activeJob = db.prepare(`
        SELECT id FROM jobs
        WHERE id = ? AND status = 'OPEN'
      `).get(jobId);

      if (!activeJob) {
        return res.status(409).json({
          message: "The job is no longer available.",
        });
      }

      if (resume) {
        const currentResume = db.prepare(`
          SELECT id
          FROM resumes
          WHERE id = ?
            AND user_id = ?
            AND stored_filename = ?
        `).get(
          resume.id,
          userId,
          resume.stored_filename,
        );

        if (!currentResume) {
          return res.status(409).json({
            message:
              "Your resume changed during generation. Please try again.",
          });
        }
      }

      // 6. Save or replace the draft.

      db.prepare(`
        INSERT INTO cover_letters (
          user_id,
          job_id,
          resume_id,
          generated_text,
          draft_text,
          used_resume,
          model
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)

        ON CONFLICT(user_id, job_id)
        DO UPDATE SET
          resume_id = excluded.resume_id,
          generated_text = excluded.generated_text,
          draft_text = excluded.draft_text,
          used_resume = excluded.used_resume,
          model = excluded.model,
          updated_at = CURRENT_TIMESTAMP
      `).run(
        userId,
        jobId,
        resume?.id ?? null,
        result.coverLetter,
        result.coverLetter,
        result.usedResume ? 1 : 0,
        result.model,
      );

      return res.status(200).json(
        findDraft(userId, jobId),
      );
    } catch (error) {
  console.error("Cover letter generation error:", error);

  const status = [
    400, 422, 502, 503, 504,
  ].includes(error.status)
    ? error.status
    : 500;

  return res.status(status).json({
    message: status === 500
      ? "Failed to generate cover letter."
      : error.message,
  });
}
  };

  const getLetter = (req, res) => {
    const jobId = getJobId(req);
    const userId = req.session.userId;

    if (!jobId) {
      return res.status(400).json({
        message: "Invalid job ID.",
      });
    }

    try {
      const draft = findDraft(userId, jobId);

      if (!draft) {
        return res.status(404).json({
          message: "No saved cover letter found.",
        });
      }

      return res.status(200).json(draft);
    } catch {
      return res.status(500).json({
        message: "Failed to retrieve cover letter.",
      });
    }
  };

  const updateLetter = (req, res) => {
    const jobId = getJobId(req);
    const userId = req.session.userId;
    const coverLetter = req.body?.coverLetter;

    if (!jobId) {
      return res.status(400).json({
        message: "Invalid job ID.",
      });
    }

    if (
      typeof coverLetter !== "string" ||
      !coverLetter.trim() ||
      coverLetter.length > 2000
    ) {
      return res.status(400).json({
        message:
          "Cover letter must contain 1 to 2000 characters.",
      });
    }

    try {
      const result = db.prepare(`
        UPDATE cover_letters
        SET
          draft_text = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ? AND job_id = ?
      `).run(
        coverLetter.trim(),
        userId,
        jobId,
      );

      if (result.changes === 0) {
        return res.status(404).json({
          message: "No saved cover letter found.",
        });
      }

      return res.status(200).json(
        findDraft(userId, jobId),
      );
    } catch {
      return res.status(500).json({
        message: "Failed to save cover letter.",
      });
    }
  };

  return {
    generateLetter,
    getLetter,
    updateLetter,
  };
}

module.exports = {
  createCoverLetterController,
};