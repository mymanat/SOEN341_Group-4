import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { applicationStatusLabel, formatPostedDate, formatTimestamp } from "../utils/jobs";
import "./JobDetails.css";

function FloatingDialog({ titleId, onClose, children }) {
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
      className="apply-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {children}
    </dialog>
  );
}

function JobDetails() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const [viewerRole, setViewerRole] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [savedResume, setSavedResume] = useState(null);
  const [applicationStatus, setApplicationStatus] = useState("Opened");

  const [showApplyDialog, setShowApplyDialog] = useState(false);
  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [attachResume, setAttachResume] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [applySuccess, setApplySuccess] = useState("");
  const [jobSaved, setJobSaved] = useState(false);
  const [jobFavorited, setJobFavorited] = useState(false);
  const [saveChecked, setSaveChecked] = useState(false);
  const seekerCanSave = isAuthenticated && viewerRole === "JOB_SEEKER";
  const saveScope = seekerCanSave ? `seeker:${id}` : `closed:${viewerRole ?? ""}`;
  const [trackedSaveScope, setTrackedSaveScope] = useState(saveScope);
  if (trackedSaveScope !== saveScope) {
    setTrackedSaveScope(saveScope);
    setJobSaved(false);
    setJobFavorited(false);
    setSaveChecked(!seekerCanSave && viewerRole !== "JOB_SEEKER");
  }
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const backLink = location.state?.from ? `/jobs?${location.state.from}` : "/jobs";
  const hasApplied = applicationStatus !== "Opened";

  useEffect(() => {
    let cancelled = false;
    const fetchJob = async () => {
      try {
        setLoading(true);
        setErrorMessage("");
        const res = await axios.get(`/api/jobs/${id}`);
        if (cancelled) return;
        setJob(res.data);
      } catch (err) {
        if (cancelled) return;
        setJob(null);
        if (err.response?.status === 404) {
          setErrorMessage("This job is no longer available or does not exist.");
        } else {
          setErrorMessage(err.response?.data?.message || "Failed to load job details.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchJob();
    return () => { cancelled = true; };
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    const fetchViewer = async () => {
      try {
        const res = await axios.get("/api/auth/profile");
        if (cancelled) return;
        setIsAuthenticated(true);
        setViewerRole(res.data.role || null);
      } catch {
        if (cancelled) return;
        setIsAuthenticated(false);
        setViewerRole(null);
      } finally {
        if (!cancelled) setAuthChecked(true);
      }
    };

    void fetchViewer();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!isAuthenticated || viewerRole !== "JOB_SEEKER") {
      return undefined;
    }

    let cancelled = false;
    axios.get("/api/notifications/saved-jobs").then(
      ({ data }) => {
        if (cancelled) return;
        const savedJob = Array.isArray(data) && data.find((item) => String(item.id) === String(id));
        setJobSaved(Boolean(savedJob));
        setJobFavorited(Boolean(savedJob?.is_favorite));
        setSaveChecked(true);
      },
      () => {
        if (!cancelled) {
          setJobSaved(false);
          setJobFavorited(false);
          setSaveChecked(true);
        }
      },
    );
    return () => { cancelled = true; };
  }, [id, isAuthenticated, viewerRole]);

  useEffect(() => {
    if (!isAuthenticated || viewerRole === "RECRUITER") {
      return undefined;
    }

    let cancelled = false;
    const fetchApplicationState = async () => {
      try {
        const [applicationsRes, resumeResult] = await Promise.allSettled([
          axios.get("/api/applications/me"),
          axios.get("/api/resume"),
        ]);
        if (cancelled) return;

        if (applicationsRes.status === "fulfilled" && Array.isArray(applicationsRes.value.data)) {
          const match = applicationsRes.value.data.find(
            (application) => String(application.job_id) === String(id)
          );
          setApplicationStatus(match ? applicationStatusLabel(match.status) : "Opened");
        }

        if (resumeResult.status === "fulfilled") {
          setSavedResume(resumeResult.value.data);
        } else {
          setSavedResume(null);
        }
      } catch {
        if (!cancelled) setSavedResume(null);
      }
    };

    void fetchApplicationState();
    return () => { cancelled = true; };
  }, [id, isAuthenticated, viewerRole]);

  function closeApplyDialog() {
    if (isSubmitting) return;
    setShowApplyDialog(false);
    setApplyError("");
    setCoverLetter("");
    setAttachResume(false);
  }

  function closeWithdrawDialog() {
    if (isWithdrawing) return;
    setShowWithdrawDialog(false);
  }

  async function toggleSavedJob() {
    setSaveError("");
    setIsSaving(true);
    try {
      if (jobSaved) {
        await axios.delete(`/api/notifications/saved-jobs/${id}`);
        setJobSaved(false);
        setJobFavorited(false);
      } else {
        await axios.post(`/api/notifications/saved-jobs/${id}`);
        setJobSaved(true);
        setJobFavorited(false);
      }
    } catch (err) {
      setSaveError(err.response?.data?.message || "Could not update this saved job.");
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleFavorite() {
    setSaveError("");
    setIsSaving(true);
    try {
      const next = !jobFavorited;
      await axios.patch(`/api/notifications/saved-jobs/${id}/favorite`, { isFavorite: next });
      setJobFavorited(next);
    } catch (err) {
      setSaveError(err.response?.data?.message || "Could not update favorite status.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleApplyClick() {
    setApplyError("");
    if (!authChecked) return;

    if (!isAuthenticated) {
      navigate("/login", { state: { from: `/jobs/${id}` } });
      return;
    }

    setShowApplyDialog(true);
  }

  async function handleWithdrawApplication() {
    setApplyError("");
    setIsWithdrawing(true);

    try {
      const res = await axios.delete(`/api/jobs/${id}/apply`);
      setApplicationStatus("Opened");
      setApplySuccess(res.data.message || "Application withdrawn");
      setShowWithdrawDialog(false);
    } catch (err) {
      setApplySuccess("");
      setShowWithdrawDialog(false);
      setApplyError(
        err.response?.data?.message || "Could not withdraw your application. Please try again."
      );
    } finally {
      setIsWithdrawing(false);
    }
  }

  async function handleConfirmApply(event) {
    event.preventDefault();
    setApplyError("");
    setIsSubmitting(true);

    const payload = { coverLetter: coverLetter.trim() };
    if (attachResume && savedResume?.id) {
      payload.resumeId = savedResume.id;
    }

    try {
      const res = await axios.post(`/api/jobs/${id}/apply`, payload);
      setApplicationStatus("Applied");
      setApplySuccess(res.data.message || "Application submitted successfully");
      setShowApplyDialog(false);
      setCoverLetter("");
      setAttachResume(false);
    } catch (err) {
      if (err.response?.status === 401) {
        setShowApplyDialog(false);
        navigate("/login", { state: { from: `/jobs/${id}` } });
        return;
      }

      if (err.response?.status === 409) {
        setApplicationStatus("Applied");
        setApplySuccess("You have already applied for this job.");
        setShowApplyDialog(false);
        return;
      }

      setApplyError(
        err.response?.data?.message || "Could not submit your application. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="job-details-page">
        <div className="job-details-state">
          <div className="job-details-spinner" aria-hidden="true"></div>
          <p>Loading job details...</p>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="job-details-page">
        <Link to={backLink} className="job-details-back">&larr; Back to jobs</Link>
        <div className="job-details-state" role="alert">
          <h2>Job not found</h2>
          <p>{errorMessage}</p>
          <Link to="/jobs" className="job-details-button">Browse all jobs</Link>
        </div>
      </div>
    );
  }

  const canApply = viewerRole !== "RECRUITER";

  return (
    <div className="job-details-page">
      <Link to={backLink} className="job-details-back">&larr; Back to jobs</Link>

      {applySuccess && (
        <output className="job-details-banner success">
          {applySuccess}
        </output>
      )}

      {applyError && !showApplyDialog && (
        <p className="job-details-banner error" role="alert">
          {applyError}
        </p>
      )}

      {saveError && (
        <p className="job-details-banner error" role="alert">
          {saveError}
        </p>
      )}

      <div className="job-details-card">
        <div className="job-details-header">
          <div className="job-details-logo">
            {job.company?.[0]?.toUpperCase()}
          </div>

          <div className="job-details-title">
            <h1>{job.title}</h1>
            <p>{job.company}</p>
          </div>

          <span className={`job-status job-status-${applicationStatus.toLowerCase().replace(" ", "-")}`}>
            {applicationStatus}
          </span>

          {canApply && !hasApplied && (
            <button
              type="button"
              className="job-details-apply"
              onClick={handleApplyClick}
              disabled={!authChecked}
            >
              Apply
            </button>
          )}

          {canApply && hasApplied && (
            <>
              <button type="button" className="job-details-apply" disabled>
                Applied
              </button>
              <button
                type="button"
                className="job-details-withdraw"
                onClick={() => setShowWithdrawDialog(true)}
                disabled={isWithdrawing}
              >
                Cancel application
              </button>
            </>
          )}

          {viewerRole === "JOB_SEEKER" && (
            <>
              <button
                type="button"
                className="job-details-save"
                onClick={toggleSavedJob}
                disabled={!saveChecked || isSaving}
              >
                {jobSaved ? "Unsave job" : "Save job"}
              </button>
              {jobSaved && (
                <button
                  type="button"
                  className="job-details-save"
                  onClick={toggleFavorite}
                  disabled={isSaving}
                  aria-pressed={jobFavorited}
                >
                  {jobFavorited ? "★ Favorited" : "☆ Favorite"}
                </button>
              )}
            </>
          )}
        </div>

        <div className="job-details-meta">
          <div>
            <span>Location</span>
            <strong>{job.location || "Not specified"}</strong>
          </div>
          <div>
            <span>Employment type</span>
            <strong>{job.employment_type || "Not specified"}</strong>
          </div>
          <div>
            <span>Category</span>
            <strong>{job.category || "Not specified"}</strong>
          </div>
          <div>
            <span>Salary</span>
            <strong>{job.salary || "Not listed"}</strong>
          </div>
          {job.application_deadline && (
            <div>
              <span>Application deadline</span>
              <strong>{formatTimestamp(job.application_deadline)}</strong>
            </div>
          )}
        </div>

        {viewerRole === "JOB_SEEKER" && job.application_deadline && (
          <p className="job-details-reminder">
            {jobSaved
              ? "You'll be reminded during the 48 hours before this deadline."
              : "Save this job to be reminded during the 48 hours before the deadline."}
          </p>
        )}

        <section className="job-details-section">
          <h2>Job description</h2>
          <p>{job.description}</p>
        </section>

        <section className="job-details-section">
          <h2>Requirements</h2>
          <p>{job.requirements || "No specific requirements listed."}</p>
        </section>

        <p className="job-details-date">{formatPostedDate(job.created_at)}</p>
      </div>

      {showWithdrawDialog && (
        <FloatingDialog titleId="withdraw-dialog-title" onClose={closeWithdrawDialog}>
          <h2 id="withdraw-dialog-title">Cancel this application?</h2>
          <p>
            This will remove your application for <strong>{job.title}</strong>{" "}
            at <strong>{job.company}</strong>. You can apply again later.
          </p>
          <div className="apply-dialog-actions">
            <button
              type="button"
              className="apply-dialog-cancel"
              onClick={closeWithdrawDialog}
              disabled={isWithdrawing}
            >
              Keep application
            </button>
            <button
              type="button"
              className="job-details-withdraw"
              onClick={handleWithdrawApplication}
              disabled={isWithdrawing}
            >
              {isWithdrawing ? "Removing..." : "Remove application"}
            </button>
          </div>
        </FloatingDialog>
      )}

      {showApplyDialog && (
        <FloatingDialog titleId="apply-dialog-title" onClose={closeApplyDialog}>
          <h2 id="apply-dialog-title">Apply for this job</h2>
          <p>
            You are applying to <strong>{job.title}</strong> at{" "}
            <strong>{job.company}</strong>. Cover letter and resume are optional.
            Submit or cancel.
          </p>

          <form onSubmit={handleConfirmApply}>
            <label htmlFor="coverLetter">Cover letter (optional)</label>
            <textarea
              id="coverLetter"
              name="coverLetter"
              rows="5"
              maxLength="2000"
              value={coverLetter}
              onChange={(event) => setCoverLetter(event.target.value)}
              placeholder="Add a short note to the recruiter"
            />

            <label className="apply-resume-option">
              <input
                type="checkbox"
                checked={attachResume}
                disabled={!savedResume}
                onChange={(event) => setAttachResume(event.target.checked)}
              />
              {savedResume
                ? `Attach resume (${savedResume.originalFilename})`
                : "No resume on file (optional)"}
            </label>

            {applyError && (
              <p className="apply-dialog-error">
                {applyError}
              </p>
            )}

            <div className="apply-dialog-actions">
              <button
                type="button"
                className="apply-dialog-cancel"
                onClick={closeApplyDialog}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="apply-dialog-submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Submitting..." : "Submit application"}
              </button>
            </div>
          </form>
        </FloatingDialog>
      )}
    </div>
  );
}

export default JobDetails;
