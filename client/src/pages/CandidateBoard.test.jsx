import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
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
    await screen.findByRole("heading", { name: "No candidates match your filters" });
    await user.click(screen.getByRole("button", { name: "Show all candidates" }));
    await screen.findByRole("heading", { name: "Ada" });
    expect(screen.getByLabelText("Skill")).toHaveValue("");
  });

  it("keeps the filters visible for an invalid response and an empty directory", async () => {
    axios.get.mockResolvedValueOnce({ data: "<html></html>" })
      .mockResolvedValueOnce({ data: { candidates: [], hasMore: false } });
    render(<MemoryRouter><CandidateBoard /></MemoryRouter>);
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t load candidates");
    expect(screen.getByLabelText("Skill")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "No candidates listed yet" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Refresh candidates" })).toBeVisible();
  });

  it("saves board visibility immediately and keeps it separate from profile edits", async () => {
    const user = userEvent.setup();
    const profile = { user_id: 2, role: "JOB_SEEKER", first_name: "Ada", last_name: "King", username: "ada", candidate_board_visible: 0 };
    axios.get.mockImplementation(async () => ({ data: { ...profile } }));
    axios.patch.mockImplementation(async (_url, body) => {
      profile.candidate_board_visible = Number(body.candidate_board_visible);
      return { data: { candidate_board_visible: body.candidate_board_visible } };
    });
    axios.put.mockResolvedValue({});
    render(<MemoryRouter><Profile /></MemoryRouter>);
    const visibility = await screen.findByLabelText("List my profile on the recruiter candidate board");
    await user.click(visibility);
    await screen.findByText("Listed for recruiters");
    expect(axios.patch).toHaveBeenCalledWith("/api/auth/profile/board-visibility", { user_id: 2, candidate_board_visible: true });
    await user.click(screen.getByRole("button", { name: "Edit Profile" }));
    await user.type(screen.getByLabelText("Education and qualifications"), "BEng");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));
    await screen.findByText("Profile updated successfully!");
    expect(axios.put.mock.lastCall[1]).not.toHaveProperty("candidate_board_visible");
    axios.patch.mockRejectedValueOnce(new Error("offline"));
    await user.click(visibility);
    await screen.findByRole("alert");
    expect(visibility).toBeChecked();
  });

  it("shows a new listing when the recruiter returns to the board", async () => {
    axios.get.mockResolvedValueOnce({ data: { candidates: [], hasMore: false } })
      .mockResolvedValue({ data: { candidates: [{ username: "newseeker" }], hasMore: false } });
    render(<MemoryRouter><CandidateBoard /></MemoryRouter>);
    await screen.findByText("No candidates listed yet");
    fireEvent.focus(window);
    expect(await screen.findByRole("heading", { name: "newseeker" })).toBeVisible();
  });
});
