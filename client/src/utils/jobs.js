// Filter options (must match the values stored in the jobs table)
export const CATEGORIES = [
  "Software Engineering",
  "Data Science",
  "Design",
  "Marketing",
  "IT Support",
  "Business",
];

export const EMPLOYMENT_TYPES = [
  "Full-time",
  "Part-time",
  "Internship",
  "Contract",
];

export const APPLICATION_STATUSES = [
  "Opened",
  "Applied",
  "Under Review",
  "Interview",
  "Offered",
  "Rejected",
];

// Statuses a job seeker can assign to their own application tracking.
export const SEEKER_APPLICATION_STATUSES = APPLICATION_STATUSES.filter(
  (status) => status !== "Opened",
);

export function applicationStatusLabel(status) {
  return APPLICATION_STATUSES.includes(status) ? status : "Opened";
}

export function seekerStatusLabel(status) {
  return SEEKER_APPLICATION_STATUSES.includes(status) ? status : "Applied";
}

export function applicationStatusClass(status) {
  return status.toLowerCase().replace(" ", "-");
}

// SQLite stores created_at in UTC as "YYYY-MM-DD HH:MM:SS"
export function formatPostedDate(createdAt) {
  if (!createdAt) return "";

  const posted = new Date(createdAt.replace(" ", "T") + "Z");
  if (Number.isNaN(posted.getTime())) return "";

  const days = Math.floor((Date.now() - posted.getTime()) / (1000 * 60 * 60 * 24));

  if (days <= 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  if (days < 30) return `Posted ${days} days ago`;
  return `Posted on ${posted.toLocaleDateString()}`;
}

// Accepts SQLite "YYYY-MM-DD HH:MM:SS" and ISO-8601 timestamps.
export function formatTimestamp(value) {
  if (!value) return "";
  const raw = String(value);
  const parsed = new Date(raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleString();
}
