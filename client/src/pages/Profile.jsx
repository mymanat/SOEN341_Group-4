import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./Profile.css";

const Profile = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingVisibility, setSavingVisibility] = useState(false);
  const [visibilityError, setVisibilityError] = useState("");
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
    });
    setIsEditing(true);
  };

  const changeVisibility = async (e) => {
    const visible = e.target.checked;
    setSavingVisibility(true);
    setVisibilityError("");
    try {
      const { data } = await axios.patch("/api/auth/profile/board-visibility", {
        user_id: profile.user_id,
        candidate_board_visible: visible,
      });
      if (data?.candidate_board_visible !== visible) throw new Error("Unexpected visibility response");
      setProfile((current) => ({ ...current, candidate_board_visible: visible }));
    } catch (err) {
      setVisibilityError(err.response?.data?.message || "Could not save board visibility. Please try again.");
    } finally {
      setSavingVisibility(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await axios.put("/api/auth/profile", {
        firstname: formData.firstName,
        lastname: formData.lastName,
        location: formData.location,
        bio: formData.bio,
        skills: formData.skills,
        experience: formData.experience,
        education: formData.education,
      });
      const res = await axios.get("/api/auth/profile");
      setProfile(res.data);
      setStatusMessage({ type: "success", text: "Profile updated successfully!" });
      setIsEditing(false);
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err.response?.data?.message || "Error saving profile.",
      });
    } finally {
      setSavingProfile(false);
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

        {profile.role === "JOB_SEEKER" && (
          <section className="detail-section">
            <h4>Candidate board</h4>
            <label>
              <input type="checkbox" checked={Boolean(profile.candidate_board_visible)}
                onChange={changeVisibility} disabled={savingVisibility || savingProfile} />
              {" "}List my profile on the recruiter candidate board
            </label>
            <p role="status">{savingVisibility ? "Saving visibility…" :
              profile.candidate_board_visible ? "Listed for recruiters" : "Hidden from the board"}</p>
            {visibilityError && <p role="alert">{visibilityError}</p>}
          </section>
        )}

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
                <h4>Qualifications and experience</h4>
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
              </>
            )}
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={savingVisibility || savingProfile}>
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