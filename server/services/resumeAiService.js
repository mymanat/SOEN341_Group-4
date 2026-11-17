const fs = require("node:fs");
const path = require("node:path");
const pdfParseModule = require("pdf-parse");
const mammoth = require("mammoth");

const uploadsDirectory = path.join(__dirname, "..", "uploads", "resumes");

const extractPdfText = async (buffer) => {
  try {
    if (typeof pdfParseModule === "function") {
      const parsed = await pdfParseModule(buffer);
      return parsed.text || "";
    }
    if (typeof pdfParseModule.PDFParse === "function") {
      const parser = new pdfParseModule.PDFParse({ data: buffer });
      const parsed = await parser.getText();
      await parser.destroy?.();
      return parsed.text || "";
    }
  } catch (error) {
    if (error?.name === "InvalidPDFException") {
      const err = new Error("Could not extract readable text from the uploaded PDF");
      err.status = 422;
      throw err;
    }
    throw error;
  }
  throw new Error("Unsupported pdf-parse export format");
};

const extractResumeText = async (storedFilename, mimeType) => {
  const filePath = path.join(uploadsDirectory, storedFilename);
  const buffer = await fs.promises.readFile(filePath);

  if (mimeType === "application/pdf") {
    const text = await extractPdfText(buffer);
    return text.trim();
  }

  const parsed = await mammoth.extractRawText({ buffer });
  return (parsed.value || "").trim();
};

const analyzeWithOpenAI = async (resumeText) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are an expert career coach. Analyze the resume and return ONLY valid JSON with keys: overallScore (integer 0-100), summary (string), strengths (array of 3 short strings), improvements (array of 3 short strings).",
        },
        {
          role: "user",
          content: `Review this resume:\n\n${resumeText.slice(0, 8000)}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`AI provider returned status ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  const parsed = JSON.parse(content);

  return {
    overallScore: Math.max(0, Math.min(100, Number(parsed.overallScore) || 75)),
    summary: String(parsed.summary || "Resume analyzed successfully."),
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 4) : [],
    improvements: Array.isArray(parsed.improvements) ? parsed.improvements.slice(0, 4) : [],
  };
};

const analyzeFallback = (resumeText) => {
  const lower = resumeText.toLowerCase();
  const wordCount = resumeText.split(/\s+/).filter(Boolean).length;
  const strengths = [];
  const improvements = [];
  let score = 55;

  if (/\b(experience|work history|employment|internship)\b/.test(lower)) {
    strengths.push("Includes a dedicated work or internship experience section.");
    score += 10;
  } else {
    improvements.push("Add a clearly labeled Experience or Projects section.");
  }

  if (/\b(education|university|college|bachelor|master|degree)\b/.test(lower)) {
    strengths.push("Clearly highlights educational background and qualifications.");
    score += 10;
  } else {
    improvements.push("Include an Education section with your degree and graduation date.");
  }

  if (/\b(skills|javascript|python|react|node|sql|java|c\+\+|git)\b/.test(lower)) {
    strengths.push("Lists relevant technical skills and tools for automated screening.");
    score += 10;
  } else {
    improvements.push("Add a dedicated Technical Skills section with specific tools and languages.");
  }

  if (/\d+%|\$\d+|\b(increased|reduced|built|developed|led|improved|created)\b/.test(lower)) {
    strengths.push("Uses strong action verbs and measurable impact details.");
    score += 10;
  } else {
    improvements.push("Quantify your bullet points with metrics (e.g., improved speed by 20%).");
  }

  if (wordCount < 120) {
    improvements.push("Expand bullet points with more technical context—your resume is brief.");
    score -= 5;
  } else if (wordCount > 900) {
    improvements.push("Trim older or repetitive details to keep your resume concise (1 page).");
  }

  if (strengths.length === 0) {
    strengths.push("File format is clean, readable, and properly parsed.");
  }
  if (improvements.length === 0) {
    improvements.push("Tailor your top summary and keywords to match each specific job posting.");
  }

  const finalScore = Math.max(40, Math.min(96, score));
  return {
    overallScore: finalScore,
    summary: `Analyzed ${wordCount} words from your resume. Overall readiness score is ${finalScore}/100 with actionable recommendations below.`,
    strengths,
    improvements,
  };
};

const generateResumeFeedback = async (resume) => {
  const text = await extractResumeText(resume.stored_filename, resume.mime_type);
  if (!text || text.length < 20) {
    const err = new Error("Could not extract enough readable text from your resume file");
    err.status = 422;
    throw err;
  }

  const aiResult = await analyzeWithOpenAI(text);
  return aiResult || analyzeFallback(text);
};

module.exports = {
  extractResumeText,
  generateResumeFeedback,
};