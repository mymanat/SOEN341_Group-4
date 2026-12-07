import { useEffect, useState } from "react";
import { Link, Navigate, Outlet } from "react-router-dom";
import axios from "axios";
import "../pages/JobSearch.css";

function SeekerRoute() {
  const [access, setAccess] = useState("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    axios.get("/api/auth/profile").then(
      ({ data }) => {
        if (!cancelled) setAccess(data.role === "JOB_SEEKER" ? "allowed" : "denied");
      },
      (error) => {
        if (!cancelled) setAccess(error.response?.status === 401 ? "login" : "error");
      },
    );
    return () => { cancelled = true; };
  }, [attempt]);

  if (access === "login") return <Navigate to="/login" replace />;
  if (access === "allowed") return <Outlet />;
  if (access === "loading") {
    return (
      <section className="jobs-state" aria-live="polite">
        <div className="jobs-spinner" aria-hidden="true" />
<<<<<<< HEAD
        <p>Loading your dashboard...</p>
=======
        <p>Checking your account...</p>
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
      </section>
    );
  }
  if (access === "denied") {
    return (
      <section className="jobs-state" aria-live="polite">
        <h1>Job seeker access required</h1>
<<<<<<< HEAD
        <p>Sign in with a job seeker account to see your application dashboard.</p>
=======
        <p>Sign in with a job seeker account to view this page.</p>
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
        <Link className="jobs-button-primary" to="/profile">Back to profile</Link>
      </section>
    );
  }

  return (
    <section className="jobs-state" aria-live="polite">
<<<<<<< HEAD
      <h1>Unable to load your dashboard</h1>
=======
      <h1>Unable to verify your account</h1>
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
      <p role="alert">We could not check your account. Please try again.</p>
      <button className="jobs-button-secondary" onClick={() => {
        setAccess("loading");
        setAttempt((value) => value + 1);
      }}>Try again</button>
    </section>
  );
}

export default SeekerRoute;
