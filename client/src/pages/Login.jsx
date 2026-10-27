import { useState } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import "./Login.css";

const LOGIN_URL = "/api/auth/login";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from;
  const [errorMessage, setErrorMessage] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    try {
      // Send login request to the server
      const response = await axios.post(LOGIN_URL, {
        email: email.trim().toLowerCase(),
        password: password,
      });

      const destination = response.data.user.role === "RECRUITER" ? "/recruiter/dashboard" : "/profile";
      navigate(redirectTo || destination, { replace: true });
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Unable to sign in. Please try again.");
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <p className="login-label">Welcome back</p>

          <h1>Sign in to CareerConnect</h1>

          <p>
            Access your profile, applications, resumes, and job-search tools.
          </p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          {errorMessage && <p role="alert">{errorMessage}</p>}
          <div className="form-group">
            <label htmlFor="email">Email address</label>

            <input
              id="email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <div className="password-label-row">
              <label htmlFor="password">Password</label>

              <a href="#" className="forgot-password">
                Forgot password?
              </a>
            </div>

            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          <div className="login-options">
            <label className="remember-me">
              <input type="checkbox" />
              <span>Remember me</span>
            </label>
          </div>

          <button className="login-button" type="submit">
            Sign in
          </button>
        </form>

        <div className="signup-section">
          <span>Don't have an account?</span>
          <a href="/register">Create an account</a>
        </div>
      </div>
    </div>
  );
}

export default Login;