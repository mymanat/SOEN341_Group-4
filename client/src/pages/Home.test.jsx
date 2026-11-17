import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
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
    seeker_status: "Applied",
    applied_at: "2026-10-22 10:00:00",
  },
  {
    id: 4,
    job_id: 1,
    job_title: "Junior Software Developer",
    company: "Maple Tech Solutions",
    status: "Applied",
    seeker_status: "Interview",
    applied_at: "2026-10-20 10:00:00",
  },
];

function applicationCard(title) {
  return screen.getByRole("link", { name: title }).closest("li");
}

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
  history = () => Promise.resolve({ data: { history: [] } }),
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
    if (url.startsWith("/api/applications/")) {
      return history(url);
    }
    return Promise.reject(new Error(`unexpected GET ${url}`));
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  axios.delete = vi.fn();
  axios.patch = vi.fn();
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

    const analyst = applicationCard("Data Analyst");
    expect(within(analyst).getByLabelText("Recruiter status for Data Analyst")).toHaveTextContent(
      "Under Review",
    );
    expect(within(analyst).getByRole("combobox", { name: "Your status for Data Analyst" })).toHaveValue(
      "Applied",
    );

    expect(screen.getByRole("link", { name: "Junior Software Developer" })).toHaveAttribute(
      "href",
      "/jobs/1",
    );
    const developer = applicationCard("Junior Software Developer");
    expect(
      within(developer).getByLabelText("Recruiter status for Junior Software Developer"),
    ).toHaveTextContent("Applied");
    expect(
      within(developer).getByRole("combobox", {
        name: "Your status for Junior Software Developer",
      }),
    ).toHaveValue("Interview");
    expect(screen.getAllByRole("button", { name: "Cancel" })).toHaveLength(2);
  });

  it("saves the job seeker's own status and leaves the recruiter status unchanged", async () => {
    mockViewer();
    axios.patch.mockResolvedValue({
      data: { message: "Your status was updated", seeker_status: "Offered" },
    });
    const user = userEvent.setup();
    renderHome();

    await screen.findByRole("link", { name: "Data Analyst" });
    const analyst = applicationCard("Data Analyst");
    const select = within(analyst).getByRole("combobox", {
      name: "Your status for Data Analyst",
    });
    await user.selectOptions(select, "Offered");

    expect(axios.patch).toHaveBeenCalledWith("/api/applications/8/seeker-status", {
      status: "Offered",
    });
    expect(select).toHaveValue("Offered");
    expect(within(analyst).getByLabelText("Recruiter status for Data Analyst")).toHaveTextContent(
      "Under Review",
    );
  });

  it("restores the previous personal status when the update fails", async () => {
    mockViewer();
    axios.patch.mockRejectedValue({
      response: { data: { message: "Failed to update your status" } },
    });
    const user = userEvent.setup();
    renderHome();

    await screen.findByRole("link", { name: "Junior Software Developer" });
    const developer = applicationCard("Junior Software Developer");
    const select = within(developer).getByRole("combobox", {
      name: "Your status for Junior Software Developer",
    });
    await user.selectOptions(select, "Rejected");

    expect(await screen.findByRole("alert")).toHaveTextContent("Failed to update your status");
    expect(select).toHaveValue("Interview");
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

  it("favorites a saved job and moves it above other saved jobs", async () => {
    mockViewer({
      savedJobs: [
        { id: 5, title: "UX Designer", company: "Pixel Forge", saved_at: "2026-11-15 10:00:00", is_favorite: 0 },
        { id: 6, title: "Data Analyst", company: "Maple Data", saved_at: "2026-11-14 10:00:00", is_favorite: 0 },
      ],
    });
    axios.patch.mockResolvedValue({ data: { jobId: 6, isFavorite: true } });
    const user = userEvent.setup();
    renderHome();

    await user.click(await screen.findByRole("button", { name: "Favorite" }));
    expect(axios.patch).toHaveBeenCalledWith("/api/notifications/saved-jobs/6/favorite", { isFavorite: true });
    const savedJobsSection = screen.getByRole("region", { name: "Saved jobs" });
    const savedJobsList = within(savedJobsSection).getByRole("list");
    const jobLinks = within(savedJobsList).getAllByRole("link");
    expect(jobLinks.map((link) => link.textContent)).toEqual(["Data Analyst", "UX Designer"]);
    expect(screen.getByRole("button", { name: "Unfavorite" })).toHaveAttribute("aria-pressed", "true");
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

describe("Home page status history", () => {
  const timeline = {
    history: [
      { status: "Applied", changed_at: "2026-10-20 10:00:00" },
      { status: "Under Review", changed_at: "2026-10-21 09:30:00" },
      { status: "Interview", changed_at: "2026-10-23 14:00:00" },
    ],
  };

  it("loads and shows the status history of one application in order", async () => {
    const history = vi.fn(() => Promise.resolve({ data: timeline }));
    mockViewer({ history });
    const user = userEvent.setup();
    renderHome();

    await screen.findByRole("link", { name: "Data Analyst" });
    expect(screen.queryByRole("list", { name: "Status history" })).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "View status history for Data Analyst" }),
    );

    const list = await screen.findByRole("list", { name: "Status history" });
    expect(history).toHaveBeenCalledWith("/api/applications/8");
    const entries = within(list).getAllByRole("listitem");
    expect(entries).toHaveLength(3);
    expect(entries[0]).toHaveTextContent("Applied");
    expect(entries[1]).toHaveTextContent("Under Review");
    expect(entries[2]).toHaveTextContent("Interview");
    expect(applicationCard("Data Analyst")).toContainElement(list);
  });

  it("hides the history again when toggled", async () => {
    mockViewer({ history: () => Promise.resolve({ data: timeline }) });
    const user = userEvent.setup();
    renderHome();

    await screen.findByRole("link", { name: "Data Analyst" });
    const toggle = screen.getByRole("button", { name: "View status history for Data Analyst" });
    await user.click(toggle);
    await screen.findByRole("list", { name: "Status history" });

    await user.click(screen.getByRole("button", { name: "Hide status history for Data Analyst" }));
    expect(screen.queryByRole("list", { name: "Status history" })).not.toBeInTheDocument();
  });

  it("shows a loading message while the history is being fetched", async () => {
    mockViewer({ history: () => new Promise(() => {}) });
    const user = userEvent.setup();
    renderHome();

    await screen.findByRole("link", { name: "Data Analyst" });
    await user.click(
      screen.getByRole("button", { name: "View status history for Data Analyst" }),
    );

    expect(await screen.findByText("Loading status history...")).toBeInTheDocument();
  });

  it("shows an error when the history cannot be loaded", async () => {
    mockViewer({
      history: () => Promise.reject({ response: { data: { message: "Application not found" } } }),
    });
    const user = userEvent.setup();
    renderHome();

    await screen.findByRole("link", { name: "Data Analyst" });
    await user.click(
      screen.getByRole("button", { name: "View status history for Data Analyst" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Application not found");
  });

  it("shows an empty message when an application has no history", async () => {
    mockViewer({ history: () => Promise.resolve({ data: { history: [] } }) });
    const user = userEvent.setup();
    renderHome();

    await screen.findByRole("link", { name: "Data Analyst" });
    await user.click(
      screen.getByRole("button", { name: "View status history for Data Analyst" }),
    );

    expect(await screen.findByText("No status history yet.")).toBeInTheDocument();
  });
});
