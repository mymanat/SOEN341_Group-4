import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { CATEGORIES, EMPLOYMENT_TYPES } from "../utils/jobs";
<<<<<<< HEAD
=======
import { AMOUNT_PATTERN, PAY_FREQUENCIES, formatSalary, parseSalary } from "../utils/salary";
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
import "../pages/RecruiterDashboard.css";
import "../pages/CreateJob.css";

const INITIAL_FORM = {
  title: "", company: "", location: "", employment_type: "",
<<<<<<< HEAD
  category: "", salary: "", description: "", requirements: "",
=======
  category: "", description: "", requirements: "",
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
};

function JobPostingForm({ job }) {
  const isEditing = Boolean(job);
  const navigate = useNavigate();
  const submitLabel = isEditing ? "Save changes" : "Publish posting";
  const submittingLabel = isEditing ? "Saving..." : "Publishing...";
  const [form, setForm] = useState(() => Object.fromEntries(
    Object.keys(INITIAL_FORM).map((field) => [field, job?.[field] ?? ""]),
  ));
<<<<<<< HEAD
=======
  const existingSalary = parseSalary(job?.salary);
  const [amount, setAmount] = useState(existingSalary?.amount ?? "");
  const [frequency, setFrequency] = useState(existingSalary?.frequency ?? "");
  const [keepLegacySalary, setKeepLegacySalary] = useState(Boolean(job?.salary && !existingSalary));
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    setErrorMessage("");
    const payload = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()]));
    if (!payload.title || !payload.company || !payload.description) {
      setErrorMessage("Enter a job title, company name, and description. These fields cannot be blank.");
      return;
    }
