import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { textList, topRecommendations } from "../utils/recommendations";
import "./JobRecommendations.css";

function errorState(err) {
  const status = err.response?.status;
  const message = err.response?.data?.message;

  if (status === 401) {
    return {
      title: "Sign in to see recommendations",
      text: "Log in with your job seeker account to get jobs matched to your profile.",
      link: { to: "/login", label: "Log in" },
    };
  }
  if (status === 403) {
    return {
      title: "Job seeker access required",
      text: "Job recommendations are only available to job seeker accounts.",
      link: { to: "/", label: "Back to home" },
    };
  }
  if (status === 404) {
    return {
      title: "Complete your profile first",
      text: message || "Add your skills and experience so we can match you with jobs.",
      link: { to: "/profile", label: "Go to profile" },
    };
  }
  if (status === 422) {
    return {
      title: "We could not read your resume",
      text: message || "Upload a resume with readable text to improve your matches.",
      link: { to: "/resume", label: "Upload resume" },
    };
  }
  return {
    title: "Unable to load recommendations",
    text: message || "Something went wrong. Please try again.",
    retry: true,
  };
}

function TagGroup({ label, items, variant }) {
  return (
    <div className="rec-group">
      <span className="rec-group-label">{label}</span>
      <ul className="rec-skills" aria-label={label}>
        {items.map((item) => (
          <li key={item} className={`rec-skill rec-skill-${variant}`}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function MatchDetails({ job }) {
  const matching = textList(job.matchingSkills);
  const missing = textList(job.missingSkills);
  const qualifications = textList(job.matchingQualifications);
  const additional = textList(job.additionalSkills);
  const isAi = job.matchingMethod === "ai-assisted";

  return (
    <div className="rec-details">
      {job.explanation && (
        <div className="rec-explanation">
          <span className="rec-group-label">
            {isAi ? "AI explanation" : "Match summary"}
          </span>
          <p>{job.explanation}</p>
        </div>
      )}

      {matching.length === 0 && missing.length === 0 && (
        <p className="rec-skills-empty">No skills listed</p>
      )}
      {matching.length > 0 && (
        <TagGroup label="Required skills you have" items={matching} variant="match" />
      )}
      {missing.length > 0 && (
        <TagGroup label="Required skills you are missing" items={missing} variant="missing" />
      )}
      {qualifications.length > 0 && (
        <TagGroup label="Matching qualifications" items={qualifications} variant="match" />
      )}
      {additional.length > 0 && (
        <TagGroup label="Additional requirements" items={additional} variant="extra" />
      )}
    </div>
  );
}

function MatchScore({ score }) {
  const percent = Math.min(100, Math.max(0, Math.round(Number(score) || 0)));

  return (
    <div className="rec-match">
      <span className="rec-score">{`${percent}% match`}</span>
      <div className="rec-meter" aria-hidden="true">
        <span className="rec-meter-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function JobRecommendations() {
  const [status, setStatus] = useState("loading");
  const [recommendations, setRecommendations] = useState([]);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    axios.get("/api/jobs/recommendations").then(
      ({ data }) => {
        if (cancelled) return;
        setRecommendations(topRecommendations(data?.recommendations));
        setStatus("ready");
      },
      (err) => {
        if (cancelled) return;
        setError(errorState(err));
        setStatus("error");
      },
    );
    return () => { cancelled = true; };
  }, [attempt]);

  const retry = () => {
    setStatus("loading");
    setError(null);
    setAttempt((value) => value + 1);
  };

  return (
    <div className="rec-page">
      <header className="rec-header">
        <p className="rec-eyebrow">AI-powered</p>
        <h1>Recommended Jobs</h1>
        <p>Your top job matches, based on your profile and resume.</p>
      </header>

      <section className="rec-section" aria-labelledby="rec-heading" aria-live="polite">
        <h2 id="rec-heading">Top matches for you</h2>

        {status === "loading" && (
          <div className="rec-state">
            <div className="rec-spinner" aria-hidden="true" />
            <p>Finding jobs that match your skills...</p>
          </div>
        )}

        {status === "error" && error && (
          <div className="rec-state" role="alert">
            <h3>{error.title}</h3>
            <p>{error.text}</p>
            {error.link && (
              <Link className="rec-button" to={error.link.to}>{error.link.label}</Link>
            )}
            {error.retry && (
              <button type="button" className="rec-button" onClick={retry}>Try again</button>
            )}
          </div>
        )}

        {status === "ready" && recommendations.length === 0 && (
          <div className="rec-state">
            <h3>No strong matches yet</h3>
            <p>
              We could not find open jobs that match your skills right now. Add more skills
              to your profile or browse all jobs.
            </p>
            <div className="rec-state-actions">
              <Link className="rec-button" to="/profile">Update profile</Link>
              <Link className="rec-button rec-button-secondary" to="/jobs">Browse jobs</Link>
            </div>
          </div>
        )}

        {status === "ready" && recommendations.length > 0 && (
          <ol className="rec-list">
            {recommendations.map((job, index) => (
              <li key={job.jobId} className="rec-card">
                <span className="rec-rank" aria-label={`Rank ${index + 1}`}>
                  {index + 1}
                </span>
                <div className="rec-card-main">
                  <Link to={`/jobs/${job.jobId}`} className="rec-card-title">
                    {job.title}
                  </Link>
                  <span className="rec-card-meta">
                    {[job.company, job.location].filter(Boolean).join(" · ")}
                  </span>
                  <MatchDetails job={job} />
                </div>
                <MatchScore score={job.matchScore} />
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

export default JobRecommendations;
