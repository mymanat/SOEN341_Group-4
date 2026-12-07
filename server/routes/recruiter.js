const express = require("express");

const requireAuth = require("../middleware/requireAuth");
const requireRecruiter = require("../middleware/requireRecruiter");

const { getMyJobs, getMyJob, getMyApplications, createJob, updateJob, updateJobStatus } =
  require("../controllers/recruiterController");

const { updateApplicationStatus } =
  require("../controllers/recruiterApplicationStatusController");

const { updateJobDeadline } =
  require("../controllers/recruiterDeadlineController");

<<<<<<< HEAD
=======
const { listCandidates } = require("../controllers/candidateController");

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
const router = express.Router();

// All routes require an authenticated recruiter
router.use(requireAuth, requireRecruiter);

<<<<<<< HEAD
=======
router.get("/candidates", listCandidates);

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
// Retrieve recruiter's job postings
router.get("/jobs", getMyJobs);

// Publish a new open posting
router.post("/jobs", createJob);

// Load and edit a posting owned by the authenticated recruiter
router.get("/jobs/:id", getMyJob);
router.put("/jobs/:id", updateJob);

// Close a posting owned by the authenticated recruiter
router.patch("/jobs/:id/status", updateJobStatus);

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
