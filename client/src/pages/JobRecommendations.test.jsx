import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import JobRecommendations from "./JobRecommendations";

vi.mock("axios");

function job(jobId, matchScore) {
  return {
    jobId,
    title: `Job ${jobId}`,
    company: `Company ${jobId}`,
    location: "Montreal, QC",
    matchScore,
  };
}

function mockRecommendations(recommendations) {
  axios.get.mockResolvedValue({ data: { recommendations } });
}

function renderPage() {
  return render(
    <MemoryRouter>
      <JobRecommendations />
    </MemoryRouter>,
  );
}

describe("JobRecommendations", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("requests the recommendations and shows a loading message", () => {
    axios.get.mockReturnValue(new Promise(() => {}));
    renderPage();

    expect(axios.get).toHaveBeenCalledWith("/api/jobs/recommendations");
    expect(screen.getByText("Finding jobs that match your skills...")).toBeInTheDocument();
  });

  it("lists each job with its company, location, score and link", async () => {
    mockRecommendations([job(7, 80)]);
    renderPage();

    expect(await screen.findByRole("link", { name: "Job 7" })).toHaveAttribute("href", "/jobs/7");
    expect(screen.getByText("Company 7 · Montreal, QC")).toBeInTheDocument();
    expect(screen.getByText("80% match")).toBeInTheDocument();
  });

  function tags(name) {
    const list = screen.getByRole("list", { name });
    return within(list).getAllByRole("listitem").map((item) => item.textContent);
  }

  it("separates the skills the user has from the missing ones", async () => {
    mockRecommendations([
      { ...job(3, 50), matchingSkills: ["React", "SQL"], missingSkills: ["Docker"] },
    ]);
    renderPage();

    await screen.findByRole("link", { name: "Job 3" });
    expect(tags("Required skills you have")).toEqual(["React", "SQL"]);
    expect(tags("Required skills you are missing")).toEqual(["Docker"]);
  });

  it("shows the AI explanation, qualifications and additional requirements", async () => {
    mockRecommendations([{
      ...job(5, 60),
      explanation: "Your React experience fits this role.",
      matchingQualifications: ["Bachelor of Engineering"],
      additionalSkills: ["Figma portfolio"],
      matchingMethod: "ai-assisted",
    }]);
    renderPage();

    expect(await screen.findByText("AI explanation")).toBeInTheDocument();
    expect(screen.getByText("Your React experience fits this role.")).toBeInTheDocument();
    expect(tags("Matching qualifications")).toEqual(["Bachelor of Engineering"]);
    expect(tags("Additional requirements")).toEqual(["Figma portfolio"]);
  });

  it("does not label a rule-based explanation as AI", async () => {
    mockRecommendations([
      { ...job(6, 60), explanation: "You match 3 of 5 skills.", matchingMethod: "rule-based" },
    ]);
    renderPage();

    expect(await screen.findByText("Match summary")).toBeInTheDocument();
    expect(screen.queryByText("AI explanation")).not.toBeInTheDocument();
  });

  it("says no skills are listed when the job has none", async () => {
    mockRecommendations([{ ...job(4, 40), matchingSkills: [], missingSkills: [] }]);
    renderPage();

    expect(await screen.findByText("No skills listed")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: /skills/i })).not.toBeInTheDocument();
  });

  it("shows only the five best matches, highest score first", async () => {
    mockRecommendations([10, 90, 0, 50, 70, 30, 60].map((score, i) => job(i + 1, score)));
    renderPage();

    await screen.findByRole("list");
    expect(screen.getAllByText(/% match$/).map((el) => el.textContent)).toEqual(
      ["90% match", "70% match", "60% match", "50% match", "30% match"],
    );
  });

  it("shows the no matches message when every score is zero", async () => {
    mockRecommendations([job(1, 0)]);
    renderPage();

    expect(await screen.findByText("No strong matches yet")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("asks the user to complete their profile on a 404", async () => {
    axios.get.mockRejectedValue({ response: { status: 404 } });
    renderPage();

    expect(await screen.findByRole("link", { name: "Go to profile" })).toHaveAttribute("href", "/profile");
  });

  it("shows the no matches message when there are no jobs", async () => {
    mockRecommendations([]);
    renderPage();

    expect(await screen.findByText("No strong matches yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Update profile" })).toHaveAttribute("href", "/profile");
    expect(screen.getByRole("link", { name: "Browse jobs" })).toHaveAttribute("href", "/jobs");
  });

  it("sends the user to the resume page when it cannot be read", async () => {
    axios.get.mockRejectedValue({
      response: { status: 422, data: { message: "Could not extract enough readable text from your resume" } },
    });
    renderPage();

    expect(await screen.findByRole("link", { name: "Upload resume" })).toHaveAttribute("href", "/resume");
    expect(screen.getByText("Could not extract enough readable text from your resume")).toBeInTheDocument();
  });

  it("lets the user retry after a server error", async () => {
    axios.get.mockRejectedValueOnce({ response: { status: 500 } });
    axios.get.mockResolvedValue({ data: { recommendations: [job(2, 40)] } });
    renderPage();

    await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByText("40% match")).toBeInTheDocument();
  });
});
