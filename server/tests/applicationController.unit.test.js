/**
 * CareerConnect — true controller-input unit tests.
 *
 * These invoke controller functions directly with mock req/res objects.
 * Invalid requests are rejected before any database queries run.
 * Place in server/tests/applicationController.unit.test.js.
 */
import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const {
  applyToJob,
  getApplicationDetails,
  withdrawApplication,
  updateSeekerStatus,
} = require("../controllers/applicationController");

function invoke(handler, overrides = {}) {
  const req = {
    session: { userId: 2, role: "JOB_SEEKER" },
    params: { id: "1" },
    body: {},
    ...overrides,
  };

  const res = {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };

  handler(req, res);
  return res;
}

describe("applyToJob — controller validation units", () => {
  it("rejects recruiters with HTTP 403", () => {
    const result = invoke(applyToJob, {
      session: { userId: 1, role: "RECRUITER" },
    });
    expect(result.statusCode).toBe(403);
    expect(result.body.message).toBe("Only job seekers can apply");
  });

  it.each(["0", "-1", "abc", "1.5", "99999999999999999999"])(
    "rejects invalid job ID '%s' with HTTP 400",
    (id) => {
      const result = invoke(applyToJob, { params: { id } });
      expect(result.statusCode).toBe(400);
      expect(result.body.message).toBe("A valid job ID is required");
    },
  );

  it.each([123, [], {}, true])(
    "rejects non-string coverLetter %j",
    (coverLetter) => {
      const result = invoke(applyToJob, { body: { coverLetter } });
      expect(result.statusCode).toBe(400);
      expect(result.body.message).toBe("Invalid cover letter");
    },
  );

  it("rejects cover letters longer than 2000 characters", () => {
    const result = invoke(applyToJob, {
      body: { coverLetter: "x".repeat(2001) },
    });
    expect(result.statusCode).toBe(400);
    expect(result.body.message).toBe("Invalid cover letter");
  });

  it.each([-1, 0, 1.5, "bad-id", "Infinity", {}])(
    "rejects invalid resumeId %j",
    (resumeId) => {
      const result = invoke(applyToJob, { body: { resumeId } });
      expect(result.statusCode).toBe(400);
      expect(result.body.message).toBe("Invalid resume selection");
    },
  );
});

describe("getApplicationDetails — controller validation units", () => {
  it.each(["0", "-1", "abc", "2.5", "99999999999999999999"])(
    "rejects invalid application ID '%s'",
    (id) => {
      const result = invoke(getApplicationDetails, { params: { id } });
      expect(result.statusCode).toBe(400);
      expect(result.body.message).toBe("Invalid application ID");
    },
  );
});

describe("updateSeekerStatus — controller validation units", () => {
  it("rejects recruiters with HTTP 403", () => {
    const result = invoke(updateSeekerStatus, {
      session: { userId: 1, role: "RECRUITER" },
      body: { status: "Interview" },
    });
    expect(result.statusCode).toBe(403);
    expect(result.body.message).toBe(
      "Only job seekers can update their own application status",
    );
  });

  it.each(["0", "-1", "abc", "1.5", "99999999999999999999"])(
    "rejects invalid application ID '%s'",
    (id) => {
      const result = invoke(updateSeekerStatus, { params: { id } });
      expect(result.statusCode).toBe(400);
      expect(result.body.message).toBe("Invalid application ID");
    },
  );

  it.each(["Opened", "interview", "", null, 1])(
    "rejects invalid status %j",
    (status) => {
      const result = invoke(updateSeekerStatus, { body: { status } });
      expect(result.statusCode).toBe(400);
      expect(result.body.message).toBe(
        "Status must be Applied, Under Review, Interview, Offered, or Rejected",
      );
    },
  );
});

describe("withdrawApplication — controller validation units", () => {
  it("rejects recruiters with HTTP 403", () => {
    const result = invoke(withdrawApplication, {
      session: { userId: 1, role: "RECRUITER" },
    });
    expect(result.statusCode).toBe(403);
    expect(result.body.message).toBe(
      "Only job seekers can withdraw applications",
    );
  });

  it.each(["0", "-1", "abc", "1.5"])(
    "rejects invalid job ID '%s'",
    (id) => {
      const result = invoke(withdrawApplication, { params: { id } });
      expect(result.statusCode).toBe(400);
      expect(result.body.message).toBe("A valid job ID is required");
    },
  );
});
