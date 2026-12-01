require("dotenv").config();
require("./database/initDB");

const notificationRoutes = require("./routes/notifications");

const express = require("express");
const authRoutes = require("./routes/auth");
const jobsRoutes = require("./routes/jobs");
const jobMatchingRoutes = require("./routes/jobMatching");

const applicationRoutes = require("./routes/applications");
const recruiterRoutes = require("./routes/recruiter");
const resumeRoutes = require("./routes/resume");

const createCoverLetterRouter =
  require("./routes/coverLetters");

const cors = require("cors");
const session = require("express-session");

require("dotenv").config();

const PORT = process.env.PORT || 3000;
const app = express();

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
  }),
);

app.use(cors());

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobMatchingRoutes);
app.use("/api/jobs", jobsRoutes);
app.use(
  "/api/jobs",
  createCoverLetterRouter(),
);
app.use("/api", applicationRoutes);
app.use("/api/recruiter", recruiterRoutes);
// Resume endpoints share the app session middleware.
app.use("/api/resume", resumeRoutes);
app.use("/api/notifications", notificationRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "CareerConnect API running",
  });
});

const server = app.listen(PORT, () => {
  console.log(`Listening on port ${PORT}.`);
});

module.exports = server;
