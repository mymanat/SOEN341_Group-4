const db = require("../config/db");

// US-16: public, anonymous statistics about one job posting.

// Rates are hidden until a job has this many applications, so a small
// applicant pool cannot be used to infer what happened to one person.
const MIN_APPLICATIONS_FOR_RATES = 5;

// Applicant counts at which competition moves to Medium and to High.
const COMPETITION_THRESHOLDS = { medium: 5, high: 15 };

const CACHE_TTL_MS = 60 * 1000;

// jobId -> { stats, expiresAt }
const cache = new Map();

function competitionLevel(applicants) {
  if (applicants >= COMPETITION_THRESHOLDS.high) return "High";
  if (applicants >= COMPETITION_THRESHOLDS.medium) return "Medium";
  return "Low";
}

function percentage(part, whole) {
  return Math.round((part * 100) / whole);
}

// One query aggregates everything. "Responded" means the recruiter moved the
// application past Applied at least once; "offered" means it reached Offered
// at least once (even if later Rejected). History rows make both stable when
// a status changes again.
const aggregateQuery = () => db.prepare(`
  SELECT
    (SELECT COUNT(*) FROM job_views WHERE job_id = @jobId) AS views,
    COUNT(a.id) AS applicants,
    COALESCE(SUM(EXISTS (
      SELECT 1 FROM application_status_history h
      WHERE h.application_id = a.id AND h.status <> 'Applied'
    ) OR a.status <> 'Applied'), 0) AS responded,
    COALESCE(SUM(EXISTS (
      SELECT 1 FROM application_status_history h
      WHERE h.application_id = a.id AND h.status = 'Offered'
    ) OR a.status = 'Offered'), 0) AS offered
  FROM applications a
  WHERE a.job_id = @jobId
`);

function computeJobStats(jobId) {
  const row = aggregateQuery().get({ jobId });
  const ratesAvailable = row.applicants >= MIN_APPLICATIONS_FOR_RATES;

  return {
    jobId,
    views: row.views,
    applicants: row.applicants,
    competitionLevel: competitionLevel(row.applicants),
    ratesAvailable,
    responseRate: ratesAvailable ? percentage(row.responded, row.applicants) : null,
    offerRate: ratesAvailable ? percentage(row.offered, row.applicants) : null,
    minApplicationsForRates: MIN_APPLICATIONS_FOR_RATES,
  };
}

function getJobStats(jobId) {
  const cached = cache.get(jobId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.stats;
  }

  const stats = computeJobStats(jobId);
  cache.set(jobId, { stats, expiresAt: Date.now() + CACHE_TTL_MS });
  return stats;
}

function invalidateJobStats(jobId) {
  cache.delete(Number(jobId));
}

function clearJobStatsCache() {
  cache.clear();
}

/** Record that a seeker viewed a job. Returns true only for a first view. */
function recordJobView(jobId, viewerId) {
  const result = db.prepare(`
    INSERT OR IGNORE INTO job_views (job_id, viewer_id) VALUES (?, ?)
  `).run(jobId, viewerId);

  const isNewView = result.changes > 0;
  if (isNewView) invalidateJobStats(jobId);
  return isNewView;
}

module.exports = {
  CACHE_TTL_MS,
  COMPETITION_THRESHOLDS,
  MIN_APPLICATIONS_FOR_RATES,
  clearJobStatsCache,
  competitionLevel,
  computeJobStats,
  getJobStats,
  invalidateJobStats,
  recordJobView,
};
