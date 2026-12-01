import { useEffect, useState } from "react";
import axios from "axios";
import "./JobStats.css";

const COMPETITION_HINTS = {
  Low: "Few people have applied so far.",
  Medium: "A moderate number of people have applied.",
  High: "Many people have applied to this posting.",
};

function isValidStats(data) {
  return (
    data !== null &&
    typeof data === "object" &&
    Number.isInteger(data.views) &&
    Number.isInteger(data.applicants) &&
    Object.hasOwn(COMPETITION_HINTS, data.competitionLevel)
  );
}

function formatRate(rate) {
  return Number.isFinite(rate) ? `${rate}%` : "—";
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/**
 * US-16: anonymous statistics for one job posting.
 * When recordView is true (job seekers), the view is recorded first so the
 * count the seeker sees already includes their own visit.
 * Change refreshKey to reload, e.g. after applying or withdrawing.
 */
function JobStats({ jobId, recordView = false, refreshKey = "" }) {
  const requestKey = `${jobId}:${recordView}:${refreshKey}`;
  const [result, setResult] = useState({ key: null, stats: null, failed: false });

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (recordView) {
        try {
          await axios.post(`/api/jobs/${jobId}/view`);
        } catch {
          // A failed view count must never hide the statistics.
        }
      }

      try {
        const { data } = await axios.get(`/api/jobs/${jobId}/stats`);
        if (cancelled) return;
        setResult(
          isValidStats(data)
            ? { key: requestKey, stats: data, failed: false }
            : { key: requestKey, stats: null, failed: true },
        );
      } catch {
        if (!cancelled) setResult({ key: requestKey, stats: null, failed: true });
      }
    };

    void load();
    return () => { cancelled = true; };
  }, [jobId, recordView, requestKey]);

  const { stats, failed } = result;

  // Keep showing the previous numbers while a refresh is in flight.
  if (!stats) {
    return (
      <section className="job-stats" aria-labelledby="job-stats-title">
        <h2 id="job-stats-title">Posting statistics</h2>
        <p className="job-stats-note">
          {failed ? "Statistics are unavailable right now." : "Loading statistics..."}
        </p>
      </section>
    );
  }

  const level = stats.competitionLevel;

  return (
    <section className="job-stats" aria-labelledby="job-stats-title">
      <div className="job-stats-heading">
        <h2 id="job-stats-title">Posting statistics</h2>
        <span
          className={`job-stats-competition job-stats-competition-${level.toLowerCase()}`}
          data-testid="competition-level"
        >
          {level} competition
        </span>
      </div>
      <p className="job-stats-note">{COMPETITION_HINTS[level]}</p>

      <dl className="job-stats-grid">
        <div>
          <dt>Job seekers viewed</dt>
          <dd>{stats.views}</dd>
        </div>
        <div>
          <dt>Applicants</dt>
          <dd>{stats.applicants}</dd>
        </div>
        <div>
          <dt>Recruiter response rate</dt>
          <dd>{formatRate(stats.responseRate)}</dd>
        </div>
        <div>
          <dt>Offer rate</dt>
          <dd>{formatRate(stats.offerRate)}</dd>
        </div>
      </dl>

      <p className="job-stats-note">
        {stats.ratesAvailable
          ? "Response rate is the share of applications the recruiter moved past “Applied”. Offer rate is the share that reached an offer."
          : `Response and offer rates appear once this posting has ${plural(stats.minApplicationsForRates, "application")}, to keep applicants anonymous.`}
      </p>
    </section>
  );
}

export default JobStats;
