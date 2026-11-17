const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const db = require("../config/db");
const { generateResumeFeedback } = require("../services/resumeAiService");

// Keep private uploads outside client/public; downloads must pass through the authenticated API.
const uploadsDirectory = path.join(__dirname, "..", "uploads", "resumes");
const mimeTypes = {
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

const saveResumeFile = async (buffer, extension) => {
  await fs.promises.mkdir(uploadsDirectory, { recursive: true });
  // Never use the submitted filename as a disk path.
  const storedFilename = `${randomUUID()}${extension}`;
  await fs.promises.writeFile(path.join(uploadsDirectory, storedFilename), buffer, {
    flag: "wx",
    mode: 0o600,
  });
  return storedFilename;
};

const readResumeFile = (storedFilename) =>
  fs.createReadStream(path.join(uploadsDirectory, storedFilename));

const deleteResumeFile = async (storedFilename) => {
  try {
    await fs.promises.unlink(path.join(uploadsDirectory, storedFilename));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
};

// Translate SQLite's snake_case row into the camelCase shape returned by the API.
const metadata = (resume) => ({
  id: Number(resume.id),
  originalFilename: resume.original_filename,
  mimeType: resume.mime_type,
  sizeBytes: Number(resume.size_bytes),
  uploadedAt: resume.uploaded_at,
});

const cleanOriginalFilename = (filename) =>
  path.basename(filename.replaceAll("\\", "/")).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 255);

const saveResumeDetails = async (existing, originalFilename, storedFilename, mimeType, size, userId) => {
  try {
    if (existing) {
      const updateResult = db.prepare(`
        UPDATE resumes
        SET original_filename = ?, stored_filename = ?, mime_type = ?, size_bytes = ?,
            uploaded_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
      `).run(originalFilename, storedFilename, mimeType, size, existing.id, userId);
      // Preserve the resume ID because existing applications may reference it.
      if (updateResult.changes !== 1) throw new Error("Resume row changed during replacement");
    } else {
      db.prepare(`
        INSERT INTO resumes (user_id, original_filename, stored_filename, mime_type, size_bytes)
        VALUES (?, ?, ?, ?, ?)
      `).run(userId, originalFilename, storedFilename, mimeType, size);
    }

    return true;
  } catch (error) {
    await deleteResumeFile(storedFilename).catch(console.error);
    console.error(error);
    return false;
  }
};

const getResume = (req, res) => {
  try {
    // Never accept an owner ID from the request: the session determines whose resume is returned.
    const resume = db.prepare("SELECT * FROM resumes WHERE user_id = ?").get(req.session.userId);
    if (!resume) return res.status(404).json({ message: "Resume not found" });
    return res.json(metadata(resume));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to retrieve resume" });
  }
};

const uploadResume = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Choose a PDF or DOCX resume to upload" });

  const originalFilename = cleanOriginalFilename(req.file.originalname);
  const extension = path.extname(originalFilename).toLowerCase();
  const signature = req.file.buffer.subarray(0, 5).toString();
  // Check bytes as well as the extension so renaming an unrelated file is not enough to pass.
  const isPdf = extension === ".pdf" && signature.startsWith("%PDF-");
  const isDocx = extension === ".docx" && req.file.buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));

  if (!isPdf && !isDocx) {
    return res.status(400).json({ message: "Only PDF and DOCX files with valid file signatures are allowed" });
  }

  const userId = req.session.userId;
  const mimeType = mimeTypes[extension];
  let existing;
  try {
    existing = db.prepare("SELECT * FROM resumes WHERE user_id = ?").get(userId);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to retrieve resume details" });
  }

  let storedFilename;
  try {
    // Save the new disk file first; if the database write fails below, remove this new file again.
    storedFilename = await saveResumeFile(req.file.buffer, extension);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to store resume" });
  }

  // Store one row for this user, updating it when replacing an existing resume.
  const saved = await saveResumeDetails(
    existing,
    originalFilename,
    storedFilename,
    mimeType,
    req.file.size,
    userId,
  );
  if (!saved) {
    return res.status(500).json({ message: "Failed to save resume details" });
  }

  if (existing) {
    await deleteResumeFile(existing.stored_filename).catch((error) => console.error(error));
  }

  try {
    const savedResume = db.prepare("SELECT * FROM resumes WHERE user_id = ?").get(userId);
    return res.status(existing ? 200 : 201).json({
      message: existing ? "Resume replaced successfully" : "Resume uploaded successfully",
      resume: metadata(savedResume),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Resume saved but could not be retrieved" });
  }
};

const downloadResume = (req, res) => {
  try {
    // The route has already checked login and role; this query still scopes the file to its owner.
    const resume = db.prepare("SELECT * FROM resumes WHERE user_id = ?").get(req.session.userId);
    if (!resume) return res.status(404).json({ message: "Resume not found" });

    const stream = readResumeFile(resume.stored_filename);
    res.attachment(resume.original_filename);
    res.setHeader("Content-Type", resume.mime_type);
    res.setHeader("X-Content-Type-Options", "nosniff");
    stream.on("error", (error) => {
      console.error(error);
      if (res.headersSent) return res.destroy(error);
      return res.status(404).json({ message: "Resume file not found" });
    });
    return stream.pipe(res);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to download resume" });
  }
};

const deleteResume = async (req, res) => {
  try {
    // Only delete the signed-in user's resume, and preserve it if an application references its ID.
    const resume = db.prepare("SELECT * FROM resumes WHERE user_id = ?").get(req.session.userId);
    if (!resume) return res.status(404).json({ message: "Resume not found" });

    // Preserve any resume row that an application already references.
    const application = db.prepare(
      "SELECT id FROM applications WHERE resume_id = ? LIMIT 1",
    ).get(resume.id);
    if (application) {
      return res.status(409).json({ message: "This resume is attached to an application and cannot be deleted" });
    }

    db.prepare("DELETE FROM resumes WHERE id = ? AND user_id = ?").run(resume.id, req.session.userId);
    await deleteResumeFile(resume.stored_filename);
    return res.json({ message: "Resume deleted successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to delete resume" });
  }
};
const formatFeedback = (row) => ({
  id: Number(row.id),
  resumeId: Number(row.resume_id),
  overallScore: Number(row.overall_score),
  strengths: JSON.parse(row.strengths),
  improvements: JSON.parse(row.improvements),
  summary: row.summary,
  createdAt: row.created_at,
});

const getResumeFeedback = (req, res) => {
  try {
    const resume = db.prepare("SELECT id FROM resumes WHERE user_id = ?").get(req.session.userId);
    if (!resume) return res.status(404).json({ message: "Upload a resume first" });

    const feedback = db
      .prepare("SELECT * FROM resume_feedbacks WHERE resume_id = ? AND user_id = ? ORDER BY created_at DESC, id DESC LIMIT 1")
      .get(resume.id, req.session.userId);

    if (!feedback) return res.status(404).json({ message: "No AI feedback generated yet" });
    return res.json(formatFeedback(feedback));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to retrieve AI feedback" });
  }
};

const requestResumeFeedback = async (req, res) => {
  try {
    const resume = db.prepare("SELECT * FROM resumes WHERE user_id = ?").get(req.session.userId);
    if (!resume) return res.status(404).json({ message: "Upload a resume before requesting AI feedback" });

    const analysis = await generateResumeFeedback(resume);

    const result = db
      .prepare(`
        INSERT INTO resume_feedbacks (resume_id, user_id, overall_score, strengths, improvements, summary)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(
        resume.id,
        req.session.userId,
        analysis.overallScore,
        JSON.stringify(analysis.strengths),
        JSON.stringify(analysis.improvements),
        analysis.summary,
      );

    const saved = db.prepare("SELECT * FROM resume_feedbacks WHERE id = ?").get(result.lastInsertRowid);
    return res.status(201).json({
      message: "AI resume feedback generated",
      feedback: formatFeedback(saved),
    });
  } catch (error) {
    console.error(error);
    const status = error.status || 500;
    return res.status(status).json({ message: error.message || "Failed to generate AI resume feedback" });
  }
};

module.exports = {
  getResume,
  uploadResume,
  downloadResume,
  deleteResume,
  getResumeFeedback,
  requestResumeFeedback,
};

