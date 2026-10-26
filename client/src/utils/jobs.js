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
