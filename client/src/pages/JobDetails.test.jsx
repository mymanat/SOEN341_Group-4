import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import axios from "axios";
import JobDetails from "./JobDetails";

vi.mock("axios");

const job = {
  id: 3,
  title: "Data Analyst",
  company: "Laurentian Insights",
  location: "Toronto, ON",
  employment_type: "Full-time",
  category: "Data Science",
  salary: "$70,000 - $82,000",
  description: "Turn business data into clear reports and dashboards.",
  requirements: "Strong SQL and Excel skills.",
  created_at: "2026-10-02 09:00:00",
};

<<<<<<< HEAD
=======
const jobStats = {
  jobId: 3,
  views: 12,
  applicants: 6,
  competitionLevel: "Medium",
  ratesAvailable: true,
  responseRate: 67,
  offerRate: 17,
  minApplicationsForRates: 5,
};

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
function renderPage(entry = "/jobs/3") {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/jobs/:id" element={<JobDetails />} />
      </Routes>
    </MemoryRouter>
  );
}

function mockGets({
  jobData = job,
  profile = { role: "JOB_SEEKER" },
  applications = [],
  savedJobs = [],
<<<<<<< HEAD
} = {}) {
  axios.get.mockImplementation((url) => {
=======
  stats = jobStats,
} = {}) {
  axios.get.mockImplementation((url) => {
    if (typeof url === "string" && url.endsWith("/stats")) {
      return Promise.resolve({ data: stats });
    }
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    if (typeof url === "string" && url.startsWith("/api/jobs/")) {
      return Promise.resolve({ data: jobData });
    }
    if (url === "/api/auth/profile") {
      if (!profile) {
        return Promise.reject({ response: { status: 401 } });
      }
      return Promise.resolve({ data: profile });
    }
    if (url === "/api/applications/me") {
      return Promise.resolve({ data: applications });
    }
    if (url === "/api/notifications/saved-jobs") {
      return Promise.resolve({ data: savedJobs });
    }
    if (url === "/api/resume") {
      return Promise.reject({ response: { status: 404 } });
    }
    return Promise.reject(new Error(`unexpected GET ${url}`));
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  axios.post = vi.fn();
  axios.delete = vi.fn();
});

describe("JobDetails page", () => {
  it("requests the job using the id from the URL", async () => {
    mockGets();
    renderPage();
    await screen.findByRole("heading", { name: "Data Analyst" });

    expect(axios.get).toHaveBeenCalledWith("/api/jobs/3");
  });

  it("shows the full job description and details", async () => {
    mockGets();
    renderPage();

    expect(await screen.findByRole("heading", { name: "Data Analyst" })).toBeInTheDocument();
    expect(screen.getByText("Laurentian Insights")).toBeInTheDocument();
    expect(screen.getByText("Toronto, ON")).toBeInTheDocument();
    expect(screen.getByText("Full-time")).toBeInTheDocument();
    expect(screen.getByText("Data Science")).toBeInTheDocument();
    expect(screen.getByText("$70,000 - $82,000")).toBeInTheDocument();
    expect(screen.getByText(job.description)).toBeInTheDocument();
    expect(screen.getByText(job.requirements)).toBeInTheDocument();
    expect(screen.getByText("Opened")).toBeInTheDocument();
  });

  it("shows placeholders for missing optional fields", async () => {
    mockGets({ jobData: { ...job, salary: null, requirements: null } });
    renderPage();
    await screen.findByRole("heading", { name: "Data Analyst" });

    expect(screen.getByText("Not listed")).toBeInTheDocument();
    expect(screen.getByText("No specific requirements listed.")).toBeInTheDocument();
  });

  it("shows a not found message for a missing or closed job", async () => {
    axios.get.mockImplementation((url) => {
      if (typeof url === "string" && url.startsWith("/api/jobs/")) {
        return Promise.reject({
          response: { status: 404, data: { message: "Open job not found." } },
        });
      }
      return Promise.reject({ response: { status: 401 } });
    });
    renderPage("/jobs/999");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Job not found");
    expect(alert).toHaveTextContent("This job is no longer available or does not exist.");
    expect(screen.getByRole("link", { name: "Browse all jobs" })).toHaveAttribute("href", "/jobs");
  });

  it("shows the API message for an invalid id", async () => {
    axios.get.mockImplementation((url) => {
      if (typeof url === "string" && url.startsWith("/api/jobs/")) {
        return Promise.reject({
          response: { status: 400, data: { message: "Job ID must be a positive integer." } },
        });
      }
      return Promise.reject({ response: { status: 401 } });
    });
    renderPage("/jobs/abc");

    expect(await screen.findByRole("alert")).toHaveTextContent("Job ID must be a positive integer.");
  });

  it("links back to the search results the user came from", async () => {
    mockGets();
    render(
      <MemoryRouter initialEntries={[{ pathname: "/jobs/3", state: { from: "search=data" } }]}>
        <Routes>
          <Route path="/jobs/:id" element={<JobDetails />} />
        </Routes>
      </MemoryRouter>
    );

    await screen.findByRole("heading", { name: "Data Analyst" });
    expect(screen.getByRole("link", { name: /Back to jobs/ })).toHaveAttribute("href", "/jobs?search=data");
  });

  it("lets a job seeker submit without a cover letter or resume", async () => {
    const user = userEvent.setup();
    mockGets();
    axios.post.mockResolvedValue({
      data: { message: "Application submitted successfully", applicationId: 9, status: "Applied" },
    });
    renderPage();

    const applyButton = await screen.findByRole("button", { name: "Apply" });
    await waitFor(() => expect(applyButton).toBeEnabled());
    await user.click(applyButton);
    await user.click(screen.getByRole("button", { name: "Submit application" }));

    expect(axios.post).toHaveBeenCalledWith("/api/jobs/3/apply", { coverLetter: "" });
    expect(await screen.findByRole("status")).toHaveTextContent("Application submitted successfully");
    expect(screen.getByRole("button", { name: "Applied" })).toBeDisabled();
  });

  it("cancels without submitting", async () => {
    const user = userEvent.setup();
    mockGets();
    renderPage();

    const applyButton = await screen.findByRole("button", { name: "Apply" });
    await waitFor(() => expect(applyButton).toBeEnabled());
    await user.click(applyButton);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
<<<<<<< HEAD
    expect(axios.post).not.toHaveBeenCalled();
=======
    // Only the background view count may be sent, never an application.
    expect(axios.post).not.toHaveBeenCalledWith("/api/jobs/3/apply", expect.anything());
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  });

  it("lets a job seeker withdraw an application", async () => {
    const user = userEvent.setup();
    mockGets({
      applications: [{ id: 4, job_id: 3, status: "Applied" }],
    });
    axios.delete.mockResolvedValue({ data: { message: "Application withdrawn" } });
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Cancel application" }));
    await user.click(screen.getByRole("button", { name: "Remove application" }));

    expect(axios.delete).toHaveBeenCalledWith("/api/jobs/3/apply");
    expect(await screen.findByRole("status")).toHaveTextContent("Application withdrawn");
    expect(await screen.findByRole("button", { name: "Apply" })).toBeEnabled();
  });

  it("hides the apply button for recruiters", async () => {
    mockGets({ profile: { role: "RECRUITER" } });
    renderPage();

    await screen.findByRole("heading", { name: "Data Analyst" });
    expect(screen.queryByRole("button", { name: "Apply" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save job" })).not.toBeInTheDocument();
  });

  it("saves and unsaves a job for a job seeker", async () => {
    const user = userEvent.setup();
    mockGets();
    axios.post.mockResolvedValue({ data: { saved: true, jobId: 3 } });
    axios.patch.mockResolvedValue({ data: { jobId: 3, isFavorite: true } });
    axios.delete.mockResolvedValue({ status: 204 });
    renderPage();

    const saveButton = await screen.findByRole("button", { name: "Save job" });
    await waitFor(() => expect(saveButton).toBeEnabled());
<<<<<<< HEAD
    await user.click(saveButton);
    expect(axios.post).toHaveBeenCalledWith("/api/notifications/saved-jobs/3");
    await user.click(await screen.findByRole("button", { name: "☆ Favorite" }));
    expect(axios.patch).toHaveBeenCalledWith("/api/notifications/saved-jobs/3/favorite", { isFavorite: true });
    expect(await screen.findByRole("button", { name: "★ Favorited" })).toHaveAttribute("aria-pressed", "true");
    await user.click(await screen.findByRole("button", { name: "Unsave job" }));
=======
    const heart = screen.getByRole("button", { name: "Favorite" });
    expect(heart).toBeDisabled();
    await user.click(saveButton);
    expect(saveButton).toHaveTextContent("Saved");
    expect(saveButton).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Favorite" })).toBe(heart);
    expect(axios.post).toHaveBeenCalledWith("/api/notifications/saved-jobs/3");
    await user.click(await screen.findByRole("button", { name: "Favorite" }));
    expect(axios.patch).toHaveBeenCalledWith("/api/notifications/saved-jobs/3/favorite", { isFavorite: true });
    expect(await screen.findByRole("button", { name: "Unfavorite" })).toHaveAttribute("aria-pressed", "true");
    await user.click(await screen.findByRole("button", { name: "Saved" }));
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    expect(axios.delete).toHaveBeenCalledWith("/api/notifications/saved-jobs/3");
    expect(await screen.findByRole("button", { name: "Save job" })).toBeInTheDocument();
  });

  it("shows an application deadline when the job has one", async () => {
    mockGets({
      jobData: { ...job, application_deadline: "2026-12-01T15:00:00.000Z" },
    });
    renderPage();

    expect(await screen.findByText("Application deadline")).toBeInTheDocument();
    expect(screen.getByText(/Save this job to be reminded/)).toBeInTheDocument();
  });
<<<<<<< HEAD
=======

  // US-16, Task 3.4
  it("records a job seeker's view and shows the posting statistics", async () => {
    mockGets();
    renderPage();

    expect(await screen.findByText("Medium competition")).toBeInTheDocument();
    expect(axios.post).toHaveBeenCalledWith("/api/jobs/3/view");
    expect(axios.get).toHaveBeenCalledWith("/api/jobs/3/stats");
  });

  it("shows statistics to visitors without recording a view", async () => {
    mockGets({ profile: null });
    renderPage();

    expect(await screen.findByText("Medium competition")).toBeInTheDocument();
    expect(axios.post).not.toHaveBeenCalledWith("/api/jobs/3/view");
  });

  it("does not record recruiter views", async () => {
    mockGets({ profile: { role: "RECRUITER" } });
    renderPage();

    expect(await screen.findByText("Medium competition")).toBeInTheDocument();
    expect(axios.post).not.toHaveBeenCalledWith("/api/jobs/3/view");
  });
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
});
