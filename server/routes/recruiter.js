const express = require("express");
const requireAuth = require("../middleware/requireAuth");
const requireRecruiter = require("../middleware/requireRecruiter");
const { getMyJobs } = require("../controllers/recruiterController");

const router = express.Router();

router.use(requireAuth, requireRecruiter);
router.get("/jobs", getMyJobs);

module.exports = router;
