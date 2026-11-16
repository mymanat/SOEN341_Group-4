const express = require("express");
const requireAuth = require("../middleware/requireAuth");

const {
  applyToJob,
  withdrawApplication,
  getMyApplications,
  getApplicationAnalytics,
  getApplicationDetails,
  updateSeekerStatus,
} = require("../controllers/applicationController");

const router = express.Router();

router.post("/jobs/:id/apply", requireAuth, applyToJob);
router.delete("/jobs/:id/apply", requireAuth, withdrawApplication);

router.get("/applications/me", requireAuth, getMyApplications);
router.get(
  "/applications/me/analytics",
  requireAuth,
  getApplicationAnalytics
);

router.patch("/applications/:id/seeker-status", requireAuth, updateSeekerStatus);
router.get("/applications/:id", requireAuth, getApplicationDetails);

module.exports = router;
