import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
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

function renderPage(entry = "/jobs/3") {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/jobs/:id" element={<JobDetails />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("JobDetails page", () => {
  it("requests the job using the id from the URL", async () => {
    axios.get.mockResolvedValue({ data: job });
    renderPage();
    await screen.findByRole("heading", { name: "Data Analyst" });

    expect(axios.get).toHaveBeenCalledWith("/api/jobs/3");
  });

  it("shows the full job description and details", async () => {
    axios.get.mockResolvedValue({ data: job });
    renderPage();

    expect(await screen.findByRole("heading", { name: "Data Analyst" })).toBeInTheDocument();
    expect(screen.getByText("Laurentian Insights")).toBeInTheDocument();
    expect(screen.getByText("Toronto, ON")).toBeInTheDocument();
    expect(screen.getByText("Full-time")).toBeInTheDocument();
    expect(screen.getByText("Data Science")).toBeInTheDocument();
    expect(screen.getByText("$70,000 - $82,000")).toBeInTheDocument();
    expect(screen.getByText(job.description)).toBeInTheDocument();
    expect(screen.getByText(job.requirements)).toBeInTheDocument();
  });

  it("shows placeholders for missing optional fields", async () => {
    axios.get.mockResolvedValue({ data: { ...job, salary: null, requirements: null } });
    renderPage();
    await screen.findByRole("heading", { name: "Data Analyst" });

    expect(screen.getByText("Not listed")).toBeInTheDocument();
    expect(screen.getByText("No specific requirements listed.")).toBeInTheDocument();
  });

  it("shows a not found message for a missing or closed job", async () => {
    axios.get.mockRejectedValue({
      response: { status: 404, data: { message: "Open job not found." } },
    });
    renderPage("/jobs/999");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Job not found");
    expect(alert).toHaveTextContent("This job is no longer available or does not exist.");
    expect(screen.getByRole("link", { name: "Browse all jobs" })).toHaveAttribute("href", "/jobs");
  });

  it("shows the API message for an invalid id", async () => {
    axios.get.mockRejectedValue({
      response: { status: 400, data: { message: "Job ID must be a positive integer." } },
    });
    renderPage("/jobs/abc");

    expect(await screen.findByRole("alert")).toHaveTextContent("Job ID must be a positive integer.");
  });

  it("links back to the search results the user came from", async () => {
    axios.get.mockResolvedValue({ data: job });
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
});
