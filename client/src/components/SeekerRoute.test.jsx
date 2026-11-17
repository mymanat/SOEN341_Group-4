import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import axios from "axios";
import SeekerRoute from "./SeekerRoute";

vi.mock("axios");

function renderRoute() {
  return render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <Routes>
        <Route path="/login" element={<h1>Login page</h1>} />
        <Route element={<SeekerRoute />}>
          <Route path="/dashboard" element={<h1>Seeker dashboard</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => vi.resetAllMocks());

describe("SeekerRoute", () => {
  it("shows the page to a job seeker", async () => {
    axios.get.mockResolvedValue({ data: { role: "JOB_SEEKER" } });
    renderRoute();

    expect(await screen.findByRole("heading", { name: "Seeker dashboard" })).toBeInTheDocument();
  });

  it("blocks recruiters", async () => {
    axios.get.mockResolvedValue({ data: { role: "RECRUITER" } });
    renderRoute();

    expect(await screen.findByRole("heading", { name: "Job seeker access required" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Seeker dashboard" })).not.toBeInTheDocument();
  });

  it("redirects signed-out visitors to the login page", async () => {
    axios.get.mockRejectedValue({ response: { status: 401 } });
    renderRoute();

    expect(await screen.findByRole("heading", { name: "Login page" })).toBeInTheDocument();
  });

  it("offers a retry when the account check fails", async () => {
    axios.get.mockRejectedValueOnce({ response: { status: 500 } });
    axios.get.mockResolvedValueOnce({ data: { role: "JOB_SEEKER" } });
    renderRoute();

    await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Seeker dashboard" })).toBeInTheDocument();
  });
});
