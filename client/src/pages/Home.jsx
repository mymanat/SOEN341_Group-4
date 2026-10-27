import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { applicationStatusLabel } from "../utils/jobs";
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

function Home() {
  const [authState, setAuthState] = useState("loading");
  const [applications, setApplications] = useState([]);
  const [loadingApplications, setLoadingApplications] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [pendingCancel, setPendingCancel] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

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
        const applicationsRes = await axios.get("/api/applications/me");
        if (cancelled) return;
        setApplications(
          Array.isArray(applicationsRes.data) ? applicationsRes.data : [],
        );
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
                const status = applicationStatusLabel(application.status);
                const statusClass = status.toLowerCase().replace(" ", "-");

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

                    <span className={`job-status job-status-${statusClass}`}>
                      {status}
                    </span>

                    <button
                      type="button"
                      className="home-cancel"
                      onClick={() => setPendingCancel(application)}
                      disabled={isCancelling}
                    >
                      Cancel
                    </button>
                  </li>
                );
              })}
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
