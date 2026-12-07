import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import ApplicationDashboard from "./ApplicationDashboard";

vi.mock("axios");

const applications = [
  { id: 3, job_id: 7, job_title: "Data Analyst", company: "Laurentian Insights", status: "Rejected", applied_at: "2026-11-02 10:00:00" },
<<<<<<< HEAD
  { id: 2, job_id: 2, job_title: "QA Tester", company: "Northwind Cloud", status: "Interview", applied_at: "2026-10-15 10:00:00" },
=======
  { id: 2, job_id: 2, job_title: "QA Tester", company: "Northwind Cloud", status: "Interview", interview_at: "2026-12-02T17:09:00.000Z", applied_at: "2026-10-15 10:00:00" },
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  { id: 1, job_id: 1, job_title: "Junior Developer", company: "Maple Tech", status: "Under Review", applied_at: "2026-10-10 10:00:00" },
];

const analytics = {
  totalApplications: 3,
  statusCounts: { Applied: 0, "Under Review": 1, Interview: 1, Offered: 0, Rejected: 1 },
  range: "all",
  interval: "week",
  applicationsOverTime: [
    { period: "2026-10-05", count: 1 },
    { period: "2026-10-12", count: 1 },
    { period: "2026-11-02", count: 1 },
  ],
};

function mockApi({ apps = applications, stats = analytics, appsError, statsError } = {}) {
  axios.get.mockImplementation((url) => {
    if (url === "/api/applications/me") {
      return appsError ? Promise.reject(appsError) : Promise.resolve({ data: apps });
    }
    if (url === "/api/applications/me/analytics") {
      return statsError ? Promise.reject(statsError) : Promise.resolve({ data: stats });
    }
    return Promise.reject(new Error(`unexpected GET ${url}`));
  });
}

function renderDashboard() {
  return render(
    <MemoryRouter>
      <ApplicationDashboard />
    </MemoryRouter>,
  );
}

function historyTitles() {
  const list = screen.getAllByRole("list").find((el) => el.classList.contains("dash-history"));
  return within(list)
    .getAllByRole("link")
    .map((link) => link.textContent);
}

beforeEach(() => vi.resetAllMocks());

describe("ApplicationDashboard status breakdown", () => {
  it("shows the total and the count per status, grouping Under Review as Pending", async () => {
    mockApi();
    renderDashboard();

    expect(await screen.findByTestId("total-count")).toHaveTextContent("3");
    expect(screen.getByTestId("count-Pending")).toHaveTextContent("1");
    expect(screen.getByTestId("count-Interview")).toHaveTextContent("1");
    expect(screen.getByTestId("count-Offered")).toHaveTextContent("0");
    expect(screen.getByTestId("count-Rejected")).toHaveTextContent("1");
    expect(screen.getAllByText("33% of total")).toHaveLength(3);
  });

  it("shows zero for every status when there are no applications", async () => {
    mockApi({
      apps: [],
      stats: { ...analytics, totalApplications: 0, statusCounts: {}, applicationsOverTime: [] },
    });
    renderDashboard();

    expect(await screen.findByTestId("total-count")).toHaveTextContent("0");
    expect(screen.getByTestId("count-Pending")).toHaveTextContent("0");
    expect(screen.getAllByText("0% of total")).toHaveLength(4);
  });
});

