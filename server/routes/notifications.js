const express = require("express");
const requireAuth = require("../middleware/requireAuth");
const controller = require("../controllers/notificationController");

const router = express.Router();
router.use(requireAuth);

router.get("/", controller.listNotifications);
router.get("/unread-count", controller.getUnreadCount);
router.patch("/read-all", controller.markAllNotificationsRead);
router.patch("/:id/read", controller.markNotificationRead);

router.get("/saved-jobs", controller.listSavedJobs);
router.post("/saved-jobs/:jobId", controller.saveJob);
router.delete("/saved-jobs/:jobId", controller.unsaveJob);
router.patch("/saved-jobs/:jobId/favorite", controller.setJobFavorite);

module.exports = router;
