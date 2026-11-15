import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import axios from "axios";
import RecruiterDashboard from "./RecruiterDashboard";
import CreateJob from "./CreateJob";
import RecruiterRoute from "../components/RecruiterRoute";

vi.mock("axios");
const jobs = [
  { id: 1, title: "Frontend Developer", company: "Maple Tech", location: "Montreal", employment_type: "Full-time", category: "Software Engineering", description: "Build useful interfaces.", status: "OPEN", created_at: "2026-10-20 09:00:00" },
  { id: 2, title: "Product Designer", company: "Maple Tech", description: "Design our next product.", status: "CLOSED" },
];

function showPage(page, entry = "/recruiter/dashboard") {
  return render(<MemoryRouter initialEntries={[entry]}>
    <Routes>
      <Route path={entry} element={page} />
      <Route path="/login" element={<h1>Login page</h1>} />
      {entry !== "/recruiter/dashboard" && <Route path="/recruiter/dashboard" element={<h1>Posting published</h1>} />}
    </Routes>
  </MemoryRouter>);
}

beforeEach(() => vi.resetAllMocks());

describe("Recruiter frontend", () => {
  it("shows only the selected status and closes a posting after confirmation", async () => {
    axios.get.mockResolvedValue({ data: jobs });
    axios.patch.mockResolvedValue({ data: { message: "Closed" } });
    showPage(<RecruiterDashboard />);
    await screen.findByRole("heading", { name: "Frontend Developer" });
    await userEvent.selectOptions(screen.getByLabelText("Status"), "OPEN");
    expect(screen.queryByRole("heading", { name: "Product Designer" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Close posting" }));
    expect(axios.patch).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Confirm close" }));
    await screen.findByText('"Frontend Developer" is now closed.');
    expect(axios.patch).toHaveBeenCalledWith("/api/recruiter/jobs/1/status", { status: "CLOSED" });
    expect(screen.queryByRole("heading", { name: "Frontend Developer" })).not.toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Status"), "CLOSED");
    expect(screen.getByRole("heading", { name: "Frontend Developer" })).toBeInTheDocument();
  });

  it("saves an application deadline on an open posting", async () => {
    axios.get.mockResolvedValue({ data: [jobs[0]] });
    axios.patch.mockResolvedValue({
      data: { applicationDeadline: "2026-12-01T15:00:00.000Z" },
    });
    showPage(<RecruiterDashboard />);
    const input = await screen.findByLabelText("Application deadline for Frontend Developer");
    fireEvent.change(input, { target: { value: "2026-12-01T10:00" } });
    await userEvent.click(screen.getByRole("button", { name: "Save deadline" }));
    expect(axios.patch).toHaveBeenCalledWith("/api/recruiter/jobs/1/deadline", {
      applicationDeadline: new Date("2026-12-01T10:00").toISOString(),
    });
    expect(await screen.findByText("Application deadline saved.")).toBeInTheDocument();
  });

  it("keeps the posting open when the close confirmation is cancelled", async () => {
    axios.get.mockResolvedValue({ data: [jobs[0]] });
    showPage(<RecruiterDashboard />);
    await userEvent.click(await screen.findByRole("button", { name: "Close posting" }));
    expect(screen.getByRole("group", { name: "Close Frontend Developer" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Keep open" }));
    expect(screen.queryByRole("group", { name: "Close Frontend Developer" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close posting" })).toBeEnabled();
    expect(axios.patch).not.toHaveBeenCalled();
  });
  it("preserves the open posting when closing fails", async () => {
    axios.get.mockResolvedValue({ data: [jobs[0]] });
    axios.patch.mockRejectedValue(new Error("Unavailable"));
    showPage(<RecruiterDashboard />);
    await userEvent.click(await screen.findByRole("button", { name: "Close posting" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirm close" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("could not close");
    const card = screen.getByRole("article");
    expect(within(card).getByText("Open")).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Confirm close" })).toBeEnabled();
  });

  it("retries a failed load and displays an empty state", async () => {
    axios.get.mockRejectedValueOnce(new Error("Unavailable")).mockResolvedValue({ data: [] });
    showPage(<RecruiterDashboard />);
    await screen.findByRole("alert");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Your next hire starts here" })).toBeInTheDocument();
  });

  it("retains form values on failure and submits trimmed fields on retry", async () => {
    axios.post.mockRejectedValueOnce(new Error("Unavailable")).mockResolvedValue({ data: { id: 3 } });
    showPage(<CreateJob />, "/recruiter/jobs/new");
    fireEvent.change(screen.getByLabelText("Job title *"), { target: { value: "  Developer  " } });
    fireEvent.change(screen.getByLabelText("Company *"), { target: { value: "  Maple Tech  " } });
    fireEvent.change(screen.getByLabelText("Job description *"), { target: { value: " Build interfaces. " } });
    await userEvent.click(screen.getByRole("button", { name: "Publish posting" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("could not publish");
    expect(screen.getByLabelText("Job title *")).toHaveValue("  Developer  ");
    await userEvent.click(screen.getByRole("button", { name: "Publish posting" }));
    expect(await screen.findByRole("heading", { name: "Posting published" })).toBeInTheDocument();
    expect(axios.post).toHaveBeenLastCalledWith("/api/recruiter/jobs", {
      title: "Developer", company: "Maple Tech", description: "Build interfaces.",
      location: "", employment_type: "", category: "", salary: "", requirements: "",
    });
  });

  it("rejects whitespace-only required fields", async () => {
    showPage(<CreateJob />, "/recruiter/jobs/new");
    for (const label of ["Job title *", "Company *", "Job description *"]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value: "   " } });
    }
    await userEvent.click(screen.getByRole("button", { name: "Publish posting" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("cannot be blank");
    expect(axios.post).not.toHaveBeenCalled();
  });

  it.each([
    ["JOB_SEEKER", "Recruiter access required"],
    ["RECRUITER", "Private dashboard"],
  ])("checks the %s role before rendering the dashboard", async (role, heading) => {
    axios.get.mockResolvedValue({ data: { role } });
    render(<MemoryRouter initialEntries={["/recruiter/dashboard"]}>
      <Routes><Route element={<RecruiterRoute />}>
        <Route path="/recruiter/dashboard" element={<h1>Private dashboard</h1>} />
      </Route></Routes>
    </MemoryRouter>);
    expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument();
    if (role === "JOB_SEEKER") expect(screen.queryByText("Private dashboard")).not.toBeInTheDocument();
  });

  it("redirects expired sessions to login", async () => {
    axios.get.mockRejectedValue({ response: { status: 401 } });
    showPage(<RecruiterDashboard />);
    expect(await screen.findByRole("heading", { name: "Login page" })).toBeInTheDocument();
  });
});
