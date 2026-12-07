// Helpers for the job seeker application dashboard.

// The dashboard groups the five stored statuses into these labels.
// Applied and Under Review both mean the application is still waiting.
export const DASHBOARD_STATUSES = ["Pending", "Interview", "Offered", "Rejected"];

export function dashboardStatus(status) {
  switch (status) {
    case "Interview":
    case "Offered":
    case "Rejected":
      return status;
    default:
      return "Pending";
  }
}

export function dashboardStatusClass(label) {
  return label.toLowerCase();
}

// Turns the API's per-status counts into one entry per dashboard label.
export function summarizeStatusCounts(statusCounts = {}) {
  const totals = Object.fromEntries(DASHBOARD_STATUSES.map((label) => [label, 0]));
  Object.entries(statusCounts).forEach(([status, count]) => {
    totals[dashboardStatus(status)] += Number(count) || 0;
  });
  return DASHBOARD_STATUSES.map((label) => ({ label, count: totals[label] }));
}

export const RANGE_OPTIONS = [
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "180d", label: "Last 6 months" },
  { value: "365d", label: "Last year" },
  { value: "all", label: "All time" },
];

export const INTERVAL_OPTIONS = [
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
];

// period is "YYYY-MM-DD" (first day of the week) or "YYYY-MM" (month).
export function formatPeriod(period, interval) {
  if (typeof period !== "string") return "";

  if (interval === "month") {
    const month = new Date(`${period}-01T00:00:00Z`);
    if (Number.isNaN(month.getTime())) return period;
    return month.toLocaleDateString(undefined, {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  const week = new Date(`${period}T00:00:00Z`);
  if (Number.isNaN(week.getTime())) return period;
  return `Week of ${week.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })}`;
}

// SQLite stores applied_at in UTC as "YYYY-MM-DD HH:MM:SS".
export function formatAppliedDate(value) {
  if (!value) return "";
  const raw = String(value);
  const parsed = new Date(raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString();
}

<<<<<<< HEAD
=======
// Interview times are stored as ISO-8601 UTC. Shown in the viewer's own
// time zone, e.g. "Wed, Dec 2, 2026, 12:09 PM".
export function formatInterviewDate(value) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
export function filterAndSortApplications(applications, filter, sort) {
  const filtered =
    filter === "all"
      ? applications
      : applications.filter((application) => dashboardStatus(application.status) === filter);

  const direction = sort === "oldest" ? 1 : -1;
  return [...filtered].sort((a, b) => {
    const byDate = String(a.applied_at ?? "").localeCompare(String(b.applied_at ?? ""));
    return direction * (byDate || a.id - b.id);
  });
}
