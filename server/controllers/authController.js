const db = require("../config/db.js");
const bcrypt = require("bcryptjs");

const register = async (req, res) => {
  try {
    let { firstName, lastName, userName, email, password, role } = req.body;

    // Check that fields are valid format
    if (
      typeof firstName !== "string" ||
      typeof lastName !== "string" ||
      typeof userName !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof role !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid input types",
      });
    }

    // check if any fields are empty
    if (!firstName || !lastName || !userName || !email || !password || !role) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    // Username validation
    if (userName.length < 3 || userName.length > 30) {
      return res.status(400).json({
        message: "Username must be between 3 and 30 characters",
      });
    }

    if (!/^[a-z0-9_]+$/.test(userName)) {
      return res.status(400).json({
        message: "Username contains invalid characters",
      });
    }

    // Email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: "Invalid email address",
      });
    }

    // Password validation
    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters",
      });
    }

    // Role validation
    const validRoles = ["JOB_SEEKER", "RECRUITER"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        message: "Invalid role",
      });
    }

    // check if email already exists
    const existingEmail = db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(email);

    if (existingEmail) {
      return res.status(400).json({
        message: "Email already exists",
      });
    }

    // check if user already exists
    const existingUser = db
      .prepare("SELECT * FROM profiles WHERE username = ?")
      .get(userName);

    if (existingUser) {
      return res.status(400).json({
        message: "Username already exists",
      });
    }

    // hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // insert the new user into the database
    db.transaction(() => {
      const result = db
        .prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
        .run(email, hashedPassword, role);

      console.log("result: ", result);

      const userId = result.lastInsertRowid;

      db.prepare(
        "INSERT INTO profiles (user_id, username, first_name, last_name) VALUES (?, ?, ?, ?)",
      ).run(userId, userName, firstName, lastName);

      return userId;
    })();

    res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const login = async (req, res) => {
  try {
    let { email, password } = req.body;

    // Check that fields are valid format
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({
        message: "Invalid input types",
      });
    }

    // Normalize
    email = email.trim().toLowerCase();

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    // check if user exists
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);

    if (!user) {
      return res.status(400).json({
        message: "Invalid email or password",
      });
    }

    // check if password is correct
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(400).json({
        message: "Invalid email or password",
      });
    }

    // Successful login
    req.session.regenerate((err) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Session regeneration error" });
      }

      req.session.userId = user.id;
      req.session.role = user.role;

      req.session.save((err) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ message: "Session save error" });
        }

        return res.status(200).json({
          message: "Login successful",
          user: {
            id: user.id,
            role: user.role,
          },
        });
      });
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Login error", error });
  }
};

const logout = (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({ message: "Unable to log out. Please try again." });
    }
    res.clearCookie("connect.sid", { path: "/" });
    return res.status(200).json({ message: "Logout successful" });
  });
};

const getOwnProfile = (req, res) => {
  const profile = db.prepare(`
    SELECT profiles.*, users.email, users.role, users.created_at
    FROM profiles
    JOIN users ON users.id = profiles.user_id
    WHERE profiles.user_id = ?
  `).get(req.session.userId);

  if (!profile) {
    return res.status(404).json({ message: "Profile not found" });
  }

  return res.status(200).json(profile);
};

const updateBoardVisibility = (req, res) => {
  const { user_id, candidate_board_visible } = req.body || {};
  if (req.session.role !== "JOB_SEEKER" || user_id !== req.session.userId) {
    return res.status(403).json({ message: "Sign in again as this job seeker to change board visibility." });
  }
  if (typeof candidate_board_visible !== "boolean") {
    return res.status(400).json({ message: "Choose whether to list this profile." });
  }
  const updated = db.prepare(
    "UPDATE profiles SET candidate_board_visible = ? WHERE user_id = ? RETURNING candidate_board_visible"
  ).get(Number(candidate_board_visible), req.session.userId);
  if (!updated) return res.status(404).json({ message: "Profile not found." });
  return res.json({ candidate_board_visible: Boolean(updated.candidate_board_visible) });
};

const updateProfile = (req, res) => {
  let { firstname, lastname, location, bio, skills, experience, education } =
    req.body;

  const userId = req.session.userId;

  // validate input types
  if (
    typeof firstname !== "string" ||
    typeof lastname !== "string" ||
    typeof location !== "string" ||
    typeof bio !== "string" ||
    typeof skills !== "string" ||
    typeof experience !== "string" ||
    typeof education !== "string"
  ) {
    return res.status(400).json({
      message: "Invalid input types",
    });
  }

  const visible = req.body.candidate_board_visible;
  if (visible !== undefined && (typeof visible !== "boolean" || req.session.role !== "JOB_SEEKER")) {
    return res.status(400).json({ message: "Invalid candidate board visibility setting" });
  }

  // normalize input
  firstname = firstname.trim();
  lastname = lastname.trim();
  location = location.trim().toLocaleLowerCase();
  bio = bio.trim();
  skills = skills.trim();
  experience = experience.trim();
  education = education.trim();

  // update profile in db
  db.prepare(
    `
        UPDATE profiles
        SET first_name = ?, last_name = ?, location = ?, bio = ?, skills = ?, experience = ?, education = ?,
            candidate_board_visible = COALESCE(?, candidate_board_visible)
        WHERE user_id = ?
    `,
  ).run(
    firstname,
    lastname,
    location,
    bio,
    skills,
    experience,
    education,
    visible === undefined ? null : Number(visible),
    userId,
  );

  return res.status(200).json({ message: "Profile updated successfully" });
};


const getProfile = (req, res) => {
  const { username } = req.params;

  try {
    const user = db
      .prepare(`
        SELECT *
        FROM profiles
        WHERE username = ?
      `)
      .get(username);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const isOwner = req.session.userId === user.user_id;

    return res.status(200).json({
      message: "Profile retrieved successfully",
      user: {
        username: user.username,
        isOwner,
        firstName: user.first_name,
        lastName: user.last_name,
        location: user.location,
        bio: user.bio,
        skills: user.skills,
        experience: user.experience,
        education: user.education,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Failed to retrieve profile",
    });
  }
};


module.exports = {
  register,
  login,
  logout,
  updateProfile,
  updateBoardVisibility,
  getProfile,
  getOwnProfile,
};
