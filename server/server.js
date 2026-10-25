require("dotenv").config();

const express = require("express");
const authRoutes = require("./routes/auth");
const jobsRoutes = require("./routes/jobs");

const applicationRoutes = require("./routes/applications");

const cors = require("cors");
const session = require("express-session");

require("dotenv").config();

const PORT = 3000;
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
app.use("/api/jobs", jobsRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "CareerConnect API running",
  });
});

const server = app.listen(PORT, () => {
  console.log(`Listening on port ${PORT}.`);
});

app.use("/api", applicationRoutes);

module.exports = server;
