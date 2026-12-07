const express = require("express");

const requireAuth =
  require("../middleware/requireAuth");

const requireRole =
  require("../middleware/requireRole");

const {
  createCoverLetterController,
} = require("../controllers/coverLetterController");

function createGenerationLimiter(
  maxRequests = 5,
  windowMs = 60000,
) {
  const requests = new Map();

  return (req, res, next) => {
    const userId = req.session.userId;
    const now = Date.now();

    // Remove expired entries.
    for (const [id, timestamps] of requests) {
      const recent = timestamps.filter(
        (time) => now - time < windowMs,
      );

      if (recent.length === 0) {
        requests.delete(id);
      } else {
        requests.set(id, recent);
      }
    }

    const timestamps = requests.get(userId) || [];

    if (timestamps.length >= maxRequests) {
      const retryAfter = Math.ceil(
        (timestamps[0] + windowMs - now) / 1000,
      );

      res.set("Retry-After", String(retryAfter));

      return res.status(429).json({
        message:
          "Too many generation requests. Please wait before trying again.",
      });
    }

    timestamps.push(now);
    requests.set(userId, timestamps);

    next();
  };
}

function createCoverLetterRouter(options = {}) {
  const router = express.Router();

  const {
    generateLetter,
    getLetter,
    updateLetter,
  } = createCoverLetterController(options);

  const requireJobSeeker =
    requireRole("JOB_SEEKER");

  const rateLimit = createGenerationLimiter();

  router.post(
    "/:id/cover-letter/generate",
    requireAuth,
    requireJobSeeker,
    rateLimit,
    generateLetter,
  );

  router.get(
    "/:id/cover-letter",
    requireAuth,
    requireJobSeeker,
    getLetter,
  );

  router.patch(
    "/:id/cover-letter",
    requireAuth,
    requireJobSeeker,
    updateLetter,
  );

  return router;
}

module.exports = createCoverLetterRouter;