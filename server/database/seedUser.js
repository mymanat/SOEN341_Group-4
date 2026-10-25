const db = require("../config/db.js");
const bcrypt = require("bcryptjs");

async function seed() {
  const email = "demo@example.com";
  const password = "password123";
  const role = "JOB_SEEKER";
  const username = "demouser";
  const firstName = "Alex";
  const lastName = "Smith";
  const location = "Montreal, QC";
  const bio = "Full-stack developer passionate about building accessible web apps.";
  const skills = "JavaScript, React, Node.js, Express, SQLite, Git";

  // 1. Check if user already exists
  const existing = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (existing) {
    console.log("User already exists with email:", email);
    return;
  }

  // 2. Hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  // 3. Insert user and profile in a transaction
  const insertTransaction = db.transaction(() => {
    const userResult = db
      .prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
      .run(email, hashedPassword, role);

    const userId = userResult.lastInsertRowid;

    db.prepare(
      `INSERT INTO profiles (user_id, username, first_name, last_name, location, bio, skills)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(userId, username, firstName, lastName, location, bio, skills);

    return userId;
  });

  const newUserId = insertTransaction();
  console.log(`Successfully seeded user with ID: ${newUserId} and username: '${username}'`);
}

seed().catch(console.error);