describe("ApplicationDashboard activity over time", () => {
  it("draws one bar per period", async () => {
    mockApi();
    renderDashboard();

    const chart = await screen.findByRole("list", { name: "Applications submitted over time" });
    expect(within(chart).getAllByRole("listitem")).toHaveLength(3);
    expect(within(chart).getAllByText(/^Week of /)).toHaveLength(3);
  });

  it("requests weekly data for all time first, then re-requests when the controls change", async () => {
    mockApi();
    const user = userEvent.setup();
    renderDashboard();
    await screen.findByTestId("total-count");

    expect(axios.get).toHaveBeenCalledWith("/api/applications/me/analytics", {
      params: { range: "all", interval: "week" },
    });

    await user.selectOptions(screen.getByLabelText("Time range"), "90d");
    expect(axios.get).toHaveBeenLastCalledWith("/api/applications/me/analytics", {
      params: { range: "90d", interval: "week" },
    });

    await user.selectOptions(screen.getByLabelText("Group by"), "month");
    expect(axios.get).toHaveBeenLastCalledWith("/api/applications/me/analytics", {
      params: { range: "90d", interval: "month" },
    });
  });

  it("shows an empty message when nothing was submitted in the period", async () => {
    mockApi({ stats: { ...analytics, applicationsOverTime: [] } });
    renderDashboard();

    expect(
      await screen.findByText("No applications were submitted in this period."),
    ).toBeInTheDocument();
  });
});

describe("ApplicationDashboard history", () => {
  it("lists applications newest first with company, date and status", async () => {
    mockApi();
    renderDashboard();

    expect(await screen.findByRole("link", { name: "Data Analyst" })).toHaveAttribute("href", "/jobs/7");
    expect(historyTitles()).toEqual(["Data Analyst", "QA Tester", "Junior Developer"]);
    expect(screen.getByText("Laurentian Insights")).toBeInTheDocument();
    expect(screen.getAllByText(/^Applied /)).toHaveLength(3);
  });

<<<<<<< HEAD
=======
  it("shows the scheduled interview date only for interview applications", async () => {
    mockApi();
    renderDashboard();
    await screen.findByRole("link", { name: "QA Tester" });

    const interviews = screen.getAllByText(/^Interview: /);
    expect(interviews).toHaveLength(1);
    expect(interviews[0]).toHaveTextContent(/Dec 2, 2026/);
    expect(interviews[0].closest("li")).toHaveTextContent("QA Tester");
  });

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  it("sorts oldest first when asked", async () => {
    mockApi();
    const user = userEvent.setup();
    renderDashboard();
    await screen.findByRole("link", { name: "Data Analyst" });

    await user.selectOptions(screen.getByLabelText("Sort by date"), "oldest");
    expect(historyTitles()).toEqual(["Junior Developer", "QA Tester", "Data Analyst"]);
  });

  it("filters by status label", async () => {
    mockApi();
    const user = userEvent.setup();
    renderDashboard();
    await screen.findByRole("link", { name: "Data Analyst" });

    await user.selectOptions(screen.getByLabelText("Status"), "Pending");
    expect(historyTitles()).toEqual(["Junior Developer"]);

    await user.selectOptions(screen.getByLabelText("Status"), "Offered");
    expect(screen.getByText("No applications match this status.")).toBeInTheDocument();
  });

  it("shows an empty state with a link to browse jobs", async () => {
    mockApi({ apps: [] });
    renderDashboard();

    expect(await screen.findByText(/You have not applied to any jobs yet/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse jobs" })).toHaveAttribute("href", "/jobs");
  });
});

describe("ApplicationDashboard loading and errors", () => {
  it("shows loading messages while data is being fetched", () => {
    axios.get.mockReturnValue(new Promise(() => {}));
    renderDashboard();

    expect(screen.getByText("Loading your analytics...")).toBeInTheDocument();
    expect(screen.getByText("Loading your applications...")).toBeInTheDocument();
  });

  it("shows the server message when analytics cannot be loaded", async () => {
    mockApi({ statsError: { response: { data: { message: "Error retrieving application analytics" } } } });
    renderDashboard();

    expect(await screen.findByText("Error retrieving application analytics")).toBeInTheDocument();
    expect(screen.queryByTestId("total-count")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Data Analyst" })).toBeInTheDocument();
  });

  it("shows an error when the application list cannot be loaded", async () => {
    mockApi({ appsError: new Error("Network Error") });
    renderDashboard();

    expect(await screen.findByText("Could not load your applications.")).toBeInTheDocument();
    expect(await screen.findByTestId("total-count")).toBeInTheDocument();
  });
});
