import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { formatPostedDate, formatTimestamp } from "../utils/jobs";
import "./RecruiterDashboard.css";

const STATUS_LABELS = { OPEN: "Open", CLOSED: "Closed" };

function EmptyPostings({ hasPostings, onShowAll }) {
  const title = hasPostings ? "No matching postings" : "Your next hire starts here";
  const description = hasPostings
    ? "Choose another status to see your other postings."
    : "Create your first job posting to help candidates find your team.";
  let action = <Link className="recruiter-button recruiter-button-primary" to="/recruiter/jobs/new">Create your first posting</Link>;
  if (hasPostings) {
    action = <button className="recruiter-button recruiter-button-secondary" onClick={onShowAll}>Show all postings</button>;
  }

  return (
    <div className="recruiter-state">
      <div className="recruiter-empty-icon" aria-hidden="true">+</div>
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  );
}

function toDatetimeLocal(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function DeadlineEditor({ job, disabled, onUpdated }) {
  const [value, setValue] = useState(toDatetimeLocal(job.application_deadline));
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function save(applicationDeadline) {
    setSaving(true);
    setErrorMessage("");
    try {
      const { data } = await axios.patch(`/api/recruiter/jobs/${job.id}/deadline`, {
        applicationDeadline,
      });
      onUpdated(job.id, data.applicationDeadline ?? null);
      setValue(toDatetimeLocal(data.applicationDeadline));
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Could not update the application deadline.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="recruiter-deadline"
      onSubmit={(event) => {
        event.preventDefault();
        if (!value) return;
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) {
          setErrorMessage("Enter a valid date and time.");
          return;
        }
        void save(parsed.toISOString());
      }}
    >
      <label htmlFor={`deadline-${job.id}`}>Application deadline</label>
      <input
        id={`deadline-${job.id}`}
        type="datetime-local"
        value={value}
        aria-label={`Application deadline for ${job.title}`}
        onChange={(event) => setValue(event.target.value)}
        disabled={disabled || saving}
      />
      <div className="recruiter-posting-actions">
        <button className="recruiter-button recruiter-button-secondary" type="submit" disabled={disabled || saving || !value}>
          {saving ? "Saving..." : "Save deadline"}
        </button>
        {job.application_deadline && (
          <button
            className="recruiter-button recruiter-button-secondary"
            type="button"
            disabled={disabled || saving}
            onClick={() => { void save(null); }}
          >
            Remove deadline
          </button>
        )}
      </div>
      <p>Job seekers who save this posting are reminded during the 48 hours before this time.</p>
      {errorMessage && <p role="alert">{errorMessage}</p>}
    </form>
  );
}

function PostingActions({ job, isBusy, onRequestClose }) {
  if (job.status !== "OPEN") return <span>No longer accepting applications</span>;

  return (
    <div className="recruiter-posting-actions">
      <Link className="recruiter-text-link" to={`/jobs/${job.id}`}>View posting</Link>
      <button className="recruiter-button recruiter-button-secondary" disabled={isBusy} onClick={() => onRequestClose(job.id)}>Close posting</button>
    </div>
  );
}

function PostingCard({ job, confirmId, closingId, onRequestClose, onCancel, onClose, onDeadlineUpdated }) {
  const isBusy = closingId !== null;
  const statusClass = job.status === "OPEN" ? "recruiter-status-open" : "recruiter-status-closed";
  const statusLabel = STATUS_LABELS[job.status] || job.status;
  const metadata = [
    { field: "location", value: job.location },
    { field: "employment_type", value: job.employment_type },
    { field: "category", value: job.category },
  ].filter((item) => item.value);

  return (
    <article className="recruiter-posting" aria-labelledby={`posting-${job.id}`}>
      <div className="recruiter-posting-heading">
        <div>
          <p className="recruiter-company">{job.company}</p>
          <h3 id={`posting-${job.id}`}>{job.title}</h3>
        </div>
        <span className={`recruiter-status ${statusClass}`}>{statusLabel}</span>
      </div>
      <ul className="recruiter-meta" aria-label="Job information">
        {metadata.map(({ field, value }) => <li key={field}>{value}</li>)}
      </ul>
      <p className="recruiter-description">{job.description}</p>
      {job.status === "OPEN" ? (
        <DeadlineEditor job={job} disabled={isBusy} onUpdated={onDeadlineUpdated} />
      ) : job.application_deadline && (
        <p className="recruiter-deadline-note">
          {`Application deadline ${formatTimestamp(job.application_deadline)}`}
        </p>
      )}
      <div className="recruiter-posting-footer">
        <span>{formatPostedDate(job.created_at)}</span>
        <PostingActions job={job} isBusy={isBusy} onRequestClose={onRequestClose} />
      </div>
      {confirmId === job.id && (
        <fieldset className="recruiter-confirm" disabled={isBusy}>
          <legend>Close {job.title}</legend>
          <p>Close this posting? It will stop accepting new applications.</p>
          <div className="recruiter-posting-actions">
            <button className="recruiter-button recruiter-button-secondary" onClick={onCancel}>Keep open</button>
            <button className="recruiter-button recruiter-button-primary" onClick={() => { void onClose(job); }}>
              {closingId === job.id ? "Closing..." : "Confirm close"}
            </button>
          </div>
        </fieldset>
      )}
    </article>
  );
}

function PostingOverview({ jobs, filter, onFilterChange, confirmId, closingId, onRequestClose, onCancel, onClose, onDeadlineUpdated }) {
  const visibleJobs = jobs.filter((job) => filter === "ALL" || job.status === filter);
  const openCount = jobs.filter((job) => job.status === "OPEN").length;
  const closedCount = jobs.filter((job) => job.status === "CLOSED").length;
  let postings = <EmptyPostings hasPostings={jobs.length > 0} onShowAll={() => onFilterChange("ALL")} />;
  if (visibleJobs.length > 0) {
    postings = (
      <div className="recruiter-postings">
        {visibleJobs.map((job) => (
          <PostingCard key={job.id} job={job} confirmId={confirmId} closingId={closingId}
            onRequestClose={onRequestClose} onCancel={onCancel} onClose={onClose}
            onDeadlineUpdated={onDeadlineUpdated} />
        ))}
      </div>
    );
  }

  return (
    <>
      <dl className="recruiter-stats" aria-label="Posting summary">
        <div><dt>Total postings</dt><dd>{jobs.length}</dd></div>
        <div><dt>Open positions</dt><dd>{openCount}</dd></div>
        <div><dt>Closed postings</dt><dd>{closedCount}</dd></div>
      </dl>
      <div className="recruiter-toolbar">
        <h2>Manage postings <span>({visibleJobs.length})</span></h2>
        <div className="recruiter-filter">
          <label htmlFor="posting-status">Status</label>
          <select id="posting-status" value={filter} onChange={(event) => onFilterChange(event.target.value)}>
            <option value="ALL">All postings</option>
            <option value="OPEN">Open</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>
      </div>
      {postings}
    </>
  );
}

function RecruiterDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState(location.state?.postingCreated ? "Your job posting has been published." : "");
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState("ALL");
  const [confirmId, setConfirmId] = useState(null);
  const [closingId, setClosingId] = useState(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const fetchJobs = async () => {
      try {
        const { data } = await axios.get("/api/recruiter/jobs");
        if (cancelled) return;
        if (!Array.isArray(data)) throw new Error("Invalid posting response");
        setJobs(data);
      } catch (error) {
        if (cancelled) return;
        if (error.response?.status === 401) {
          navigate("/login", { replace: true });
          return;
        }
        setErrorMessage(error.response?.status === 403
          ? "You do not have permission to view these postings."
          : "We could not load your postings. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void fetchJobs();
    return () => { cancelled = true; };
  }, [attempt, navigate]);

  const retry = () => {
    setLoading(true);
    setErrorMessage("");
    setAttempt((value) => value + 1);
  };

  const changeFilter = (status) => {
    setFilter(status);
    setConfirmId(null);
    setActionError("");
  };

  const requestClose = (id) => {
    setConfirmId(id);
    setActionError("");
  };

  const cancelClose = () => {
    setConfirmId(null);
    setActionError("");
  };

  const updateDeadline = (id, applicationDeadline) => {
    setJobs((current) => current.map((item) => (
      item.id === id ? { ...item, application_deadline: applicationDeadline } : item
    )));
    setActionError("");
    setSuccessMessage(applicationDeadline ? "Application deadline saved." : "Application deadline removed.");
  };

  const closeJob = async (job) => {
    setClosingId(job.id);
    setActionError("");
    setSuccessMessage("");
    try {
      await axios.patch(`/api/recruiter/jobs/${job.id}/status`, { status: "CLOSED" });
      setJobs((current) => current.map((item) => item.id === job.id ? { ...item, status: "CLOSED" } : item));
      setConfirmId(null);
      setSuccessMessage(`"${job.title}" is now closed.`);
    } catch (error) {
      if (error.response?.status === 401) {
        navigate("/login", { replace: true });
        return;
      }
      setActionError("We could not close this posting. Please try again.");
    } finally {
      setClosingId(null);
    }
  };

  let content = (
    <PostingOverview jobs={jobs} filter={filter} onFilterChange={changeFilter}
      confirmId={confirmId} closingId={closingId} onRequestClose={requestClose}
      onCancel={cancelClose} onClose={closeJob} onDeadlineUpdated={updateDeadline} />
  );
  if (loading) {
    content = <output className="recruiter-state">Loading your postings...</output>;
  } else if (errorMessage) {
    content = (
      <div className="recruiter-state">
        <h2>Unable to load postings</h2>
        <p role="alert">{errorMessage}</p>
        <button className="recruiter-button recruiter-button-secondary" onClick={retry}>Try again</button>
      </div>
    );
  }

  return (
    <div className="recruiter-page">
      <header className="recruiter-header">
        <div>
          <p className="recruiter-label">Recruiter workspace</p>
          <h1>Your job postings</h1>
          <p>Create opportunities and manage your open positions.</p>
        </div>
        <Link className="recruiter-button recruiter-button-primary" to="/recruiter/jobs/new">Create posting</Link>
      </header>
      {successMessage && <output className="recruiter-notice recruiter-notice-success">{successMessage}</output>}
      {actionError && <p className="recruiter-notice recruiter-notice-error" role="alert">{actionError}</p>}
      {content}
    </div>
  );
}

export default RecruiterDashboard;
