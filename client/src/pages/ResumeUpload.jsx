import "./ResumeUpload.css";

function ResumeUpload() {
  return (
    <div className="resume-page">

      <div className="resume-header">
        <p className="page-label">Career tools</p>

        <h1>Manage your resume</h1>

        <p>
          Upload your latest resume and keep your profile ready
          for future job applications.
        </p>
      </div>

      <div className="resume-card">

        <div className="upload-area">
          <div className="upload-icon">↑</div>

          <h2>Upload your resume</h2>

          <p>
            Drag and drop your resume here, or select a file
            from your computer.
          </p>

          <button disabled>
            Choose file
          </button>

          <span>
            PDF or DOCX, maximum 5 MB
          </span>
        </div>

      </div>

    </div>
  );
}

export default ResumeUpload;