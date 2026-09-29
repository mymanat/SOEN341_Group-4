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
- User Registration & Login

## Setup Instructions
Before running the project, install:
- Git
- Node.js LTS
- npm
- VS Code or another code editor

### 1. Clone the repository
git clone https://github.com/mymanat/SOEN341_Group-4.git\
cd SOEN341_Group-4

### 2. Switch to the Development branch
git checkout \
git pull origin dev

### 3. Install and set up the backend
cd server\
npm install\

### 4. Configure environment variables
cp .env.example .env\

### 5. Initialize the SQLite Database
npm run db:init\
This creates the local SQLite database and applies the database schema.\
The generated database file is stored locally and should not be committed to GitHub.

### 6. In a separate terminal, install and setup the frontend
cd client\
npm install\

### 7. Running the full application
#### Terminal 1 - Backend
cd server\
npm run dev

#### Terminal 2 - Frontend
cd client\
npm run dev

The backend runs on http://localhost:5000 and the frontend on http://localhost:5173. The SQLite database is a local file (server/database/careerconnect.db) created automatically by the first migration — no separate database server to install.

## Branching & Workflow
We use Gitflow: feature/* branches merge into dev via pull request (1 approval required) and dev merges into main right before a sprint deadline (2 approvals) once the sprint's features are working. See documentation/ for the full definition of ready, the definition of done and PR review process.

## AI logs
All AI-generated work is logged under AI_Log/<team-member-name>/, following the course's required log format (task, purpose, prompt/response, validation, decision, reflection). See that directory for full entries, including the AI-generated user stories and the links to them.

## GitHub Repository Link
https://github.com/mymanat/SOEN341_Group-4
