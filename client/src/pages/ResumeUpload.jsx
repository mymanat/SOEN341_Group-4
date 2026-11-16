import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./ResumeUpload.css";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const handleApiError = (error, fallbackMessage, navigate, setMessage) => {
  if (error.response?.status === 401) {
    navigate("/login", { replace: true });
  } else if (error.response?.status === 403) {
    navigate("/profile", { replace: true });
  } else {
    setMessage({
      type: "error",
      text: error.response?.data?.message || fallbackMessage,
    });
  }
};

function ResumeUpload() {
  const navigate = useNavigate();
  const fileInput = useRef(null);
  const [resume, setResume] = useState(null);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [feedback, setFeedback] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    axios.get("/api/resume")
      .then((response) => {
        setResume(response.data);
        return axios.get("/api/resume/feedback").catch((err) => {
          if (err.response?.status === 404) return null;
          throw err;
        });
      })
      .then((feedbackRes) => {
        if (feedbackRes?.data) setFeedback(feedbackRes.data);
      })
      .catch((error) => {
        if (error.response?.status === 404) {
          setResume(null);
        } else {
          handleApiError(error, "Failed to load resume.", navigate, setMessage);
        }
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  const validateAndSetFile = (selectedFile, inputEl = null) => {
    setMessage({ type: "", text: "" });
    if (!selectedFile) {
      setFile(null);
      return;
    }

    const extension = selectedFile.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx"].includes(extension)) {
      setFile(null);
      if (inputEl) inputEl.value = "";
      setMessage({ type: "error", text: "Choose a PDF or DOCX file." });
    } else if (selectedFile.size > MAX_FILE_SIZE) {
      setFile(null);
      if (inputEl) inputEl.value = "";
      setMessage({ type: "error", text: "Resume must be 5 MB or smaller." });
    } else {
      setFile(selectedFile);
    }
  };

  const handleFileChange = (event) => {
    validateAndSetFile(event.target.files?.[0] || null, event.target);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const droppedFile = event.dataTransfer.files?.[0] || null;
    validateAndSetFile(droppedFile, fileInput.current);
  };

  const handleUpload = async (event) => {
    event.preventDefault();
    if (!file) {
      setMessage({ type: "error", text: "Choose a PDF or DOCX resume first." });
      return;
    }

    const formData = new FormData();
    formData.append("resume", file);
    setUploading(true);
    setMessage({ type: "", text: "" });

    try {
      const response = await axios.post("/api/resume", formData);
      setResume(response.data.resume);
      setFeedback(null);
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setMessage({ type: "success", text: response.data.message });
    } catch (error) {
      handleApiError(error, "Failed to upload resume.", navigate, setMessage);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete your current resume?")) return;

    try {
      const response = await axios.delete("/api/resume");
      setResume(null);
      setFeedback(null);
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setMessage({ type: "success", text: response.data.message });
    } catch (error) {
      handleApiError(error, "Failed to delete resume.", navigate, setMessage);
    }
  };

  const handleRequestFeedback = async () => {
    setAnalyzing(true);
    setMessage({ type: "", text: "" });

    try {
      const response = await axios.post("/api/resume/feedback");
      setFeedback(response.data.feedback);
      setMessage({ type: "success", text: response.data.message });
    } catch (error) {
      handleApiError(error, "Failed to generate AI resume feedback.", navigate, setMessage);
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) return <div className="resume-page"><p>Loading resume...</p></div>;

  return (
    <div className="resume-page">
      <p className="resume-label">Resume Management</p>
      <div className="resume-card">
        <div className="resume-header">
          <h1>{resume ? "Current Resume" : "Upload Resume"}</h1>
        </div>

        {resume && (
          <div className="current-resume-summary">
            <a className="current-resume-name" href="/api/resume/download" title="Download current resume">
              {resume.originalFilename}
            </a>
            <div className="resume-action-row">
              <button
                className="ai-feedback-button"
                type="button"
                onClick={handleRequestFeedback}
                disabled={analyzing}
              >
                {analyzing ? "Analyzing Resume..." : feedback ? "Re-Analyze with AI" : "Analyze Resume with AI"}
              </button>
              <button className="delete-resume-button" type="button" onClick={handleDelete}>
                Delete
              </button>
            </div>
          </div>
        )}

        <form
          className={`resume-upload-panel ${isDragging ? "dragging" : ""}`}
          onSubmit={handleUpload}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {message.text && (
            <p
              className={`resume-status-banner ${message.type === "error" ? "error" : "success"}`}
              role={message.type === "error" ? "alert" : "status"}
            >
              {message.text}
            </p>
          )}
          <p className="selected-file-name">
            {file?.name || "Drag & drop your resume here, or choose a file"}
          </p>
          <input
            ref={fileInput}
            className="resume-file-input"
            id="resume-file"
            type="file"
            name="resume"
            accept=".pdf,.docx"
            onChange={handleFileChange}
          />
          <label className="choose-file-button" htmlFor="resume-file">Choose File</label>
          <span className="resume-file-constraints">PDF or DOCX, maximum 5 MB</span>
          {file && (
            <button type="submit" disabled={uploading}>
              {uploading ? "Uploading..." : "Upload Resume"}
            </button>
          )}
        </form>

        {feedback && (
          <section className="ai-feedback-card" aria-label="AI Resume Feedback">
            <div className="ai-feedback-header">
              <div>
                <span className="ai-tag">AI Career Coach</span>
                <h2>Resume Review Report</h2>
                <p className="ai-feedback-disclaimer">
                  AI-assisted recommendations to help strengthen your resume.
                </p>
              </div>
              <div className="ai-score-badge">
                <span className="ai-score-number">{feedback.overallScore}</span>
                <span className="ai-score-label">/ 100</span>
              </div>
            </div>

            <p className="ai-feedback-summary">{feedback.summary}</p>

            <div className="ai-feedback-columns">
              <div className="ai-feedback-box strengths-box">
                <h3>Key Strengths</h3>
                <ul>
                  {feedback.strengths.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="ai-feedback-box improvements-box">
                <h3>Recommended Improvements</h3>
                <ul>
                  {feedback.improvements.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default ResumeUpload;