const express = require("express");
const requireAuth = require("../middleware/requireAuth.js");
const {
  register,
  login,
  updateProfile,
  getProfile,
  getOwnProfile,
} = require("../controllers/authController");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);

router.get("/profile", requireAuth, getOwnProfile);
router.put("/profile", requireAuth, updateProfile);

router.get("/user/:username", requireAuth, getProfile);

module.exports = router;
