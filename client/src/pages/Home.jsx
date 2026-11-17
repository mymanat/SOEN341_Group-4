import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  SEEKER_APPLICATION_STATUSES,
  applicationStatusClass,
  applicationStatusLabel,
  formatTimestamp,
  seekerStatusLabel,
} from "../utils/jobs";
import "./Home.css";

function CancelDialog({ onClose, children }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (typeof dialog.showModal === "function") {
      dialog.showModal();
      return () => {
        if (dialog.open) dialog.close();
      };
    }

    dialog.setAttribute("open", "");
    return undefined;
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="home-dialog"
      aria-labelledby="cancel-application-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {children}
    </dialog>
  );
}

function StatusTimeline({ applicationId }) {
  const [history, setHistory] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    axios
      .get(`/api/applications/${applicationId}`)
      .then((response) => {
        if (cancelled) return;
        setHistory(Array.isArray(response.data?.history) ? response.data.history : []);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.data?.message || "Could not load the status history.");
      });

    return () => {
      cancelled = true;
    };
  }, [applicationId]);

  if (error) {
    return (
      <p className="home-history-note" role="alert">
        {error}
      </p>
    );
  }

  if (history === null) {
    return <p className="home-history-note">Loading status history...</p>;
  }

  if (history.length === 0) {
    return <p className="home-history-note">No status history yet.</p>;
  }

  return (
    <ol className="home-history-list" aria-label="Status history">
      {history.map((entry, index) => {
        const label = applicationStatusLabel(entry.status);
        return (
          <li key={`${entry.changed_at}-${index}`} className="home-history-item">
            <span className={`job-status job-status-${applicationStatusClass(label)}`}>
              {label}
            </span>
            <time className="home-history-date">{formatTimestamp(entry.changed_at)}</time>
          </li>
        );
      })}
    </ol>
  );
}

