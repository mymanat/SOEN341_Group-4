import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import axios from "axios";
import JobStats from "./JobStats";

vi.mock("axios");

const baseStats = {
  jobId: 3,
  views: 12,
  applicants: 6,
  competitionLevel: "Medium",
  ratesAvailable: true,
  responseRate: 67,
  offerRate: 17,
  minApplicationsForRates: 5,
};

function mockStats(stats = baseStats) {
  axios.get.mockResolvedValue({ data: stats });
}

// The value shown under a statistic's label.
function valueOf(label) {
  const term = screen.getByText(label);
  return within(term.parentElement).getByRole("definition").textContent;
}

beforeEach(() => {
  vi.clearAllMocks();
  axios.post = vi.fn().mockResolvedValue({ status: 201, data: { counted: true } });
});

describe("JobStats (US-16)", () => {
  // Tasks 3.1 - 3.3
  it("shows view, applicant, response and offer figures", async () => {
    mockStats();
    render(<JobStats jobId="3" />);

    await screen.findByText("Medium competition");
    expect(screen.getByRole("heading", { name: "Posting statistics" })).toBeInTheDocument();
    expect(valueOf("Job seekers viewed")).toBe("12");
    expect(valueOf("Applicants")).toBe("6");
    expect(valueOf("Recruiter response rate")).toBe("67%");
    expect(valueOf("Offer rate")).toBe("17%");
    expect(axios.get).toHaveBeenCalledWith("/api/jobs/3/stats");
  });

  // Task 3.5
  it.each([
    ["Low", "Few people have applied so far."],
    ["Medium", "A moderate number of people have applied."],
    ["High", "Many people have applied to this posting."],
  ])("shows the %s competition level with an explanation", async (level, hint) => {
    mockStats({ ...baseStats, competitionLevel: level });
    render(<JobStats jobId="3" />);

    const badge = await screen.findByTestId("competition-level");
    expect(badge).toHaveTextContent(`${level} competition`);
    expect(badge).toHaveClass(`job-stats-competition-${level.toLowerCase()}`);
    expect(screen.getByText(hint)).toBeInTheDocument();
  });

  it("explains hidden rates when there are too few applications", async () => {
    mockStats({
      ...baseStats,
      applicants: 2,
      competitionLevel: "Low",
      ratesAvailable: false,
      responseRate: null,
      offerRate: null,
    });
    render(<JobStats jobId="3" />);

    expect(await screen.findByText(/appear once this posting has 5 applications/)).toBeInTheDocument();
    expect(valueOf("Recruiter response rate")).toBe("—");
    expect(valueOf("Offer rate")).toBe("—");
  });

  it("shows zero counts for a posting with no activity", async () => {
    mockStats({ ...baseStats, views: 0, applicants: 0, competitionLevel: "Low", ratesAvailable: false, responseRate: null, offerRate: null });
    render(<JobStats jobId="3" />);

    await screen.findByText("Low competition");
    expect(valueOf("Job seekers viewed")).toBe("0");
    expect(valueOf("Applicants")).toBe("0");
  });

  // Task 3.4
  it("records the view before loading statistics when asked to", async () => {
    const calls = [];
    axios.post.mockImplementation((url) => {
      calls.push(`POST ${url}`);
      return Promise.resolve({ data: { counted: true } });
    });
    axios.get.mockImplementation((url) => {
      calls.push(`GET ${url}`);
      return Promise.resolve({ data: baseStats });
    });

    render(<JobStats jobId="3" recordView />);
    await screen.findByText("Medium competition");

    expect(calls).toEqual(["POST /api/jobs/3/view", "GET /api/jobs/3/stats"]);
  });

  it("does not record a view by default", async () => {
    mockStats();
    render(<JobStats jobId="3" />);
    await screen.findByText("Medium competition");

    expect(axios.post).not.toHaveBeenCalled();
  });

  it("still shows statistics when recording the view fails", async () => {
    axios.post.mockRejectedValue({ response: { status: 500 } });
    mockStats();
    render(<JobStats jobId="3" recordView />);

    expect(await screen.findByText("Medium competition")).toBeInTheDocument();
  });

  it("shows a loading message, then a fallback when statistics fail to load", async () => {
    axios.get.mockRejectedValue({ response: { status: 500 } });
    render(<JobStats jobId="3" />);

    expect(screen.getByText("Loading statistics...")).toBeInTheDocument();
    expect(await screen.findByText("Statistics are unavailable right now.")).toBeInTheDocument();
  });

  it("treats a malformed response as unavailable", async () => {
    mockStats({ title: "Data Analyst" });
    render(<JobStats jobId="3" />);

    expect(await screen.findByText("Statistics are unavailable right now.")).toBeInTheDocument();
  });

  it("reloads when the refresh key changes", async () => {
    mockStats();
    const { rerender } = render(<JobStats jobId="3" refreshKey="Opened" />);
    await screen.findByText("Medium competition");

    axios.get.mockResolvedValue({ data: { ...baseStats, applicants: 7 } });
    rerender(<JobStats jobId="3" refreshKey="Applied" />);

    expect(await screen.findByText("7")).toBeInTheDocument();
    expect(axios.get).toHaveBeenCalledTimes(2);
  });
});
