<<<<<<< HEAD
=======
import { useState } from "react";
import { displaySalary } from "../utils/salary";
import FavoriteButton from "./FavoriteButton";
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
import { Link } from "react-router-dom";
import { applicationStatusLabel, formatPostedDate } from "../utils/jobs";
import "./JobCard.css";

<<<<<<< HEAD
function JobCard({ job, searchQuery, applicationStatus = "Opened" }) {
=======
function JobCard({ job, searchQuery, applicationStatus = "Opened", showFavorite, saved, favorite, onFavorite }) {
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  async function toggleFavorite() {
    setUpdating(true);
    setError("");
    try {
      await onFavorite(job.id, !favorite);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update this favorite.");
    } finally {
      setUpdating(false);
    }
  }

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  const status = applicationStatusLabel(applicationStatus);
  const statusClass = status.toLowerCase().replace(" ", "-");

  return (
<<<<<<< HEAD
    <Link
      to={`/jobs/${job.id}`}
      state={{ from: searchQuery }}
      className="job-card"
    >
      <div className="job-card-header">
        <div className="job-card-logo">
          {job.company?.[0]?.toUpperCase()}
        </div>

        <div>
          <h3>{job.title}</h3>
          <p className="job-card-company">{job.company}</p>
        </div>

        <span className={`job-status job-status-${statusClass}`}>{status}</span>
      </div>

      <div className="job-tags">
        {job.location && <span className="job-tag">{job.location}</span>}
        {job.employment_type && (
          <span className="job-tag job-tag-type">{job.employment_type}</span>
        )}
        {job.category && <span className="job-tag">{job.category}</span>}
      </div>

      <p className="job-card-description">{job.description}</p>

      <div className="job-card-footer">
        <span className="job-card-salary">{job.salary || "Salary not listed"}</span>
        <span className="job-card-date">{formatPostedDate(job.created_at)}</span>
      </div>
    </Link>
=======
    <div className="job-card-wrapper">
      <Link
        to={`/jobs/${job.id}`}
        state={{ from: searchQuery }}
        className="job-card"
      >
        <div className="job-card-header">
          <div className="job-card-logo">
            {job.company?.[0]?.toUpperCase()}
          </div>

          <div>
            <h3>{job.title}</h3>
            <p className="job-card-company">{job.company}</p>
          </div>

          <span className={`job-status job-status-${statusClass}`}>{status}</span>
        </div>

        <div className="job-tags">
          {job.location && <span className="job-tag">{job.location}</span>}
          {job.employment_type && (
            <span className="job-tag job-tag-type">{job.employment_type}</span>
          )}
          {job.category && <span className="job-tag">{job.category}</span>}
        </div>

        <p className="job-card-description">{job.description}</p>

        <div className="job-card-footer">
          <span className="job-card-salary">{displaySalary(job.salary) || "Salary not listed"}</span>
          <span className="job-card-date">{formatPostedDate(job.created_at)}</span>
        </div>
      </Link>
      {showFavorite && (
        <FavoriteButton pressed={favorite} saved={saved} disabled={updating} onClick={toggleFavorite} />
      )}
      {error && <p role="alert">{error}</p>}
    </div>
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  );
}

export default JobCard;
