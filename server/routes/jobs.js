const express = require("express");
const router = express.Router();
const requireAuth = require("../middleware/requireAuth");

const {
  getJobs,
  getJobById
} = require("../controllers/jobsController");
const { getStats, recordView } = require("../controllers/jobStatsController");

router.get("/", getJobs);

router.get("/:id", getJobById);

// US-16: job posting statistics
router.get("/:id/stats", getStats);
router.post("/:id/view", requireAuth, recordView);

module.exports = router;