function Home() {
  const [authState, setAuthState] = useState("loading");
  const [applications, setApplications] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [loadingApplications, setLoadingApplications] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [savedError, setSavedError] = useState("");
  const [unsavingId, setUnsavingId] = useState(null);
  const [favoritingId, setFavoritingId] = useState(null);
  const [pendingCancel, setPendingCancel] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [historyId, setHistoryId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const loadApplications = async () => {
      try {
        const profileRes = await axios.get("/api/auth/profile");
        if (cancelled) return;

        if (profileRes.data?.role !== "JOB_SEEKER") {
          setAuthState("other");
          return;
        }

        setAuthState("seeker");
        setLoadingApplications(true);
        const [applicationsResult, savedResult] = await Promise.allSettled([
          axios.get("/api/applications/me"),
          axios.get("/api/notifications/saved-jobs"),
        ]);
        if (cancelled) return;

        if (applicationsResult.status === "fulfilled") {
          setApplications(
            Array.isArray(applicationsResult.value.data) ? applicationsResult.value.data : [],
          );
        } else {
          const reason = applicationsResult.reason;
          if (reason.response?.status === 401) {
            setAuthState("guest");
            return;
          }
          setErrorMessage(
            reason.response?.data?.message || "Could not load your applications.",
          );
        }

        if (savedResult.status === "fulfilled") {
          setSavedJobs(Array.isArray(savedResult.value.data) ? savedResult.value.data : []);
          setSavedError("");
        } else {
          setSavedError(
            savedResult.reason.response?.data?.message || "Could not load your saved jobs.",
          );
        }
      } catch (err) {
        if (cancelled) return;
        if (err.response?.status === 401) {
          setAuthState("guest");
          return;
        }
        setAuthState("seeker");
        setErrorMessage(
          err.response?.data?.message || "Could not load your applications.",
        );
      } finally {
        if (!cancelled) setLoadingApplications(false);
      }
    };

    void loadApplications();
    return () => {
      cancelled = true;
    };
  }, []);

  async function unsaveJob(job) {
    setSavedError("");
    setUnsavingId(job.id);
    try {
      await axios.delete(`/api/notifications/saved-jobs/${job.id}`);
      setSavedJobs((current) => current.filter((item) => item.id !== job.id));
    } catch (err) {
      setSavedError(err.response?.data?.message || "Could not remove this saved job.");
    } finally {
      setUnsavingId(null);
    }
  }

  async function toggleFavorite(job) {
    const isFavorite = !job.is_favorite;
    setSavedError("");
    setFavoritingId(job.id);
    try {
      await axios.patch(`/api/notifications/saved-jobs/${job.id}/favorite`, { isFavorite });
      setSavedJobs((current) => current
        .map((item) => item.id === job.id ? { ...item, is_favorite: Number(isFavorite) } : item)
        .sort((a, b) => Number(b.is_favorite) - Number(a.is_favorite)
          || String(b.saved_at).localeCompare(String(a.saved_at))
          || b.id - a.id));
    } catch (err) {
      setSavedError(err.response?.data?.message || "Could not update this favorite.");
    } finally {
      setFavoritingId(null);
    }
  }

  async function updateSeekerStatus(application, nextStatus) {
    const previous = seekerStatusLabel(application.seeker_status);
    if (nextStatus === previous || updatingId != null) return;

    setErrorMessage("");
    setUpdatingId(application.id);
    setApplications((current) =>
      current.map((item) =>
        item.id === application.id ? { ...item, seeker_status: nextStatus } : item,
      ),
    );

    try {
      const response = await axios.patch(
        `/api/applications/${application.id}/seeker-status`,
        { status: nextStatus },
      );
      const saved = seekerStatusLabel(response.data?.seeker_status);
      setApplications((current) =>
        current.map((item) =>
          item.id === application.id ? { ...item, seeker_status: saved } : item,
        ),
      );
    } catch (err) {
      setApplications((current) =>
        current.map((item) =>
          item.id === application.id
            ? { ...item, seeker_status: previous }
            : item,
        ),
      );
      setErrorMessage(
        err.response?.data?.message ||
          "Could not update your status. Please try again.",
      );
    } finally {
      setUpdatingId(null);
    }
  }

  function closeCancelDialog() {
    if (isCancelling) return;
    setPendingCancel(null);
  }

  async function confirmCancel() {
    if (!pendingCancel) return;

    setErrorMessage("");
    setIsCancelling(true);

    try {
      await axios.delete(`/api/jobs/${pendingCancel.job_id}/apply`);
      setApplications((current) =>
        current.filter((application) => application.id !== pendingCancel.id),
      );
      setPendingCancel(null);
    } catch (err) {
      setErrorMessage(
        err.response?.data?.message ||
          "Could not cancel your application. Please try again.",
      );
      setPendingCancel(null);
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <div className="home-page">
      <header className="home-header">
        <h1>CareerConnect</h1>
        <p>Manage your job search in one place.</p>
      </header>

      {authState === "guest" && (
        <p className="home-note">
          <Link to="/login">Sign in</Link> to see the jobs you have applied to.
        </p>
      )}

      {authState === "seeker" && (
        <section className="home-applications-section" aria-labelledby="applications-heading">
          <div className="home-section-header">
            <h2 id="applications-heading">Your applications</h2>
            <Link to="/jobs">Browse jobs</Link>
          </div>
          <p className="home-section-note">
            Note: You can customize your status on each application.
          </p>

          {errorMessage && (
            <p className="home-banner" role="alert">
              {errorMessage}
            </p>
          )}

          {loadingApplications && <p className="home-note">Loading your applications...</p>}

          {!loadingApplications && applications.length === 0 && !errorMessage && (
            <p className="home-note">You have not applied to any jobs yet.</p>
          )}

          {applications.length > 0 && (
            <ul className="home-applications">
              {applications.map((application) => {
                const recruiterStatus = applicationStatusLabel(application.status);
                const personalStatus = seekerStatusLabel(application.seeker_status);
                const isUpdating = updatingId === application.id;

                return (
                  <li key={application.id} className="home-application">
                    <div className="home-application-main">
                      <Link
                        to={`/jobs/${application.job_id}`}
                        className="home-application-title"
                      >
                        {application.job_title}
                      </Link>
                      {application.company && (
                        <p className="home-application-company">{application.company}</p>
                      )}
                    </div>

                    <div className="home-status-group">
                      <span className="home-status-caption">Recruiter status</span>
                      <span
                        className={`job-status job-status-${applicationStatusClass(recruiterStatus)}`}
                        aria-label={`Recruiter status for ${application.job_title}`}
                      >
                        {recruiterStatus}
                      </span>
                    </div>

                    <div className="home-status-field">
                      <label
                        className="home-status-caption"
                        htmlFor={`seeker-status-${application.id}`}
                      >
                        Your status
                      </label>
                      <select
                        id={`seeker-status-${application.id}`}
                        className={`home-status-select job-status job-status-${applicationStatusClass(personalStatus)}`}
                        value={personalStatus}
                        aria-label={`Your status for ${application.job_title}`}
                        disabled={isUpdating || isCancelling}
                        onChange={(event) =>
                          updateSeekerStatus(application, event.target.value)
                        }
                      >
                        {SEEKER_APPLICATION_STATUSES.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      className="home-history-toggle"
                      aria-expanded={historyId === application.id}
                      aria-label={`${historyId === application.id ? "Hide" : "View"} status history for ${application.job_title}`}
                      onClick={() =>
                        setHistoryId((current) =>
                          current === application.id ? null : application.id,
                        )
                      }
                    >
                      {historyId === application.id ? "Hide history" : "View history"}
                    </button>

                    <button
                      type="button"
                      className="home-cancel"
                      onClick={() => setPendingCancel(application)}
                      disabled={isCancelling || isUpdating}
                    >
                      Cancel
                    </button>

                    {historyId === application.id && (
                      <div className="home-history">
                        <StatusTimeline applicationId={application.id} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {authState === "seeker" && (
        <section className="home-applications-section" aria-labelledby="saved-jobs-heading">
          <div className="home-section-header">
            <h2 id="saved-jobs-heading">Saved jobs</h2>
          </div>
          <p className="home-section-note">
            Saved jobs with a deadline send you a reminder during the 48 hours before it.
          </p>
          {savedError && (
            <p className="home-banner" role="alert">
              {savedError}
            </p>
          )}
          {!loadingApplications && savedJobs.length === 0 && !savedError && (
            <p className="home-note">You have not saved any jobs yet.</p>
          )}
          {savedJobs.length > 0 && (
            <ul className="home-applications">
              {savedJobs.map((job) => (
                <li key={job.id} className="home-application">
                  <div className="home-application-main">
                    <Link to={`/jobs/${job.id}`} className="home-application-title">
                      {job.title}
                    </Link>
                    {job.company && <p className="home-application-company">{job.company}</p>}
                    {job.is_favorite === 1 && <p className="home-application-company" aria-label="Favorite">★ Favorite</p>}
                    {job.application_deadline && (
                      <p className="home-application-company">
                        {`Deadline ${formatTimestamp(job.application_deadline)}`}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    className="home-favorite"
                    onClick={() => { void toggleFavorite(job); }}
                    disabled={favoritingId === job.id || unsavingId === job.id}
                    aria-pressed={Boolean(job.is_favorite)}
                  >
                    {favoritingId === job.id ? "Updating..." : job.is_favorite ? "Unfavorite" : "Favorite"}
                  </button>
                  <button
                    type="button"
                    className="home-cancel"
                    onClick={() => { void unsaveJob(job); }}
                    disabled={unsavingId === job.id}
                  >
                    {unsavingId === job.id ? "Removing..." : "Unsave"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {pendingCancel && (
        <CancelDialog onClose={closeCancelDialog}>
          <h2 id="cancel-application-title">Cancel this application?</h2>
          <p>
            {`This will remove your application for ${pendingCancel.job_title}${
              pendingCancel.company ? ` at ${pendingCancel.company}` : ""
            }. You can apply again later.`}
          </p>
          <div className="home-dialog-actions">
            <button
              type="button"
              className="home-dialog-keep"
              onClick={closeCancelDialog}
              disabled={isCancelling}
            >
              Keep application
            </button>
            <button
              type="button"
              className="home-cancel"
              onClick={confirmCancel}
              disabled={isCancelling}
            >
              {isCancelling ? "Removing..." : "Remove application"}
            </button>
          </div>
        </CancelDialog>
      )}
    </div>
  );
}

export default Home;
