import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { SEEKER_APPLICATION_STATUSES, formatPostedDate, formatTimestamp } from "../utils/jobs";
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

<<<<<<< HEAD
function PostingActions({ job, isBusy, onRequestClose }) {
=======
function PostingActions({ job, isBusy, onRequestClose, onStatusChange }) {
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  return (
    <div className="recruiter-posting-actions">
      <Link className="recruiter-text-link" to={`/recruiter/jobs/${job.id}/edit`}>Edit posting</Link>
      {job.status === "OPEN" ? (
        <>
          <Link className="recruiter-text-link" to={`/jobs/${job.id}`}>View posting</Link>
          <button className="recruiter-button recruiter-button-secondary" disabled={isBusy} onClick={() => onRequestClose(job.id)}>Close posting</button>
        </>
<<<<<<< HEAD
      ) : <span>No longer accepting applications</span>}
=======
      ) : (
        <button className="recruiter-button recruiter-button-primary" disabled={isBusy}
          onClick={() => { void onStatusChange(job, "OPEN"); }}>
          Reopen posting
        </button>
      )}
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    </div>
  );
}

<<<<<<< HEAD
function PostingCard({ job, confirmId, closingId, onRequestClose, onCancel, onClose, onDeadlineUpdated }) {
  const isBusy = closingId !== null;
=======
function PostingCard({ job, confirmId, updatingJobId, onRequestClose, onCancel, onStatusChange, onDeadlineUpdated }) {
  const isBusy = updatingJobId !== null;
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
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
<<<<<<< HEAD
        <PostingActions job={job} isBusy={isBusy} onRequestClose={onRequestClose} />
=======
        <PostingActions job={job} isBusy={isBusy} onRequestClose={onRequestClose} onStatusChange={onStatusChange} />
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
      </div>
      {confirmId === job.id && (
        <fieldset className="recruiter-confirm" disabled={isBusy}>
          <legend>Close {job.title}</legend>
          <p>Close this posting? It will stop accepting new applications.</p>
          <div className="recruiter-posting-actions">
            <button className="recruiter-button recruiter-button-secondary" onClick={onCancel}>Keep open</button>
<<<<<<< HEAD
            <button className="recruiter-button recruiter-button-primary" onClick={() => { void onClose(job); }}>
              {closingId === job.id ? "Closing..." : "Confirm close"}
=======
            <button className="recruiter-button recruiter-button-primary" onClick={() => { void onStatusChange(job, "CLOSED"); }}>
              {updatingJobId === job.id ? "Closing..." : "Confirm close"}
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
            </button>
          </div>
        </fieldset>
      )}
    </article>
  );
}

