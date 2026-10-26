import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./ResumeUpload.css";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function ResumeUpload() {
  const navigate = useNavigate();
  const fileInput = useRef(null);
  const [resume, setResume] = useState(null);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  // Load the signed-in user's resume so the page can show the empty or current-resume state.
  useEffect(() => {
    axios.get("/api/resume")
      .then((response) => setResume(response.data))
      .catch((error) => {
        if (error.response?.status === 401) {
          navigate("/login", { replace: true });
        } else if (error.response?.status === 403) {
          navigate("/profile", { replace: true });
        } else if (error.response?.status === 404) {
          setResume(null);
        } else {
          setMessage({
            type: "error",
            text: error.response?.data?.message || "Failed to load resume.",
          });
        }
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  // Give quick feedback before sending the file; the server repeats these checks for security.
  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0] || null;
    setFile(selectedFile);
    setMessage({ type: "", text: "" });

    if (!selectedFile) return;

    const extension = selectedFile.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx"].includes(extension)) {
      setFile(null);
      event.target.value = "";
      setMessage({ type: "error", text: "Choose a PDF or DOCX file." });
    } else if (selectedFile.size > MAX_FILE_SIZE) {
      setFile(null);
      event.target.value = "";
      setMessage({ type: "error", text: "Resume must be 5 MB or smaller." });
    }
  };

  // Send the selected file as multipart form data; the API creates or replaces this user's resume.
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
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setMessage({ type: "success", text: response.data.message });
    } catch (error) {
      if (error.response?.status === 401) {
        navigate("/login", { replace: true });
      } else if (error.response?.status === 403) {
        navigate("/profile", { replace: true });
      } else {
        setMessage({
          type: "error",
          text: error.response?.data?.message || "Failed to upload resume.",
        });
      }
    } finally {
      setUploading(false);
    }
  };

  // Ask before deleting, then return the page to its empty-resume state on success.
  const handleDelete = async () => {
    if (!window.confirm("Delete your current resume?")) return;

    try {
      const response = await axios.delete("/api/resume");
      setResume(null);
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setMessage({ type: "success", text: response.data.message });
    } catch (error) {
      if (error.response?.status === 401) {
        navigate("/login", { replace: true });
      } else if (error.response?.status === 403) {
        navigate("/profile", { replace: true });
      } else {
        setMessage({
          type: "error",
          text: error.response?.data?.message || "Failed to delete resume.",
        });
      }
    }
  };

  if (loading) return <div className="resume-page"><p>Loading resume...</p></div>;

  return (
    <div className="resume-page">
      <p className="resume-label">Add your resume</p>
      <div className="resume-card">
        <div className="resume-header">
          <h1>{resume ? "Current Resume" : "Upload Resume"}</h1>
        </div>

        {resume && (
          <div className="current-resume-summary">
            <a className="current-resume-name" href="/api/resume/download" title="Download current resume">
              {resume.originalFilename}
            </a>
            <button className="delete-resume-button" type="button" onClick={handleDelete}>
              Delete
            </button>
          </div>
        )}

        <form className="resume-upload-panel" onSubmit={handleUpload}>
          {message.text && <p role={message.type === "error" ? "alert" : "status"}>{message.text}</p>}
          <p className="selected-file-name">{file?.name || "No file chosen"}</p>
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
      </div>
    </div>
  );
}

export default ResumeUpload;
