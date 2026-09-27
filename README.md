# CareerConnect
CareerConnect is a web-based platform that helps job seekers manage their job search and helps recruiters post and track applicants. The platform aims
to centralize job-search activities and help users stay organized throughout their career development
journey.

## Problem
Job seekers typically juggle their search across scattered tools — spreadsheets, email threads, and multiple job boards — with no single place to track where they've applied, what stage each application is in, or when a deadline is coming up.

## Solution
CareerConnect centralizes the job-search workflow for both sides of the market: job seekers can build a profile, upload a resume, search and save postings, submit applications, and track status (Applied, Interview, Offered, Rejected) from one dashboard with deadline reminders. Recruiters can create and manage job postings and review applicants against those postings. An AI-assisted feature (resume feedback / job-matching) helps job seekers improve their applications and find better-fit roles.

## Team members
- Mymanat Mohammed
- Luciano Lomelin Montalvo
- David Raj Chinnam
- Himesh Premalal
- Louis Racine
- Ethan Rahal
- Hichem Sehabi

## Tech Stack
Frontend: React (Vite)\
Backend: Node.js + Express\
Database: SQLite, accessed via Prisma ORM (SQLite chosen for the team's existing SQL familiarity and the relational structure of the data: users, resumes, job postings, and applications reference one another directly)\
Version control: Git + GitHub, Gitflow branching (main, dev, feature/*)

## Features
- User registration, authentication, and profile management.
- Resume upload and management.
- Job posting management for recruiters.
- Job search and filtering capabilities.
- Job application submission.
- Application status tracking (Applied, Interview, Offered, Rejected).
- Application history dashboard.
- Notifications and reminders for application deadlines.
- Saved jobs and favourites.
- AI-assisted resume feedback or job matching suggestions (optional advanced feature).
- Teams are encouraged to design creative and meaningful AI-based functionality that enhances the application.

## Implemented in Sprint 1
- User Registration / Login
- Resume Upload

## Repository structure
SOEN341_GROUP-4/\
  client/             #React app (Vite)\
  server/             #Node/Express API\
    config/\
    controllers/\
    database/         #schema.sql + initDB.js (SQLite setup); careerconnect.db is generated locally, not committed\
    middleware/\
    routes/\
    server.js\
  documentation/       #Sprint plans, meeting minutes\
  sprint deliverables/ #Per-sprint submission documents\
  AI_Log/              #One subdirectory per team member, AI usage logs per sprint

## Setup Instructions
Prerequisites: Node (LTS), Git, npm

### Clone the repository
git clone <your-repo-url>\
cd SOEN341_GROUP-4

### Install and set up the backend
cd server\
npm install\
cp .env.example .env\
node database/initDB.js   #creates careerconnect.db and applies schema.sql (safe to re-run — checks if tables already exist)\
npm run dev               

### In a separate terminal, install and run the frontend
cd client\
npm install\
npm run dev

The backend runs on http://localhost:server-port and the frontend on http://localhost:client-port. The SQLite database is a local file (server/database/careerconnect.db) created automatically by the first migration — no separate database server to install.

## Environment Variables
DATABASE_URL="file:./.dbcareerconnect"\
PORT=5000

## Branching & Workflow
We use Gitflow: feature/* branches merge into dev via pull request (1 approval required) and dev merges into main right before a sprint deadline (2 approvals) once the sprint's features are working. See documentation/ for the full definition of ready, the definition of done and PR review process.

## AI logs
All AI-generated work is logged under AI_Log/<team-member-name>/, following the course's required log format (task, purpose, prompt/response, validation, decision, reflection). See that directory for full entries, including the AI-generated user stories and the links to them.

## GitHub Repository Link
https://github.com/mymanat/SOEN341_Group-4
