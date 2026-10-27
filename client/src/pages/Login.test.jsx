import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import axios from "axios";
import Login from "./Login";

vi.mock("axios");
beforeEach(() => vi.resetAllMocks());

describe("Login destinations", () => {
  it.each([
    ["RECRUITER", undefined, "Recruiter dashboard"],
    ["JOB_SEEKER", undefined, "Profile page"],
    ["JOB_SEEKER", "/jobs/7", "Original job posting"],
  ])("returns %s to the correct destination (from: %s)", async (role, from, heading) => {
    axios.post.mockResolvedValue({ data: { user: { id: 1, role } } });
    render(<MemoryRouter initialEntries={[{ pathname: "/login", state: { from } }]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/profile" element={<h1>Profile page</h1>} />
        <Route path="/recruiter/dashboard" element={<h1>Recruiter dashboard</h1>} />
        <Route path="/jobs/7" element={<h1>Original job posting</h1>} />
      </Routes>
    </MemoryRouter>);
    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "user@test.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "test-password" } });
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument();
  });
});
