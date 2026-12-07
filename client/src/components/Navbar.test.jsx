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

  it("shows unread notifications and marks one read when it is opened", async () => {
    axios.get.mockImplementation((url) => {
      if (url === "/api/auth/profile") {
        return Promise.resolve({ data: { role: "JOB_SEEKER" } });
      }
      if (url === "/api/notifications/unread-count") {
        return Promise.resolve({ data: { unreadCount: 1 } });
      }
      if (url === "/api/notifications") {
        return Promise.resolve({
          data: {
            notifications: [{
              id: 4,
              type: "INTERVIEW_INVITATION",
              title: "Interview invitation",
              message: "Your interview for Data Analyst is scheduled.",
              link: "/jobs/3",
              is_read: 0,
              created_at: "2026-11-15 18:00:00",
            }],
            hasMore: false,
            unreadCount: 1,
          },
        });
      }
      return Promise.reject(new Error(`unexpected GET ${url}`));
    });
    axios.patch.mockResolvedValue({ data: { message: "Notification marked as read" } });
    render(
      <MemoryRouter initialEntries={["/profile"]}>
        <Navbar />
        <Routes>
          <Route path="/profile" element={<h1>Profile page</h1>} />
          <Route path="/jobs/3" element={<h1>Job page</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Notifications, 1 unread" }));
    expect(await screen.findByText("Your interview for Data Analyst is scheduled.")).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: /Your interview for Data Analyst is scheduled/ }));
    expect(axios.patch).toHaveBeenCalledWith("/api/notifications/4/read");
    expect(await screen.findByRole("heading", { name: "Job page" })).toBeInTheDocument();
  });

  it("keeps read notifications in the inbox and bolds only unread ones", async () => {
    axios.get.mockImplementation((url) => {
      if (url === "/api/auth/profile") {
        return Promise.resolve({ data: { role: "JOB_SEEKER" } });
      }
      if (url === "/api/notifications/unread-count") {
        return Promise.resolve({ data: { unreadCount: 1 } });
      }
      if (url === "/api/notifications") {
        return Promise.resolve({
          data: {
            notifications: [
              {
                id: 4,
                title: "Interview invitation",
                message: "Your interview is scheduled.",
                link: "/jobs/3",
                is_read: 0,
                created_at: "2026-11-15 18:00:00",
              },
              {
                id: 3,
                title: "Application status updated",
                message: "Your application is now Under Review.",
                link: "/jobs/2",
                is_read: 1,
                created_at: "2026-11-14 18:00:00",
              },
            ],
            hasMore: false,
            unreadCount: 1,
          },
        });
      }
      return Promise.reject(new Error(`unexpected GET ${url}`));
    });
    renderNavbar();
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Notifications, 1 unread" }));
    expect(await screen.findByText("Interview invitation")).toHaveProperty("tagName", "STRONG");
    expect(screen.getByText("Application status updated")).toHaveProperty("tagName", "SPAN");
    expect(screen.getByRole("link", { name: /Your application is now Under Review/ })).toBeInTheDocument();
  });

  it("shows guest links when there is no session", async () => {
    axios.get.mockRejectedValue({ response: { status: 401 } });
    renderNavbar("/login");
    await waitFor(() => expect(axios.get).toHaveBeenCalledWith("/api/auth/profile"));
    expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Get Started" })).toBeInTheDocument();
<<<<<<< HEAD
=======
    expect(screen.queryByRole("link", { name: "Resume" })).not.toBeInTheDocument();
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
  });
});

describe("Navbar dashboard link", () => {
<<<<<<< HEAD
  it("shows Insights to job seekers", async () => {
=======
  it("links job seekers to their dashboard", async () => {
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    axios.get.mockImplementation((url) => {
      if (url === "/api/auth/profile") return Promise.resolve({ data: { role: "JOB_SEEKER" } });
      return Promise.resolve({ data: { unreadCount: 0, notifications: [], hasMore: false } });
    });
    renderNavbar();

<<<<<<< HEAD
    expect(await screen.findByRole("link", { name: "Insights" })).toHaveAttribute("href", "/dashboard");
  });

  it("does not show Insights to recruiters or guests", async () => {
=======
    expect(await screen.findByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByRole("link", { name: "Resume" })).toHaveAttribute("href", "/resume");
  });

  it("links recruiters only to the recruiter dashboard", async () => {
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    axios.get.mockImplementation((url) => {
      if (url === "/api/auth/profile") return Promise.resolve({ data: { role: "RECRUITER" } });
      return Promise.resolve({ data: { unreadCount: 0, notifications: [], hasMore: false } });
    });
    renderNavbar();

    expect(await screen.findByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/recruiter/dashboard");
<<<<<<< HEAD
    expect(screen.queryByRole("link", { name: "Insights" })).not.toBeInTheDocument();
=======
    expect(screen.getAllByRole("link", { name: "Dashboard" })).toHaveLength(1);
    expect(screen.queryByRole("link", { name: "Resume" })).not.toBeInTheDocument();
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  });
});
