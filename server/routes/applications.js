const express = require("express");
const requireAuth = require("../middleware/requireAuth");

const {
  applyToJob,
  getMyApplications,
  getApplicationDetails
} = require("../controllers/applicationController");

const router = express.Router();

router.post("/jobs/:id/apply", requireAuth, applyToJob);

router.get("/applications/me", requireAuth, getMyApplications);

router.get("/applications/:id", requireAuth, getApplicationDetails);

module.exports = router;
