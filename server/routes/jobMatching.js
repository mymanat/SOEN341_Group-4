const express = require("express");
const router = express.Router();

const requireAuth = require("../middleware/requireAuth");
const requireRole = require("../middleware/requireRole");

const {
  getJobRecommendations,
} = require("../controllers/jobMatchingController");

// Only authenticated job seekers can access recommendations.
router.get(
  "/recommendations",
  requireAuth,
  requireRole("JOB_SEEKER"),
  getJobRecommendations,
);

module.exports = router;