<<<<<<< HEAD
=======
    payload.salary = keepLegacySalary ? job.salary : "";
    if (amount) {
      if (!new RegExp(`^${AMOUNT_PATTERN}$`).test(amount) || !Object.hasOwn(PAY_FREQUENCIES, frequency)) {
        setErrorMessage("Enter a salary amount and select a pay frequency.");
        return;
      }
      payload.salary = formatSalary(amount, frequency);
    }
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    setIsSubmitting(true);
    try {
      if (isEditing) {
        await axios.put(`/api/recruiter/jobs/${job.id}`, payload);
      } else {
        await axios.post("/api/recruiter/jobs", payload);
      }
      navigate("/recruiter/dashboard", {
        replace: true,
        state: isEditing ? { postingUpdated: true } : { postingCreated: true },
      });
    } catch (error) {
      if (error.response?.status === 401) {
        navigate("/login", { replace: true });
        return;
      }
      const message = error.response?.data?.message;
      const fallback = isEditing
        ? "We could not save your changes. Please try again."
        : "We could not publish your posting. Your details are still here; please try again.";
      setErrorMessage(typeof message === "string" ? message : fallback);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="recruiter-page create-job-page">
      <Link className="recruiter-text-link create-job-back" to="/recruiter/dashboard">← Back to your postings</Link>
      <header className="recruiter-header">
        <div>
          <p className="recruiter-label">Recruiter workspace</p>
          <h1>{isEditing ? "Edit a job posting" : "Create a job posting"}</h1>
          <p>{isEditing ? "Update the role details for this posting." : "Tell candidates about the role and what makes your team a great fit."}</p>
        </div>
      </header>
      <form className="create-job-card" onSubmit={handleSubmit}>
        <p className="create-job-required">Fields marked with * are required.</p>
        {errorMessage && <p className="recruiter-notice recruiter-notice-error" role="alert">{errorMessage}</p>}
        <fieldset className="create-job-fields" disabled={isSubmitting}>
          <legend>Role details</legend>
          <div className="create-job-grid">
            <div className="create-job-field">
              <label htmlFor="job-title">Job title *</label>
              <input id="job-title" name="title" value={form.title} onChange={handleChange} placeholder="e.g. Frontend Developer" maxLength={150} required />
            </div>
            <div className="create-job-field">
              <label htmlFor="job-company">Company *</label>
              <input id="job-company" name="company" value={form.company} onChange={handleChange} placeholder="Your company name" maxLength={150} required />
            </div>
            <div className="create-job-field">
              <label htmlFor="job-location">Location</label>
              <input id="job-location" name="location" value={form.location} onChange={handleChange} placeholder="e.g. Montreal, QC or Remote" maxLength={100} />
            </div>
            <div className="create-job-field">
              <label htmlFor="job-employment-type">Employment type</label>
              <select id="job-employment-type" name="employment_type" value={form.employment_type} onChange={handleChange}>
                <option value="">Select a type</option>
                {job?.employment_type && !EMPLOYMENT_TYPES.includes(job.employment_type) && (
                  <option value={job.employment_type}>{job.employment_type}</option>
                )}
                {EMPLOYMENT_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </div>
            <div className="create-job-field">
              <label htmlFor="job-category">Category</label>
              <select id="job-category" name="category" value={form.category} onChange={handleChange}>
                <option value="">Select a category</option>
                {job?.category && !CATEGORIES.includes(job.category) && (
                  <option value={job.category}>{job.category}</option>
                )}
                {CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </div>
<<<<<<< HEAD
            <div className="create-job-field">
              <label htmlFor="job-salary">Salary</label>
              <input id="job-salary" name="salary" value={form.salary} onChange={handleChange} placeholder="e.g. CAD 65,000–80,000 / year" maxLength={100} aria-describedby="salary-hint" />
              <span id="salary-hint" className="create-job-hint">Include the currency and pay period.</span>
            </div>
=======
            {keepLegacySalary ? (
              <div className="create-job-field">
                <span>Salary</span>
                <span>{job.salary}</span>
                <button type="button" className="recruiter-button recruiter-button-secondary" onClick={() => setKeepLegacySalary(false)}>
                  Change salary
                </button>
              </div>
            ) : (
              <div className="create-job-salary">
                <div className="create-job-field">
                  <label htmlFor="job-salary">Salary (CAD)</label>
                  <input id="job-salary" inputMode="decimal" pattern={AMOUNT_PATTERN} maxLength={30}
                    value={amount} onChange={(event) => setAmount(event.target.value)}
                    placeholder="85,000" title="Enter an amount with up to two decimal places" />
                </div>
                <div className="create-job-field">
                  <label htmlFor="job-frequency">Pay frequency</label>
                  <select id="job-frequency" value={frequency} required={Boolean(amount)}
                    onChange={(event) => setFrequency(event.target.value)}>
                    <option value="">Select frequency</option>
                    {Object.entries(PAY_FREQUENCIES).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
          </div>
        </fieldset>
        <fieldset className="create-job-fields" disabled={isSubmitting}>
          <legend>About the opportunity</legend>
          <div className="create-job-field">
            <label htmlFor="job-description">Job description *</label>
            <textarea id="job-description" name="description" value={form.description} onChange={handleChange} rows={7} maxLength={6000} required placeholder="Describe the role, day-to-day responsibilities, and your team." />
          </div>
          <div className="create-job-field">
            <label htmlFor="job-requirements">Requirements</label>
            <textarea id="job-requirements" name="requirements" value={form.requirements} onChange={handleChange} rows={5} maxLength={3000} placeholder="List the skills, experience, or qualifications candidates should bring." />
          </div>
        </fieldset>
        <footer className="create-job-footer">
          {!isEditing && <p>Publishing makes this role visible to job seekers.</p>}
          <div className="create-job-actions">
            <button type="button" className="recruiter-button recruiter-button-secondary" disabled={isSubmitting} onClick={() => navigate("/recruiter/dashboard")}>Cancel</button>
            <button type="submit" className="recruiter-button recruiter-button-primary" disabled={isSubmitting}>{isSubmitting ? submittingLabel : submitLabel}</button>
          </div>
        </footer>
      </form>
    </div>
  );
}

export default JobPostingForm;
