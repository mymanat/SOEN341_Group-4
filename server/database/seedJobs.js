const bcrypt = require("bcryptjs");
const db = require("../config/db");
require("dotenv").config();

// Sample recruiter that owns the seeded job postings
const recruiter = {
  email: "recruiter@careerconnect.dev",
  username: "sample_recruiter",
  firstName: "Sample",
  lastName: "Recruiter"
};

// Sample job postings (days_ago controls the posting date)
const jobs = [
  {
    title: "Junior Software Developer",
    company: "Maple Tech Solutions",
    location: "Montreal, QC",
    employment_type: "Full-time",
    category: "Software Engineering",
    salary: "$65,000 - $75,000",
    description: "Join our product team to build and maintain web applications used by thousands of customers across Canada. You will work closely with senior developers on new features, code reviews, and bug fixes.",
    requirements: "Degree in Computer Science or related field. Experience with JavaScript and a modern framework such as React. Familiarity with Git and REST APIs.",
    status: "OPEN",
    days_ago: 1
  },
  {
    title: "Frontend Developer Intern",
    company: "Pixel Forge Studio",
    location: "Montreal, QC",
    employment_type: "Internship",
    category: "Software Engineering",
    salary: "$24/hour",
    description: "Four-month internship building responsive user interfaces with React. Interns ship real features and present their work at the end of the term.",
    requirements: "Currently enrolled in a Software or Computer Engineering program. Knowledge of HTML, CSS, and JavaScript.",
    status: "OPEN",
    days_ago: 2
  },
  {
    title: "Backend Engineer (Node.js)",
    company: "Northwind Cloud",
    location: "Toronto, ON",
    employment_type: "Full-time",
    category: "Software Engineering",
    salary: "$95,000 - $115,000",
    description: "Design and scale the APIs behind our cloud platform. You will own services end to end, from database design to monitoring in production.",
    requirements: "3+ years of experience with Node.js and Express. Strong SQL skills. Experience with cloud providers is an asset.",
    status: "OPEN",
    days_ago: 3
  },
  {
    title: "Data Analyst",
    company: "Laurentian Insights",
    location: "Montreal, QC",
    employment_type: "Full-time",
    category: "Data Science",
    salary: "$70,000 - $82,000",
    description: "Turn business data into clear reports and dashboards for our operations team. You will clean datasets, define metrics, and present findings to stakeholders.",
    requirements: "Strong SQL and Excel skills. Experience with Python or R and a visualization tool such as Power BI or Tableau.",
    status: "OPEN",
    days_ago: 4
  },
  {
    title: "Machine Learning Engineer",
    company: "Aurora AI Labs",
    location: "Remote",
    employment_type: "Full-time",
    category: "Data Science",
    salary: "$110,000 - $135,000",
    description: "Build, train, and deploy machine learning models that power our recommendation engine. Collaborate with data scientists to bring research into production.",
    requirements: "Experience with Python, PyTorch or TensorFlow, and deploying models to production. Graduate degree is an asset.",
    status: "OPEN",
    days_ago: 5
  },
  {
    title: "UX/UI Designer",
    company: "Pixel Forge Studio",
    location: "Vancouver, BC",
    employment_type: "Contract",
    category: "Design",
    salary: "$45 - $55/hour",
    description: "Six-month contract to redesign our mobile booking experience. You will run user research, create wireframes, and deliver high-fidelity prototypes.",
    requirements: "Portfolio showing mobile design work. Proficiency in Figma. Experience running usability tests.",
    status: "OPEN",
    days_ago: 6
  },
  {
    title: "Digital Marketing Coordinator",
    company: "Brightpath Media",
    location: "Toronto, ON",
    employment_type: "Part-time",
    category: "Marketing",
    salary: "$28/hour",
    description: "Plan and run social media and email campaigns for our clients. Track campaign performance and suggest improvements each month.",
    requirements: "Experience with social media platforms and email marketing tools. Excellent written communication in English; French is an asset.",
    status: "OPEN",
    days_ago: 7
  },
  {
    title: "IT Support Technician",
    company: "Concordia Systems Group",
    location: "Montreal, QC",
    employment_type: "Part-time",
    category: "IT Support",
    salary: "$22/hour",
    description: "Help employees solve hardware, software, and network issues. Set up new workstations and keep our inventory up to date.",
    requirements: "Basic knowledge of Windows, macOS, and networking. Customer service mindset. Bilingual (English and French).",
    status: "OPEN",
    days_ago: 8
  },
  {
    title: "QA Automation Tester",
    company: "Northwind Cloud",
    location: "Remote",
    employment_type: "Contract",
    category: "Software Engineering",
    salary: "$50/hour",
    description: "Write and maintain automated end-to-end tests for our web platform. Work with developers to catch regressions before release.",
    requirements: "Experience with test automation tools such as Playwright, Cypress, or Selenium. Familiarity with CI pipelines.",
    status: "OPEN",
    days_ago: 9
  },
  {
    title: "Business Analyst",
    company: "Laurentian Insights",
    location: "Ottawa, ON",
    employment_type: "Full-time",
    category: "Business",
    salary: "$75,000 - $88,000",
    description: "Gather requirements from stakeholders and translate them into clear specifications for the development team.",
    requirements: "Experience writing user stories and acceptance criteria. Strong communication and documentation skills.",
    status: "OPEN",
    days_ago: 10
  },
  {
    title: "Data Engineering Intern",
    company: "Aurora AI Labs",
    location: "Montreal, QC",
    employment_type: "Internship",
    category: "Data Science",
    salary: "$26/hour",
    description: "Help build data pipelines that feed our analytics platform. Learn how production data systems are designed and monitored.",
    requirements: "Currently enrolled in a Computer Science or Engineering program. Knowledge of Python and SQL.",
    status: "OPEN",
    days_ago: 11
  },
  {
    title: "Product Designer",
    company: "Maple Tech Solutions",
    location: "Montreal, QC",
    employment_type: "Full-time",
    category: "Design",
    salary: "$80,000 - $92,000",
    description: "Own the design of new product features from discovery to launch, working closely with product managers and engineers.",
    requirements: "3+ years of product design experience. Strong portfolio. Experience with design systems.",
    status: "OPEN",
    days_ago: 12
  },
  // Closed posting: must never appear in search results
  {
    title: "Senior Software Engineer",
    company: "Maple Tech Solutions",
    location: "Montreal, QC",
    employment_type: "Full-time",
    category: "Software Engineering",
    salary: "$120,000 - $140,000",
    description: "This position has been filled and is no longer accepting applications.",
    requirements: "7+ years of software development experience.",
    status: "CLOSED",
    days_ago: 30
  }
];

