import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import axios from "axios";
import Navbar from "./Navbar";

vi.mock("axios");

function renderNavbar(entry = "/profile") {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Navbar />
      <Routes>
        <Route path="/profile" element={<h1>Profile page</h1>} />
        <Route path="/login" element={<h1>Login page</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => vi.resetAllMocks());

describe("Navbar logout", () => {
  it("logs out and replaces the signed-in navigation with login links", async () => {
    axios.get.mockResolvedValueOnce({ data: { user_id: 1 } });
    axios.get.mockRejectedValue({ response: { status: 401 } });
    axios.post.mockResolvedValue({ data: { message: "Logout successful" } });
    renderNavbar();
    const logout = await screen.findByRole("button", { name: "Logout" });
    expect(screen.queryByRole("link", { name: "Login" })).not.toBeInTheDocument();
    await userEvent.click(logout);
    expect(axios.post).toHaveBeenCalledWith("/api/auth/logout");
    expect(await screen.findByRole("heading", { name: "Login page" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
  });

  it("keeps the user on the page and permits retry if logout fails", async () => {
    axios.get.mockResolvedValue({ data: { user_id: 1 } });
    axios.post.mockRejectedValue(new Error("Network error"));
    renderNavbar();
    await userEvent.click(await screen.findByRole("button", { name: "Logout" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to log out");
    expect(screen.getByRole("heading", { name: "Profile page" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Logout" })).toBeEnabled();
  });

  it("shows guest links when there is no session", async () => {
    axios.get.mockRejectedValue({ response: { status: 401 } });
    renderNavbar("/login");
    await waitFor(() => expect(axios.get).toHaveBeenCalledWith("/api/auth/profile"));
    expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Get Started" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
  });
});