function ApplicationCard({ application, disabled, onUpdated }) {
  const [status, setStatus] = useState(application.status);
  const [interviewAt, setInterviewAt] = useState(toDatetimeLocal(application.interview_at));
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const name = application.applicant_name;

  async function save(event) {
    event.preventDefault();
    setErrorMessage("");
    const body = { status };
    if (status === "Interview" && interviewAt) {
      const parsed = new Date(interviewAt);
      if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
        setErrorMessage("Interview time must be in the future.");
        return;
      }
      body.interviewAt = parsed.toISOString();
    }
    setSaving(true);
    try {
      const { data } = await axios.patch(`/api/recruiter/applications/${application.id}/status`, body);
      onUpdated(application.id, data);
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Could not update this application.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="recruiter-posting" aria-labelledby={`application-${application.id}`}>
      <div className="recruiter-posting-heading">
        <div>
          <p className="recruiter-company">{application.job_title}</p>
          <h3 id={`application-${application.id}`}>{name}</h3>
        </div>
        <span className="recruiter-status recruiter-status-open">{application.status}</span>
      </div>
      <p className="recruiter-deadline-note">{application.applicant_email}</p>
      {application.applied_at && (
        <p className="recruiter-deadline-note">{`Applied ${formatTimestamp(application.applied_at)}`}</p>
      )}
      {application.interview_at && (
        <p className="recruiter-deadline-note">{`Interview ${formatTimestamp(application.interview_at)}`}</p>
      )}
<<<<<<< HEAD
      {application.cover_letter && <p className="recruiter-description">{application.cover_letter}</p>}
=======
      {application.cover_letter && (
  <details className="recruiter-cover-letter">
    <summary>View cover letter</summary>

    <p className="recruiter-cover-letter-text">
      {application.cover_letter}
    </p>
  </details>
)}
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
      <form className="recruiter-application-form" onSubmit={(event) => { void save(event); }}>
        <label htmlFor={`status-${application.id}`}>
          {`Status for ${name}`}
          <select
            id={`status-${application.id}`}
            value={status}
            disabled={disabled || saving}
            onChange={(event) => setStatus(event.target.value)}
          >
            {SEEKER_APPLICATION_STATUSES.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </label>
        {status === "Interview" && (
          <label htmlFor={`interview-${application.id}`}>
            {`Interview time for ${name}`}
            <input
              id={`interview-${application.id}`}
              type="datetime-local"
              value={interviewAt}
              disabled={disabled || saving}
              onChange={(event) => setInterviewAt(event.target.value)}
            />
          </label>
        )}
        <button className="recruiter-button recruiter-button-primary" type="submit" disabled={disabled || saving}>
          {saving ? "Updating..." : `Update ${name}`}
        </button>
      </form>
      {errorMessage && <p role="alert">{errorMessage}</p>}
    </article>
  );
}

function ApplicationsSection({ applications, errorMessage, disabled, onRetry, onUpdated }) {
  let body = <p className="recruiter-section-note">No applications yet. When a candidate applies, you can update their status from here.</p>;
  if (errorMessage) {
    body = (
      <div className="recruiter-state">
        <p role="alert">{errorMessage}</p>
        <button className="recruiter-button recruiter-button-secondary" onClick={onRetry}>Try again</button>
      </div>
    );
  } else if (applications.length > 0) {
    body = (
      <div className="recruiter-postings">
        {applications.map((application) => (
          <ApplicationCard key={application.id} application={application} disabled={disabled} onUpdated={onUpdated} />
        ))}
      </div>
    );
  }

  return (
    <section className="recruiter-applications" aria-labelledby="recruiter-applications-heading">
      <div className="recruiter-toolbar">
        <h2 id="recruiter-applications-heading">Applications <span>({applications.length})</span></h2>
      </div>
      {applications.length > 0 && (
        <p className="recruiter-section-note">
          Another status notifies the candidate of an application update. Interview sends an invitation, including the time when you set one.
        </p>
      )}
      {body}
    </section>
  );
}

<<<<<<< HEAD
function PostingOverview({ jobs, filter, onFilterChange, confirmId, closingId, onRequestClose, onCancel, onClose, onDeadlineUpdated }) {
=======
function PostingOverview({ jobs, filter, onFilterChange, confirmId, updatingJobId, onRequestClose, onCancel, onStatusChange, onDeadlineUpdated }) {
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  const visibleJobs = jobs.filter((job) => filter === "ALL" || job.status === filter);
  const openCount = jobs.filter((job) => job.status === "OPEN").length;
  const closedCount = jobs.filter((job) => job.status === "CLOSED").length;
  let postings = <EmptyPostings hasPostings={jobs.length > 0} onShowAll={() => onFilterChange("ALL")} />;
  if (visibleJobs.length > 0) {
    postings = (
      <div className="recruiter-postings">
        {visibleJobs.map((job) => (
<<<<<<< HEAD
          <PostingCard key={job.id} job={job} confirmId={confirmId} closingId={closingId}
            onRequestClose={onRequestClose} onCancel={onCancel} onClose={onClose}
=======
          <PostingCard key={job.id} job={job} confirmId={confirmId} updatingJobId={updatingJobId}
            onRequestClose={onRequestClose} onCancel={onCancel} onStatusChange={onStatusChange}
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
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
  const [applications, setApplications] = useState([]);
  const [applicationsError, setApplicationsError] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState(() => {
    if (location.state?.postingUpdated) return "Your job posting has been updated.";
    return location.state?.postingCreated ? "Your job posting has been published." : "";
  });
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState("ALL");
  const [confirmId, setConfirmId] = useState(null);
<<<<<<< HEAD
  const [closingId, setClosingId] = useState(null);
=======
  const [updatingJobId, setUpdatingJobId] = useState(null);
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const fetchJobs = async () => {
      const jobsRequest = axios.get("/api/recruiter/jobs");
      const applicationsRequest = axios.get("/api/recruiter/applications");
      const [jobsResult, applicationsResult] = await Promise.allSettled([jobsRequest, applicationsRequest]);
      if (cancelled) return;

      const rejectedStatus = [jobsResult, applicationsResult]
        .filter((result) => result.status === "rejected")
        .map((result) => result.reason?.response?.status);
      if (rejectedStatus.includes(401)) {
        navigate("/login", { replace: true });
        return;
      }

      if (jobsResult.status === "fulfilled" && Array.isArray(jobsResult.value.data)) {
        setJobs(jobsResult.value.data);
      } else {
        setErrorMessage(jobsResult.reason?.response?.status === 403
          ? "You do not have permission to view these postings."
          : "We could not load your postings. Please try again.");
      }

      if (applicationsResult.status === "fulfilled" && Array.isArray(applicationsResult.value.data)) {
        setApplications(applicationsResult.value.data);
        setApplicationsError("");
      } else {
        setApplications([]);
        setApplicationsError(applicationsResult.reason?.response?.status === 403
          ? "You do not have permission to view these applications."
          : "We could not load applications. Please try again.");
      }

      setLoading(false);
    };
    void fetchJobs();
    return () => { cancelled = true; };
  }, [attempt, navigate]);

  const retry = () => {
    setLoading(true);
    setErrorMessage("");
    setApplicationsError("");
    setAttempt((value) => value + 1);
  };

  const updateApplication = (id, data) => {
    setApplications((current) => current.map((item) => (
      item.id === id ? { ...item, status: data.status, interview_at: data.interviewAt ?? null } : item
    )));
    setActionError("");
    setSuccessMessage(data.message === "No changes"
      ? "That application is already up to date."
      : "The candidate was notified of this update.");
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

<<<<<<< HEAD
  const closeJob = async (job) => {
    setClosingId(job.id);
    setActionError("");
    setSuccessMessage("");
    try {
      await axios.patch(`/api/recruiter/jobs/${job.id}/status`, { status: "CLOSED" });
      setJobs((current) => current.map((item) => item.id === job.id ? { ...item, status: "CLOSED" } : item));
      setConfirmId(null);
      setSuccessMessage(`"${job.title}" is now closed.`);
=======
  const changeJobStatus = async (job, status) => {
    setUpdatingJobId(job.id);
    setActionError("");
    setSuccessMessage("");
    try {
      await axios.patch(`/api/recruiter/jobs/${job.id}/status`, { status });
      setJobs((current) => current.map((item) => item.id === job.id ? { ...item, status } : item));
      setConfirmId(null);
      setSuccessMessage(`"${job.title}" is now ${STATUS_LABELS[status].toLowerCase()}.`);
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    } catch (error) {
      if (error.response?.status === 401) {
        navigate("/login", { replace: true });
        return;
      }
<<<<<<< HEAD
      setActionError("We could not close this posting. Please try again.");
    } finally {
      setClosingId(null);
=======
      setActionError(`We could not ${status === "OPEN" ? "reopen" : "close"} this posting. Please try again.`);
    } finally {
      setUpdatingJobId(null);
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    }
  };

  let content = (
    <>
      <ApplicationsSection applications={applications} errorMessage={applicationsError}
<<<<<<< HEAD
        disabled={closingId !== null} onRetry={retry} onUpdated={updateApplication} />
      <PostingOverview jobs={jobs} filter={filter} onFilterChange={changeFilter}
        confirmId={confirmId} closingId={closingId} onRequestClose={requestClose}
        onCancel={cancelClose} onClose={closeJob} onDeadlineUpdated={updateDeadline} />
=======
        disabled={updatingJobId !== null} onRetry={retry} onUpdated={updateApplication} />
      <PostingOverview jobs={jobs} filter={filter} onFilterChange={changeFilter}
        confirmId={confirmId} updatingJobId={updatingJobId} onRequestClose={requestClose}
        onCancel={cancelClose} onStatusChange={changeJobStatus} onDeadlineUpdated={updateDeadline} />
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    </>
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
          <p>Review applicants, send updates, and manage your open positions.</p>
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
