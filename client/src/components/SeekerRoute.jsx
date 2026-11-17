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
        <p>Loading your dashboard...</p>
      </section>
    );
  }
  if (access === "denied") {
    return (
      <section className="jobs-state" aria-live="polite">
        <h1>Job seeker access required</h1>
        <p>Sign in with a job seeker account to see your application dashboard.</p>
        <Link className="jobs-button-primary" to="/profile">Back to profile</Link>
      </section>
    );
  }

  return (
    <section className="jobs-state" aria-live="polite">
      <h1>Unable to load your dashboard</h1>
      <p role="alert">We could not check your account. Please try again.</p>
      <button className="jobs-button-secondary" onClick={() => {
        setAccess("loading");
        setAttempt((value) => value + 1);
      }}>Try again</button>
    </section>
  );
}

export default SeekerRoute;
