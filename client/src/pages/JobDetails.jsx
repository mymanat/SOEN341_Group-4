import { useState, useEffect } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import axios from "axios";
import { formatPostedDate } from "../utils/jobs";
import "./JobDetails.css";

function JobDetails() {
  const { id } = useParams();
  const location = useLocation();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Return to the same search results the user came from
  const backLink = location.state?.from ? `/jobs?${location.state.from}` : "/jobs";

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

    fetchJob();
    return () => { cancelled = true; };
  }, [id]);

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

  return (
    <div className="job-details-page">
      <Link to={backLink} className="job-details-back">&larr; Back to jobs</Link>

      <div className="job-details-card">
        <div className="job-details-header">
          <div className="job-details-logo">
            {job.company?.[0]?.toUpperCase()}
          </div>

          <div className="job-details-title">
            <h1>{job.title}</h1>
            <p>{job.company}</p>
          </div>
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
        </div>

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
    </div>
  );
}

export default JobDetails;
