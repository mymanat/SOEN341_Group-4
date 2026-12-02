import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./Profile.css";

const Profile = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    let cancelled = false;
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const res = await axios.get("/api/auth/profile");
        if (cancelled) return;
        setProfile(res.data);
      } catch (err) {
        if (cancelled) return;
        if (err.response?.status === 401) {
          navigate("/login", { replace: true });
          return;
        }
        setStatusMessage({
          type: "error",
          text: err.response?.data?.message || "Failed to load profile.",
        });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchProfile();
    return () => { cancelled = true; };
  }, [navigate]);

  const startEditing = () => {
    setFormData({
      firstName: profile.first_name || "",
      lastName: profile.last_name || "",
      location: profile.location || "",
      bio: profile.bio || "",
      skills: profile.skills || "",
      experience: profile.experience || "",
      education: profile.education || "",
      candidate_board_visible: Boolean(profile.candidate_board_visible),
    });
    setIsEditing(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.put("/api/auth/profile", {
        firstname: formData.firstName,
        lastname: formData.lastName,
        location: formData.location,
        bio: formData.bio,
        skills: formData.skills,
        experience: formData.experience,
        education: formData.education,
        ...(profile.role === "JOB_SEEKER" && { candidate_board_visible: formData.candidate_board_visible }),
      });
      const res = await axios.get("/api/auth/profile");
      setProfile(res.data);
      let text = "Profile updated successfully!";
      if (profile.role === "JOB_SEEKER" && Boolean(profile.candidate_board_visible) !== formData.candidate_board_visible) {
        if (Boolean(res.data.candidate_board_visible) !== formData.candidate_board_visible) {
          setStatusMessage({ type: "error", text: "Your board visibility was not saved. Please try again." });
          return;
        }
        text = formData.candidate_board_visible
          ? "Profile saved. Recruiters can now find you on the candidate board."
          : "Profile saved. Your profile is hidden from the candidate board.";
      }
      setStatusMessage({ type: "success", text });
      setIsEditing(false);
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err.response?.data?.message || "Error saving profile.",
      });
    }
  };

  if (loading) return <div className="profile-container"><p>Loading profile...</p></div>;
  if (!profile) return <div className="profile-container"><p role="alert">{statusMessage.text || "Profile not found."}</p></div>;

  const skillsList = profile.skills
    ? profile.skills.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  return (
    <div className="profile-container">
      <div className="profile-card">
        {statusMessage.text && (
          <div className={`status-banner ${statusMessage.type}`}>
            {statusMessage.text}
          </div>
        )}

        <div className="profile-header">
          <div className="avatar-placeholder">
            {profile.first_name?.[0]?.toUpperCase() || profile.username?.[0]?.toUpperCase()}
          </div>
          <div className="profile-title">
            <h2>
              {profile.first_name} {profile.last_name}
            </h2>
            <span className="username">@{profile.username}</span>
            <span className="badge">{profile.role}</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary edit-toggle"
            onClick={() => {
              if (isEditing) setIsEditing(false);
              else startEditing();
              setStatusMessage({ type: "", text: "" });
            }}
          >
            {isEditing ? "Cancel" : "Edit Profile"}
          </button>
        </div>

        {!isEditing ? (
          <div className="profile-details">
            <section className="detail-section">
              <h4>Contact & Location</h4>
              <p><strong>Email:</strong> {profile.email}</p>
              <p><strong>Location:</strong> {profile.location || "Not specified"}</p>
              <p><strong>Member Since:</strong> {new Date(profile.created_at).toLocaleDateString()}</p>
            </section>

            <section className="detail-section">
              <h4>About</h4>
              <p className="bio-text">{profile.bio || "No bio added yet."}</p>
            </section>

            <section className="detail-section">
              <h4>Skills</h4>
              <div className="skills-container">
                {skillsList.length > 0 ? (
                  skillsList.map((skill, idx) => (
                    <span key={idx} className="skill-pill">
                      {skill}
                    </span>
                  ))
                ) : (
                  <p className="empty-hint">No skills listed yet.</p>
                )}
              </div>
            </section>
            {profile.role === "JOB_SEEKER" && (
              <section className="detail-section">
                <h4>Candidate board</h4>
                <p>{profile.candidate_board_visible ? "Listed for recruiters" : "Hidden from the board"}</p>
                {profile.education && <p><strong>Qualifications:</strong> {profile.education}</p>}
                {profile.experience && <p><strong>Experience:</strong> {profile.experience}</p>}
              </section>
            )}
          </div>
        ) : (
          <form className="profile-form" onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="firstName">First Name</label>
                <input
                  id="firstName"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="lastName">Last Name</label>
                <input
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="location">Location</label>
              <input
                id="location"
                name="location"
                placeholder="e.g. Montreal, QC"
                value={formData.location}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="skills">Skills (comma-separated)</label>
              <input
                id="skills"
                name="skills"
                placeholder="e.g. JavaScript, React, Node.js, SQL"
                value={formData.skills}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="bio">Bio</label>
              <textarea
                id="bio"
                name="bio"
                rows="4"
                placeholder="Write a brief introduction..."
                value={formData.bio}
                onChange={handleChange}
              />
            </div>

            {profile.role === "JOB_SEEKER" && (
              <>
                <div className="form-group">
                  <label htmlFor="education">Education and qualifications</label>
                  <textarea id="education" name="education" value={formData.education} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label htmlFor="experience">Experience</label>
                  <textarea id="experience" name="experience" value={formData.experience} onChange={handleChange} />
                </div>
                <label>
                  <input type="checkbox" name="candidate_board_visible" checked={formData.candidate_board_visible} onChange={handleChange} />
                  {" "}List my profile on the recruiter candidate board
                </label>
              </>
            )}
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                Save Changes
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default Profile;