function getOrCreateRecruiter() {
  const existing = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(recruiter.email);

  if (existing) {
    return existing.id;
  }

  const demoPassword = process.env.DEMO_RECRUITER_PASSWORD;

  if (!demoPassword) {
    throw new Error("DEMO_RECRUITER_PASSWORD is required to seed a new recruiter");
  }

  const hashedPassword = bcrypt.hashSync(demoPassword, 10);

  return db.transaction(() => {
    const result = db
      .prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)")
      .run(recruiter.email, hashedPassword, "RECRUITER");

    const userId = result.lastInsertRowid;

    db.prepare(
      "INSERT INTO profiles (user_id, username, first_name, last_name) VALUES (?, ?, ?, ?)"
    ).run(userId, recruiter.username, recruiter.firstName, recruiter.lastName);

    return userId;
  })();
}

const recruiterId = getOrCreateRecruiter();

// Only seed once, so running the script again does not duplicate jobs
const { count } = db
  .prepare("SELECT COUNT(*) AS count FROM jobs WHERE recruiter_id = ?")
  .get(recruiterId);

if (count > 0) {
  console.log(`Sample jobs already exist (${count}). Nothing to do.`);
} else {
  const insertJob = db.prepare(`
    INSERT INTO jobs (
      recruiter_id, title, company, location, employment_type,
      description, requirements, salary, category, status, created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))
  `);

  db.transaction(() => {
    for (const job of jobs) {
      insertJob.run(
        recruiterId,
        job.title,
        job.company,
        job.location,
        job.employment_type,
        job.description,
        job.requirements,
        job.salary,
        job.category,
        job.status,
        `-${job.days_ago} days`
      );
    }
  })();

  console.log(`Inserted ${jobs.length} sample jobs.`);
}

db.close();
