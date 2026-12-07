import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  DASHBOARD_STATUSES,
  INTERVAL_OPTIONS,
  RANGE_OPTIONS,
  dashboardStatus,
  dashboardStatusClass,
  filterAndSortApplications,
  formatAppliedDate,
<<<<<<< HEAD
=======
  formatInterviewDate,
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  formatPeriod,
  summarizeStatusCounts,
} from "../utils/dashboard";
import "./ApplicationDashboard.css";

function errorText(err, fallback) {
  return err.response?.data?.message || fallback;
}

function StatusBreakdown({ statusCounts, total }) {
  const summary = summarizeStatusCounts(statusCounts);

  return (
    <div className="dash-cards">
      <div className="dash-card dash-card-total">
        <span className="dash-card-label">Total applications</span>
        <strong className="dash-card-count" data-testid="total-count">{total}</strong>
      </div>
      {summary.map(({ label, count }) => {
        const percent = total > 0 ? Math.round((count / total) * 100) : 0;
        return (
          <div key={label} className="dash-card">
            <span className={`dash-status dash-status-${dashboardStatusClass(label)}`}>
              {label}
            </span>
            <strong className="dash-card-count" data-testid={`count-${label}`}>{count}</strong>
            <span className="dash-card-percent">{`${percent}% of total`}</span>
            <div className="dash-card-meter" aria-hidden="true">
              <span
                className={`dash-card-meter-fill dash-status-${dashboardStatusClass(label)}`}
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ActivityChart({ activity, interval }) {
  if (activity.length === 0) {
    return <p className="dash-note dash-empty">No applications were submitted in this period.</p>;
  }

  const max = Math.max(...activity.map((entry) => entry.count));

  return (
    <ul className="dash-chart" aria-label="Applications submitted over time">
      {activity.map((entry) => (
        <li key={entry.period} className="dash-bar">
          <span className="dash-bar-count">{entry.count}</span>
          <div
            className="dash-bar-fill"
            style={{ height: `${Math.max(6, (entry.count / max) * 100)}%` }}
            aria-hidden="true"
          />
          <span className="dash-bar-label">{formatPeriod(entry.period, interval)}</span>
        </li>
      ))}
    </ul>
  );
}

function ApplicationHistory({ applications }) {
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const visible = filterAndSortApplications(applications, filter, sort);

  return (
    <>
      <div className="dash-controls">
        <label>
          <span>Status</span>
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">All statuses</option>
            {DASHBOARD_STATUSES.map((label) => (
              <option key={label} value={label}>{label}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Sort by date</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </label>
      </div>

      {applications.length === 0 && (
        <p className="dash-note dash-empty">
          You have not applied to any jobs yet. <Link to="/jobs">Browse jobs</Link>
        </p>
      )}
      {applications.length > 0 && visible.length === 0 && (
        <p className="dash-note dash-empty">No applications match this status.</p>
      )}

      {visible.length > 0 && (
        <ul className="dash-history">
          {visible.map((application) => {
            const label = dashboardStatus(application.status);
<<<<<<< HEAD
=======
            const interviewDate = application.status === "Interview"
              ? formatInterviewDate(application.interview_at)
              : "";
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
            return (
              <li key={application.id} className="dash-history-item">
                <div className="dash-history-logo" aria-hidden="true">
                  {application.company?.[0]?.toUpperCase()}
                </div>
                <div className="dash-history-main">
                  <Link to={`/jobs/${application.job_id}`} className="dash-history-title">
                    {application.job_title}
                  </Link>
                  {application.company && (
                    <span className="dash-history-company">{application.company}</span>
                  )}
<<<<<<< HEAD
=======
                  {interviewDate && (
                    <span className="dash-history-interview">
                      {`Interview: ${interviewDate}`}
                    </span>
                  )}
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
                </div>
                <span className="dash-history-date">
                  {`Applied ${formatAppliedDate(application.applied_at)}`}
                </span>
                <span className={`dash-status dash-status-${dashboardStatusClass(label)}`}>
                  {label}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function ApplicationDashboard() {
  const [range, setRange] = useState("all");
  const [interval, setInterval] = useState("week");

  const [applications, setApplications] = useState(null);
  const [applicationsError, setApplicationsError] = useState("");
  const [analytics, setAnalytics] = useState(null);
  const [analyticsError, setAnalyticsError] = useState("");

  useEffect(() => {
    let cancelled = false;
    axios.get("/api/applications/me").then(
      (response) => {
        if (cancelled) return;
        setApplications(Array.isArray(response.data) ? response.data : []);
      },
      (err) => {
        if (!cancelled) setApplicationsError(errorText(err, "Could not load your applications."));
      },
    );
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    axios.get("/api/applications/me/analytics", { params: { range, interval } }).then(
      (response) => {
        if (cancelled) return;
        setAnalytics(response.data);
        setAnalyticsError("");
      },
      (err) => {
        if (!cancelled) setAnalyticsError(errorText(err, "Could not load your analytics."));
      },
    );
    return () => { cancelled = true; };
  }, [range, interval]);

  return (
    <div className="dash-page">
      <header className="dash-header">
        <p className="dash-eyebrow">Job seeker</p>
<<<<<<< HEAD
        <h1>Insights</h1>
=======
        <h1>Dashboard</h1>
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
        <p>Your application history and how your job search is going.</p>
      </header>

      <section className="dash-section" aria-labelledby="dash-breakdown-heading">
        <h2 id="dash-breakdown-heading">Status breakdown</h2>
        {analyticsError && <p className="dash-banner" role="alert">{analyticsError}</p>}
        {!analyticsError && analytics === null && (
          <p className="dash-note">Loading your analytics...</p>
        )}
        {analytics !== null && (
          <StatusBreakdown
            statusCounts={analytics.statusCounts}
            total={analytics.totalApplications}
          />
        )}
      </section>

      <section className="dash-section" aria-labelledby="dash-activity-heading">
        <h2 id="dash-activity-heading">Applications over time</h2>
        <div className="dash-controls">
          <label>
            <span>Time range</span>
            <select value={range} onChange={(event) => setRange(event.target.value)}>
              {RANGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Group by</span>
            <select value={interval} onChange={(event) => setInterval(event.target.value)}>
              {INTERVAL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
        </div>
        {analytics !== null && !analyticsError && (
          <ActivityChart activity={analytics.applicationsOverTime ?? []} interval={interval} />
        )}
      </section>

      <section className="dash-section" aria-labelledby="dash-history-heading">
        <h2 id="dash-history-heading">Application history</h2>
        {applicationsError && <p className="dash-banner" role="alert">{applicationsError}</p>}
        {!applicationsError && applications === null && (
          <p className="dash-note">Loading your applications...</p>
        )}
        {applications !== null && <ApplicationHistory applications={applications} />}
      </section>
    </div>
  );
}

export default ApplicationDashboard;
