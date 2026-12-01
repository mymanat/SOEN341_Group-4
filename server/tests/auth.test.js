
import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import express from "express";
import session from "express-session";
import request from "supertest";
import { createRequire } from "node:module";
import bcrypt from "bcryptjs";

const require = createRequire(import.meta.url);
const db = require("../config/db");
const authRoutes = require("../routes/auth");

const app = express();

app.use(express.json());

app.use(
  session({
    secret: "test-session-secret",
    resave: false,
    saveUninitialized: false,
  }),
);

app.use("/api/auth", authRoutes);

beforeAll(() => {
  db.exec(
    readFileSync(
      new URL("../database/schema.sql", import.meta.url),
      "utf8",
    ),
  );
});

const testUser = {
  firstName: "Test",
  lastName: "Seeker",
  userName: "testseeker",
  email: "testseeker@test.com",
  password: "CareerTest#2026",
  role: "JOB_SEEKER",
};

describe("User registration", () => {
  it("registers a new job seeker successfully", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send(testUser)
      .expect(201);

    expect(response.body.message).toBe("User registered successfully");

    const user = db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(testUser.email);

    const profile = db
      .prepare("SELECT * FROM profiles WHERE username = ?")
      .get(testUser.userName);

    expect(user).toBeDefined();
    expect(user.role).toBe("JOB_SEEKER");
    expect(user.password).not.toBe(testUser.password);
    expect(await bcrypt.compare(testUser.password, user.password)).toBe(true);

    expect(profile.first_name).toBe("Test");
    expect(profile.last_name).toBe("Seeker");
  });

  it("rejects missing registration fields", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ ...testUser, email: "" })
      .expect(400);
  });

  it("rejects an invalid email", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ ...testUser, email: "invalid-email" })
      .expect(400);
  });

  it("rejects a username shorter than 3 characters", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ ...testUser, userName: "ab" })
      .expect(400);
  });

  it("rejects a username containing invalid characters", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ ...testUser, userName: "test user" })
      .expect(400);
  });

  it("rejects a password shorter than 8 characters", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ ...testUser, password: "short" })
      .expect(400);
  });

  it("rejects an invalid role", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ ...testUser, role: "ADMIN" })
      .expect(400);
  });

  it("rejects an already registered email", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ ...testUser, userName: "anotheruser" })
      .expect(400);
  });

  it("rejects an already registered username", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ ...testUser, email: "another@test.com" })
      .expect(400);
  });
});

describe("User login and logout", () => {
  it("logs in successfully and creates an authenticated session", async () => {
    const agent = request.agent(app);

    const response = await agent
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: testUser.password,
      })
      .expect(200);

    expect(response.body.message).toBe("Login successful");
    expect(response.body.user.role).toBe("JOB_SEEKER");

    await agent.get("/api/auth/profile").expect(200);
  });

  it("rejects an incorrect password", async () => {
    await request(app)
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: "WrongPassword123",
      })
      .expect(400);
  });

  it("rejects an unknown email", async () => {
    await request(app)
      .post("/api/auth/login")
      .send({
        email: "unknown@test.com",
        password: testUser.password,
      })
      .expect(400);
  });

  it("logs out and prevents further authenticated requests", async () => {
    const agent = request.agent(app);

    await agent
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: testUser.password,
      })
      .expect(200);

    await agent
      .post("/api/auth/logout")
      .expect(200);

    await agent
      .get("/api/auth/profile")
      .expect(401);
  });

  it("rejects access to a profile when not logged in", async () => {
    await request(app)
      .get("/api/auth/profile")
      .expect(401);
  });
});

describe("Profile management", () => {
  it("retrieves the authenticated user's profile", async () => {
    const agent = request.agent(app);

    await agent
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: testUser.password,
      })
      .expect(200);

    const response = await agent
      .get("/api/auth/profile")
      .expect(200);

    expect(response.body).toMatchObject({
      username: testUser.userName,
      first_name: "Test",
      last_name: "Seeker",
      email: testUser.email,
      role: "JOB_SEEKER",
    });
  });

  it("updates profile information successfully", async () => {
    const agent = request.agent(app);

    await agent
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: testUser.password,
      })
      .expect(200);

    await agent
      .put("/api/auth/profile")
      .send({
        firstname: "Updated",
        lastname: "Seeker",
        location: "Montreal",
        bio: "Testing profile updates",
        skills: "Python, Java",
        experience: "Student",
        education: "University",
      })
      .expect(200);

    const response = await agent
      .get("/api/auth/profile")
      .expect(200);

    expect(response.body).toMatchObject({
      first_name: "Updated",
      last_name: "Seeker",
      location: "montreal",
      bio: "Testing profile updates",
      skills: "Python, Java",
      experience: "Student",
      education: "University",
    });
  });

  it("rejects profile updates when not authenticated", async () => {
    await request(app)
      .put("/api/auth/profile")
      .send({
        firstname: "Updated",
        lastname: "Seeker",
        location: "",
        bio: "",
        skills: "",
        experience: "",
        education: "",
      })
      .expect(401);
  });

  it("rejects profile updates with invalid field types", async () => {
    const agent = request.agent(app);

    await agent
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: testUser.password,
      })
      .expect(200);

    await agent
      .put("/api/auth/profile")
      .send({
        firstname: 123,
        lastname: "Seeker",
        location: "",
        bio: "",
        skills: "",
        experience: "",
        education: "",
      })
      .expect(400);
  });
});


describe("Profile lookup by username", () => {
  it("retrieves the user's own profile and identifies ownership", async () => {
    const agent = request.agent(app);

    await agent
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: testUser.password,
      })
      .expect(200);

    const response = await agent
      .get(`/api/auth/user/${testUser.userName}`)
      .expect(200);

    expect(response.body.message).toBe("Profile retrieved successfully");
    expect(response.body.user).toMatchObject({
      username: testUser.userName,
      isOwner: true,
      firstName: "Updated",
      lastName: "Seeker",
    });
  });

  it("retrieves another user's profile without identifying ownership", async () => {
    const anotherUser = {
      firstName: "Another",
      lastName: "User",
      userName: "anotheruser",
      email: "anotheruser@test.com",
      password: "AnotherTest#2026",
      role: "JOB_SEEKER",
    };

    await request(app)
      .post("/api/auth/register")
      .send(anotherUser)
      .expect(201);

    const agent = request.agent(app);

    await agent
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: testUser.password,
      })
      .expect(200);

    const response = await agent
      .get(`/api/auth/user/${anotherUser.userName}`)
      .expect(200);

    expect(response.body.user).toMatchObject({
      username: anotherUser.userName,
      isOwner: false,
      firstName: "Another",
      lastName: "User",
    });
  });

  it("returns 404 when the requested username does not exist", async () => {
    const agent = request.agent(app);

    await agent
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: testUser.password,
      })
      .expect(200);

    await agent
      .get("/api/auth/user/nonexistentuser")
      .expect(404);
  });

  it("rejects profile lookup when the user is not authenticated", async () => {
    await request(app)
      .get("/api/auth/user/testseeker")
      .expect(401);
  });
});

