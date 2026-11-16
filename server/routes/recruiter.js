const express = require("express");

const requireAuth = require("../middleware/requireAuth");
const requireRecruiter = require("../middleware/requireRecruiter");

const { getMyJobs, getMyApplications, createJob } =
  require("../controllers/recruiterController");

const { updateApplicationStatus } =
  require("../controllers/recruiterApplicationStatusController");

const { updateJobDeadline } =
  require("../controllers/recruiterDeadlineController");

const router = express.Router();

// All routes require an authenticated recruiter
router.use(requireAuth, requireRecruiter);

// Retrieve recruiter's job postings
router.get("/jobs", getMyJobs);

// Publish a new open posting
router.post("/jobs", createJob);

// Applications received for this recruiter's postings
router.get("/applications", getMyApplications);

// Update application status and interview schedule
router.patch(
  "/applications/:id/status",
  updateApplicationStatus
);

// Update job application deadline
router.patch(
  "/jobs/:id/deadline",
  updateJobDeadline
);

module.exports = router;
