const db = require("../config/db.js");
const bcrypt = require("bcryptjs");

const register = async (req, res) => {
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

  // Normalize
  firstName = firstName.trim();
  lastName = lastName.trim();
  userName = userName.trim();
  email = email.trim();

  // Lowercase username and email
  userName = userName.toLowerCase();
  email = email.toLowerCase();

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
  const createUser = db.transaction(() => {
    const result = db
      .prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
      .run(email, hashedPassword, role);

    const userId = result.lastInsertRowid;

    db.prepare(
      "INSERT INTO profiles (user_id, username, first_name, last_name) VALUES (?, ?, ?)",
    ).run(userId, userName, firstName, lastName);

    return userId;
  });

  res.status(201).json({ message: "User registered successfully" });
};

module.exports = { register };
