import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import axios from "axios";
import App from "./App";

vi.mock("axios");

beforeEach(() => {
  vi.resetAllMocks();
  window.history.pushState({}, "", "/recommendations");
});

function mockRole(role) {
  axios.get.mockImplementation((url) => {
    if (url === "/api/auth/profile") return Promise.resolve({ data: { role } });
    if (url === "/api/jobs/recommendations") {
      return Promise.resolve({ data: { recommendations: [] } });
    }
    return Promise.resolve({ data: [] });
  });
}

describe("/recommendations access", () => {
  it("shows the page to a job seeker", async () => {
    mockRole("JOB_SEEKER");
    render(<App />);

    expect(await screen.findByRole("heading", { name: "Recommended Jobs" })).toBeInTheDocument();
  });

  it("blocks recruiters without requesting recommendations", async () => {
    mockRole("RECRUITER");
    render(<App />);

    expect(await screen.findByRole("heading", { name: "Job seeker access required" })).toBeInTheDocument();
    expect(axios.get).not.toHaveBeenCalledWith("/api/jobs/recommendations");
  });
});
