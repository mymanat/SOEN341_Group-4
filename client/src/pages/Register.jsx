import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import "./Register.css";

const REGISTER_URL = "/api/auth/register";

const initialForm = {
  firstName: "",
  lastName: "",
  userName: "",
  email: "",
  password: "",
  confirmPassword: "",
  role: "JOB_SEEKER",
};

function Register() {
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: "" }));
    setSubmitError("");
    setSuccessMessage("");
  }

  function validate() {
    const errors = {};

    if (!form.firstName.trim()) {
      errors.firstName = "First name is required.";
    }

    if (!form.lastName.trim()) {
      errors.lastName = "Last name is required.";
    }

    if (!form.userName.trim()){
      errors.userName = "Username is required.";
    }

    if (!form.email.trim()) {
      errors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errors.email = "Enter a valid email address.";
    }

    if (!form.password) {
      errors.password = "Password is required.";
    } else if (form.password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
    }

    if (!form.confirmPassword) {
      errors.confirmPassword = "Confirm your password.";
    } else if (form.password !== form.confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    if (!form.role) {
      errors.role = "Choose an account type.";
    }

    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError("");
    setSuccessMessage("");

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      await axios.post(REGISTER_URL, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        userName: form.userName.trim().toLowerCase(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role: form.role,
      });

      setSuccessMessage("Account created. Head to the sign in page to log in.");
      setForm(initialForm);
    } catch (error) {
      if (error.response?.data?.message) {
        setSubmitError(error.response.data.message);
      } else if (error.response) {
        setSubmitError("Registration failed. Please try again.");
      } else {
        setSubmitError(
          "Could not reach the server. The registration API may not be ready yet."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="register-page">
      <div className="register-header">
        <p className="page-label">Create account</p>
        <h1>Sign up for CareerConnect</h1>
        <p>
          Create a job seeker or recruiter account to start managing your
          career search in one place.
        </p>
      </div>

      <div className="register-card">
        <form className="register-form" onSubmit={handleSubmit} noValidate>
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="firstName">First name</label>
              <input
                id="firstName"
                name="firstName"
                type="text"
                autoComplete="given-name"
                value={form.firstName}
                onChange={handleChange}
                className={fieldErrors.firstName ? "error" : ""}
              />
              {fieldErrors.firstName && (
                <span className="field-error">{fieldErrors.firstName}</span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="lastName">Last name</label>
              <input
                id="lastName"
                name="lastName"
                type="text"
                autoComplete="family-name"
                value={form.lastName}
                onChange={handleChange}
                className={fieldErrors.lastName ? "error" : ""}
              />
              {fieldErrors.lastName && (
                <span className="field-error">{fieldErrors.lastName}</span>
              )}
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="userName">Username</label>
            <input
              id="userName"
              name="userName"
              type="text"
              autoComplete="username"
              value={form.userName}
              onChange={handleChange}
              className={fieldErrors.userName ? "error" : ""}
            />
            {fieldErrors.userName && (
              <span className="field-error">{fieldErrors.userName}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              className={fieldErrors.email ? "error" : ""}
            />
            {fieldErrors.email && (
              <span className="field-error">{fieldErrors.email}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="role">Account type</label>
            <select
              id="role"
              name="role"
              value={form.role}
              onChange={handleChange}
              className={fieldErrors.role ? "error" : ""}
            >
              <option value="JOB_SEEKER">Job seeker</option>
              <option value="RECRUITER">Recruiter</option>
            </select>
            {fieldErrors.role && (
              <span className="field-error">{fieldErrors.role}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
              className={fieldErrors.password ? "error" : ""}
            />
            {fieldErrors.password && (
              <span className="field-error">{fieldErrors.password}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="confirmPassword">Confirm password</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={handleChange}
              className={fieldErrors.confirmPassword ? "error" : ""}
            />
            {fieldErrors.confirmPassword && (
              <span className="field-error">{fieldErrors.confirmPassword}</span>
            )}
          </div>

          {submitError && (
            <p className="form-message error" role="alert">
              {submitError}
            </p>
          )}

          {successMessage && (
            <p className="form-message success" role="status">
              {successMessage}
            </p>
          )}

          <button className="register-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="login-redirect">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
