// Readable dates for server-generated text such as notification messages.
// Messages are stored as text, so they are formatted in one fixed time zone
// (the team's local time by default) and include the zone name, e.g.
// "Wednesday, December 2, 2026 at 12:09 PM EST".
const TIME_ZONE = process.env.APP_TIME_ZONE || "America/Toronto";

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-US", {
    timeZone: TIME_ZONE,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

module.exports = { formatDateTime };
