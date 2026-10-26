import { Link } from "react-router-dom";
import { applicationStatusLabel, formatPostedDate } from "../utils/jobs";
import "./JobCard.css";

function JobCard({ job, searchQuery, applicationStatus = "Opened" }) {
  const status = applicationStatusLabel(applicationStatus);
  const statusClass = status.toLowerCase().replace(" ", "-");

  return (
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
  );
}

export default JobCard;
