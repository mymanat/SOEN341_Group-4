import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import Notifications from "./Notifications";
import "./Navbar.css";

function Navbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const isSignedIn = user !== null;
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    axios.get("/api/auth/profile").then(
      ({ data }) => { if (!cancelled) setUser(data); },
      (error) => {
        if (!cancelled && error.response?.status === 401) setUser(null);
      },
    );
    return () => { cancelled = true; };
  }, [pathname]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    setErrorMessage("");
    try {
      await axios.post("/api/auth/logout");
      setUser(null);
      navigate("/login", { replace: true });
    } catch {
      setErrorMessage("Unable to log out. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">CareerConnect</Link>
        <nav className="navbar-links">
          <Link to="/">Home</Link>
          <Link to="/jobs">Jobs</Link>
<<<<<<< HEAD
          <Link to="/resume">Resume</Link>
          <Link to="/profile">Profile</Link>
          {user?.role === "JOB_SEEKER" && <Link to="/dashboard">Insights</Link>}
          {user?.role === "RECRUITER" && <Link to="/recruiter/dashboard">Dashboard</Link>}
=======
          {user?.role === "JOB_SEEKER" && <Link to="/resume">Resume</Link>}
          <Link to="/profile">Profile</Link>
          {user?.role === "JOB_SEEKER" && <Link to="/recommendations">Recommended</Link>}
          {user?.role === "JOB_SEEKER" && <Link to="/dashboard">Dashboard</Link>}
          {user?.role === "RECRUITER" && <Link to="/recruiter/dashboard">Dashboard</Link>}
          {user?.role === "RECRUITER" && <Link to="/recruiter/candidates" reloadDocument>Candidates</Link>}
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
          {isSignedIn && <Notifications />}
          {isSignedIn ? (
            <button
              type="button"
              className="logout-button"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? "Logging out..." : "Logout"}
            </button>
          ) : (
            <>
              <Link to="/login" className="login-link">Login</Link>
              <Link to="/register" className="register-button">Get Started</Link>
            </>
          )}
        </nav>
      </div>
      {errorMessage && <p className="navbar-error" role="alert">{errorMessage}</p>}
    </header>
  );
}

export default Navbar;
