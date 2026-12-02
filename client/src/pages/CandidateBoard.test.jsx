import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import CandidateBoard from "./CandidateBoard";
import Profile from "./Profile";

vi.mock("axios");

describe("Candidate board", () => {
  it("searches, shows profile details and clears filters", async () => {
    const user = userEvent.setup();
    axios.get.mockImplementation((_url, { params }) => Promise.resolve({ data: {
      candidates: params.get("skill") ? [] : [{ username: "ada", first_name: "Ada", skills: "SQL", bio: "Analyst" }],
      hasMore: false,
    } }));
    render(<MemoryRouter><CandidateBoard /></MemoryRouter>);
    await screen.findByRole("heading", { name: "Ada" });
    await user.click(screen.getByText("View profile"));
    expect(screen.getByText("Analyst")).toBeVisible();
    await user.type(screen.getByLabelText("Skill"), "Java");
    await user.click(screen.getByRole("button", { name: "Search candidates" }));
    await screen.findByText("No candidates found.");
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await screen.findByRole("heading", { name: "Ada" });
    expect(screen.getByLabelText("Skill")).toHaveValue("");
  });

  it("lets a seeker publish their qualifications and change their board visibility", async () => {
    const user = userEvent.setup();
    const profile = { role: "JOB_SEEKER", first_name: "Ada", last_name: "King", username: "ada", candidate_board_visible: 0 };
    axios.get.mockResolvedValue({ data: profile });
    axios.put.mockImplementation(async (_url, data) => {
      Object.assign(profile, { candidate_board_visible: Number(data.candidate_board_visible), education: data.education });
    });
    render(<MemoryRouter><Profile /></MemoryRouter>);
    await user.click(await screen.findByRole("button", { name: "Edit Profile" }));
    const visibility = screen.getByLabelText("List my profile on the recruiter candidate board");
    expect(visibility).not.toBeChecked();
    await user.click(visibility);
    await user.type(screen.getByLabelText("Education and qualifications"), "BEng");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));
    await waitFor(() => expect(screen.getByText("Listed for recruiters")).toBeVisible());
    expect(axios.put).toHaveBeenCalledWith("/api/auth/profile", expect.objectContaining({ education: "BEng", candidate_board_visible: true }));
  });
});
