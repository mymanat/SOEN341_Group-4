PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'SEEKER',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE NOT NULL,
    username TEXT UNIQUE NOT NULL,
    first_name TEXT,
    last_name TEXT,
    location TEXT,
    bio TEXT,
    skills TEXT,
    experience TEXT,
    education TEXT,
    candidate_board_visible INTEGER NOT NULL DEFAULT 0 CHECK (candidate_board_visible IN (0, 1)),
    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

-- One private resume per user; applications refer to its stable ID.
CREATE TABLE IF NOT EXISTS resumes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    original_filename TEXT NOT NULL,
    stored_filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    job_id INTEGER NOT NULL,
    resume_id INTEGER,
    cover_letter TEXT,

    status TEXT NOT NULL DEFAULT 'Applied'
        CHECK (status IN (
            'Applied',
            'Under Review',
            'Interview',
            'Offered',
            'Rejected'
        )),
    
    interview_at TEXT,
<<<<<<< HEAD

    -- Personal tracking status. The job seeker can change this without
    -- affecting the recruiter-managed status above.
    seeker_status TEXT NOT NULL DEFAULT 'Applied'
        CHECK (seeker_status IN (
            'Applied',
            'Under Review',
            'Interview',
            'Offered',
            'Rejected'
        )),
=======
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7

    applied_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (job_id) REFERENCES jobs(id),
    FOREIGN KEY (resume_id) REFERENCES resumes(id),

    UNIQUE(user_id, job_id)
);


CREATE TABLE IF NOT EXISTS application_status_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL,

    status TEXT NOT NULL
        CHECK (status IN (
            'Applied',
            'Under Review',
            'Interview',
            'Offered',
            'Rejected'
        )),

    changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (application_id)
        REFERENCES applications(id)
        ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recruiter_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    company TEXT NOT NULL,
    location TEXT,
    employment_type TEXT,
    description TEXT NOT NULL,
    requirements TEXT,
    salary TEXT,
    category TEXT,
    status TEXT NOT NULL DEFAULT 'OPEN',
    application_deadline TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (recruiter_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_jobs_status
ON jobs(status);

CREATE INDEX IF NOT EXISTS idx_jobs_location
ON jobs(location);

CREATE INDEX IF NOT EXISTS idx_jobs_category
ON jobs(category);

CREATE INDEX IF NOT EXISTS idx_jobs_employment_type
ON jobs(employment_type);

CREATE INDEX IF NOT EXISTS idx_jobs_created_at
ON jobs(created_at);


CREATE TABLE IF NOT EXISTS saved_jobs (
    user_id INTEGER NOT NULL,
    job_id INTEGER NOT NULL,
    saved_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0, 1)),
    PRIMARY KEY (user_id, job_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type TEXT NOT NULL CHECK (type IN (
        'NEW_APPLICATION', 'APPLICATION_UPDATE',
        'INTERVIEW_INVITATION', 'DEADLINE_REMINDER'
    )),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link TEXT,
    is_read INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
    event_key TEXT UNIQUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_created
ON notifications(user_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
ON notifications(user_id, is_read);

<<<<<<< HEAD
=======
-- US-16: job posting statistics.
-- One row per job seeker per job, so views count unique viewers.
-- initDB re-applies this file on startup, so existing databases gain these
-- objects without losing data.
CREATE TABLE IF NOT EXISTS job_views (
    job_id INTEGER NOT NULL,
    viewer_id INTEGER NOT NULL,
    viewed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (job_id, viewer_id),
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
    FOREIGN KEY (viewer_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Per-job application counts are aggregated from these indexes rather than
-- stored, so they can never drift out of sync with the applications table.
CREATE INDEX IF NOT EXISTS idx_applications_job_status
ON applications(job_id, status);

CREATE INDEX IF NOT EXISTS idx_status_history_application_status
ON application_status_history(application_id, status);

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
CREATE TABLE IF NOT EXISTS resume_feedbacks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    resume_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    overall_score INTEGER NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
    strengths TEXT NOT NULL,
    improvements TEXT NOT NULL,
    summary TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_resume_feedbacks_user
ON resume_feedbacks(user_id, created_at DESC);
<<<<<<< HEAD
=======

-- US-17: AI-generated cover letters

CREATE TABLE IF NOT EXISTS cover_letters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    job_id INTEGER NOT NULL,
    resume_id INTEGER,

    generated_text TEXT NOT NULL
        CHECK (length(generated_text) BETWEEN 1 AND 2000),

    draft_text TEXT NOT NULL
        CHECK (length(draft_text) BETWEEN 1 AND 2000),

    used_resume INTEGER NOT NULL DEFAULT 0
        CHECK (used_resume IN (0, 1)),

    model TEXT NOT NULL,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CHECK (used_resume = 1 OR resume_id IS NULL),

    FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE,

    FOREIGN KEY (job_id)
        REFERENCES jobs(id) ON DELETE CASCADE,

    FOREIGN KEY (resume_id)
        REFERENCES resumes(id) ON DELETE SET NULL,

    UNIQUE(user_id, job_id)
);

CREATE TRIGGER IF NOT EXISTS cover_letter_resume_owner_insert
BEFORE INSERT ON cover_letters
WHEN NEW.resume_id IS NOT NULL
AND NOT EXISTS (
    SELECT 1 FROM resumes
    WHERE id = NEW.resume_id
      AND user_id = NEW.user_id
)
BEGIN
    SELECT RAISE(ABORT, 'Resume does not belong to user');
END;

CREATE TRIGGER IF NOT EXISTS cover_letter_resume_owner_update
BEFORE UPDATE OF resume_id, user_id ON cover_letters
WHEN NEW.resume_id IS NOT NULL
AND NOT EXISTS (
    SELECT 1 FROM resumes
    WHERE id = NEW.resume_id
      AND user_id = NEW.user_id
)
BEGIN
    SELECT RAISE(ABORT, 'Resume does not belong to user');
END;
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
