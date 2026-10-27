import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { formatPostedDate } from "../utils/jobs";
import "./RecruiterDashboard.css";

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
    fetchJobs();
    return () => { cancelled = true; };
  }, [attempt, navigate]);

  const retry = () => {
    setLoading(true);
    setErrorMessage("");
    setAttempt((value) => value + 1);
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

  const visibleJobs = jobs.filter((job) => filter === "ALL" || job.status === filter);
  const openCount = jobs.filter((job) => job.status === "OPEN").length;
  const closedCount = jobs.filter((job) => job.status === "CLOSED").length;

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

      {successMessage && <p className="recruiter-notice recruiter-notice-success" role="status">{successMessage}</p>}
      {actionError && <p className="recruiter-notice recruiter-notice-error" role="alert">{actionError}</p>}

      {loading ? (
        <div className="recruiter-state" role="status"><p>Loading your postings...</p></div>
      ) : errorMessage ? (
        <div className="recruiter-state">
          <h2>Unable to load postings</h2>
          <p role="alert">{errorMessage}</p>
          <button className="recruiter-button recruiter-button-secondary" onClick={retry}>Try again</button>
        </div>
      ) : (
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
              <select id="posting-status" value={filter} onChange={(event) => {
                setFilter(event.target.value);
                setConfirmId(null);
                setActionError("");
              }}>
                <option value="ALL">All postings</option>
                <option value="OPEN">Open</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>
          </div>
          {visibleJobs.length === 0 ? (
            <div className="recruiter-state">
              <div className="recruiter-empty-icon" aria-hidden="true">+</div>
              <h2>{jobs.length === 0 ? "Your next hire starts here" : "No matching postings"}</h2>
              <p>{jobs.length === 0 ? "Create your first job posting to help candidates find your team." : "Choose another status to see your other postings."}</p>
              {jobs.length === 0 ? (
                <Link className="recruiter-button recruiter-button-primary" to="/recruiter/jobs/new">Create your first posting</Link>
              ) : (
                <button className="recruiter-button recruiter-button-secondary" onClick={() => setFilter("ALL")}>Show all postings</button>
              )}
            </div>
          ) : (
            <div className="recruiter-postings">
              {visibleJobs.map((job) => (
                <article className="recruiter-posting" key={job.id} aria-labelledby={`posting-${job.id}`}>
                  <div className="recruiter-posting-heading">
                    <div>
                      <p className="recruiter-company">{job.company}</p>
                      <h3 id={`posting-${job.id}`}>{job.title}</h3>
                    </div>
                    <span className={`recruiter-status ${job.status === "OPEN" ? "recruiter-status-open" : "recruiter-status-closed"}`}>
                      {job.status === "OPEN" ? "Open" : job.status === "CLOSED" ? "Closed" : job.status}
                    </span>
                  </div>
                  <ul className="recruiter-meta" aria-label="Job information">
                    {[job.location, job.employment_type, job.category].filter(Boolean).map((value, index) => <li key={index}>{value}</li>)}
                  </ul>
                  <p className="recruiter-description">{job.description}</p>
                  <div className="recruiter-posting-footer">
                    <span>{formatPostedDate(job.created_at)}</span>
                    {job.status === "OPEN" ? (
                      <div className="recruiter-posting-actions">
                        <Link className="recruiter-text-link" to={`/jobs/${job.id}`}>View posting</Link>
                        <button className="recruiter-button recruiter-button-secondary" disabled={closingId !== null} onClick={() => {
                          setConfirmId(job.id);
                          setActionError("");
                        }}>Close posting</button>
                      </div>
                    ) : <span>No longer accepting applications</span>}
                  </div>
                  {confirmId === job.id && (
                    <div className="recruiter-confirm" role="group" aria-label={`Close ${job.title}`}>
                      <p>Close this posting? It will stop accepting new applications.</p>
                      <div className="recruiter-posting-actions">
                        <button className="recruiter-button recruiter-button-secondary" disabled={closingId !== null} onClick={() => {
                          setConfirmId(null);
                          setActionError("");
                        }}>Keep open</button>
                        <button className="recruiter-button recruiter-button-primary" disabled={closingId !== null} onClick={() => closeJob(job)}>
                          {closingId === job.id ? "Closing..." : "Confirm close"}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default RecruiterDashboard;
