import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import Home from "./Home";

vi.mock("axios");

const applications = [
  {
    id: 8,
    job_id: 3,
    job_title: "Data Analyst",
    company: "Laurentian Insights",
    status: "Under Review",
    applied_at: "2026-10-22 10:00:00",
  },
  {
    id: 4,
    job_id: 1,
    job_title: "Junior Software Developer",
    company: "Maple Tech Solutions",
    status: "Applied",
    applied_at: "2026-10-20 10:00:00",
  },
];

function renderHome() {
  return render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>,
  );
}

function mockViewer({
  profile = { role: "JOB_SEEKER" },
  applications: apps = applications,
  savedJobs = [],
} = {}) {
  axios.get.mockImplementation((url) => {
    if (url === "/api/auth/profile") {
      if (!profile) {
        return Promise.reject({ response: { status: 401 } });
      }
      return Promise.resolve({ data: profile });
    }
    if (url === "/api/applications/me") {
      return Promise.resolve({ data: apps });
    }
    if (url === "/api/notifications/saved-jobs") {
      return Promise.resolve({ data: savedJobs });
    }
    return Promise.reject(new Error(`unexpected GET ${url}`));
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  axios.delete = vi.fn();
});

describe("Home page applications", () => {
  it("lists the jobs a job seeker has applied to, with status and cancel", async () => {
    mockViewer();
    renderHome();

    expect(await screen.findByRole("link", { name: "Data Analyst" })).toHaveAttribute(
      "href",
      "/jobs/3",
    );
    expect(screen.getByText("Laurentian Insights")).toBeInTheDocument();
    expect(screen.getByText("Under Review")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Junior Software Developer" })).toHaveAttribute(
      "href",
      "/jobs/1",
    );
    expect(screen.getByText("Applied")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Cancel" })).toHaveLength(2);
  });

  it("asks for confirmation, then removes the cancelled application", async () => {
    mockViewer();
    axios.delete.mockResolvedValue({ data: { message: "Application withdrawn" } });
    const user = userEvent.setup();
    renderHome();

    const cancelButtons = await screen.findAllByRole("button", { name: "Cancel" });
    await user.click(cancelButtons[0]);
    await user.click(screen.getByRole("button", { name: "Remove application" }));

    expect(axios.delete).toHaveBeenCalledWith("/api/jobs/3/apply");
    expect(screen.queryByRole("link", { name: "Data Analyst" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Junior Software Developer" })).toBeInTheDocument();
  });

  it("shows an empty state when the job seeker has no applications", async () => {
    mockViewer({ applications: [] });
    renderHome();

    expect(await screen.findByText("You have not applied to any jobs yet.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
  });

  it("does not load applications for a signed-out visitor", async () => {
    mockViewer({ profile: null });
    renderHome();

    expect(await screen.findByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
    expect(screen.queryByRole("heading", { name: "Your applications" })).not.toBeInTheDocument();
    expect(axios.get).not.toHaveBeenCalledWith("/api/applications/me");
  });

  it("lists saved jobs and removes one", async () => {
    mockViewer({
      savedJobs: [{
        id: 5,
        title: "UX Designer",
        company: "Pixel Forge",
        application_deadline: "2026-12-01T15:00:00.000Z",
      }],
    });
    axios.delete.mockResolvedValue({ status: 204 });
    const user = userEvent.setup();
    renderHome();

    expect(await screen.findByRole("link", { name: "UX Designer" })).toHaveAttribute("href", "/jobs/5");
    expect(screen.getByText(/Deadline /)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Unsave" }));

    expect(axios.delete).toHaveBeenCalledWith("/api/notifications/saved-jobs/5");
    expect(screen.queryByRole("link", { name: "UX Designer" })).not.toBeInTheDocument();
  });

  it("hides the applications list from recruiters", async () => {
    mockViewer({ profile: { role: "RECRUITER" } });
    renderHome();

    await waitFor(() => {
      expect(axios.get).toHaveBeenCalledWith("/api/auth/profile");
    });
    expect(screen.queryByRole("heading", { name: "Your applications" })).not.toBeInTheDocument();
    expect(axios.get).not.toHaveBeenCalledWith("/api/applications/me");
  });
});
