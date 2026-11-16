import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import JobPostingForm from "../components/JobPostingForm";

function EditJob() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    axios.get(`/api/recruiter/jobs/${id}`).then(
      ({ data }) => {
        if (!cancelled) setResult({ id, job: data });
      },
      (error) => {
        if (cancelled) return;
        if (error.response?.status === 401) {
          navigate("/login", { replace: true });
          return;
        }
        const message = error.response?.data?.message;
        setResult({ id, error: typeof message === "string" ? message : "We could not load this posting. Please try again." });
      },
    );
    return () => { cancelled = true; };
  }, [id, attempt, navigate]);

  if (result?.id === id && result.job) {
    return <JobPostingForm key={id} job={result.job} />;
  }

  return (
    <div className="recruiter-page create-job-page">
      <Link className="recruiter-text-link create-job-back" to="/recruiter/dashboard">Back to your postings</Link>
      <header className="recruiter-header"><h1>Edit a job posting</h1></header>
      <div className="recruiter-state">
        {result?.id === id && result.error ? (
          <>
            <p role="alert">{result.error}</p>
            <button className="recruiter-button recruiter-button-secondary" onClick={() => {
              setResult(null);
              setAttempt((value) => value + 1);
            }}>Try again</button>
          </>
        ) : <output>Loading your posting...</output>}
      </div>
    </div>
  );
}

export default EditJob;
