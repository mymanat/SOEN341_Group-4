const express = require("express");
const requireAuth = require("../middleware/requireAuth.js");
const {
  register,
  login,
  logout,
  updateProfile,
  updateBoardVisibility,
  getProfile,
  getOwnProfile,
} = require("../controllers/authController");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);

router.get("/profile", requireAuth, getOwnProfile);
router.put("/profile", requireAuth, updateProfile);
router.patch("/profile/board-visibility", requireAuth, updateBoardVisibility);

router.get("/user/:username", requireAuth, getProfile);

module.exports = router;
