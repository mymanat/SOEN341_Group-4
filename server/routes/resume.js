const express = require("express");
const multer = require("multer");
const requireAuth = require("../middleware/requireAuth");
const requireRole = require("../middleware/requireRole");
const {
  getResume,
  uploadResume,
  downloadResume,
  deleteResume,
  getResumeFeedback,
  requestResumeFeedback,
} = require("../controllers/resumeController");

const router = express.Router();
// Keep uploads in memory until the controller validates and stores them under a server-generated name.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});
const requireJobSeeker = requireRole("JOB_SEEKER");

// Convert Multer parsing/size failures into the API's usual JSON error response.
const handleUpload = (req, res, next) => {
  upload.single("resume")(req, res, (error) => {
    if (!error) return next();

    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return res.status(status).json({
      message: status === 413 ? "Resume must be 5 MB or smaller" : error.message,
    });
  });
};

// Every endpoint checks login first, then role; controllers use the session user as the owner.
router.get("/", requireAuth, requireJobSeeker, getResume);
router.post("/", requireAuth, requireJobSeeker, handleUpload, uploadResume);
router.get("/download", requireAuth, requireJobSeeker, downloadResume);
router.delete("/", requireAuth, requireJobSeeker, deleteResume);
router.get("/feedback", requireAuth, requireJobSeeker, getResumeFeedback);
router.post("/feedback", requireAuth, requireJobSeeker, requestResumeFeedback);

module.exports = router;