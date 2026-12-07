import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import axios from "axios";
import RecruiterDashboard from "./RecruiterDashboard";
import CreateJob from "./CreateJob";
import EditJob from "./EditJob";
import App from "../App";
import RecruiterRoute from "../components/RecruiterRoute";

vi.mock("axios");
const jobs = [
  { id: 1, title: "Frontend Developer", company: "Maple Tech", location: "Montreal", employment_type: "Full-time", category: "Software Engineering", description: "Build useful interfaces.", status: "OPEN", created_at: "2026-10-20 09:00:00" },
  { id: 2, title: "Product Designer", company: "Maple Tech", description: "Design our next product.", status: "CLOSED" },
];

function mockDashboard(jobData = jobs, applications = []) {
  axios.get.mockImplementation((url) => {
    if (url === "/api/recruiter/applications") return Promise.resolve({ data: applications });
    return Promise.resolve({ data: jobData });
  });
}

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
    mockDashboard();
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

<<<<<<< HEAD
=======
  it("reopens a closed posting and moves it into the Open filter", async () => {
    mockDashboard();
    axios.patch.mockResolvedValue({ data: { jobId: 2, status: "OPEN" } });
    showPage(<RecruiterDashboard />);
    await screen.findByRole("heading", { name: "Product Designer" });
    const filter = screen.getByLabelText("Status");
    await userEvent.selectOptions(filter, "CLOSED");
    await userEvent.click(screen.getByRole("button", { name: "Reopen posting" }));
    expect(axios.patch).toHaveBeenCalledWith("/api/recruiter/jobs/2/status", { status: "OPEN" });
    await screen.findByText('"Product Designer" is now open.');
    expect(screen.queryByRole("heading", { name: "Product Designer" })).not.toBeInTheDocument();
    await userEvent.selectOptions(filter, "OPEN");
    const posting = screen.getByRole("article", { name: "Product Designer" });
    expect(within(posting).getByRole("link", { name: "View posting" })).toHaveAttribute("href", "/jobs/2");
  });

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  it("saves an application deadline on an open posting", async () => {
    mockDashboard([jobs[0]]);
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
    mockDashboard([jobs[0]]);
    showPage(<RecruiterDashboard />);
    await userEvent.click(await screen.findByRole("button", { name: "Close posting" }));
    expect(screen.getByRole("group", { name: "Close Frontend Developer" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Keep open" }));
    expect(screen.queryByRole("group", { name: "Close Frontend Developer" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close posting" })).toBeEnabled();
    expect(axios.patch).not.toHaveBeenCalled();
  });

  it("notifies the candidate when an application status changes", async () => {
    mockDashboard(jobs, [{
      id: 9,
      job_title: "Frontend Developer",
      applicant_name: "Ada Lovelace",
      applicant_email: "ada@example.com",
      status: "Applied",
      interview_at: null,
      applied_at: "2026-11-01 12:00:00",
    }]);
    axios.patch.mockResolvedValue({
      data: { message: "Application updated", status: "Under Review", interviewAt: null },
    });
    showPage(<RecruiterDashboard />);
    expect(await screen.findByRole("heading", { name: "Ada Lovelace" })).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Status for Ada Lovelace"), "Under Review");
    await userEvent.click(screen.getByRole("button", { name: "Update Ada Lovelace" }));
    expect(axios.patch).toHaveBeenCalledWith("/api/recruiter/applications/9/status", { status: "Under Review" });
    expect(await screen.findByText("The candidate was notified of this update.")).toBeInTheDocument();
  });

  it("sends an interview invitation with a future time", async () => {
    mockDashboard([jobs[0]], [{
      id: 9,
      job_title: "Frontend Developer",
      applicant_name: "Ada Lovelace",
      applicant_email: "ada@example.com",
      status: "Applied",
      interview_at: null,
    }]);
    axios.patch.mockResolvedValue({
      data: { message: "Application updated", status: "Interview", interviewAt: "2027-06-01T14:00:00.000Z" },
    });
    showPage(<RecruiterDashboard />);
    await userEvent.selectOptions(await screen.findByLabelText("Status for Ada Lovelace"), "Interview");
    fireEvent.change(screen.getByLabelText("Interview time for Ada Lovelace"), { target: { value: "2027-06-01T10:00" } });
    await userEvent.click(screen.getByRole("button", { name: "Update Ada Lovelace" }));
    expect(axios.patch).toHaveBeenCalledWith("/api/recruiter/applications/9/status", {
      status: "Interview",
      interviewAt: new Date("2027-06-01T10:00").toISOString(),
    });
  });
  it("preserves the open posting when closing fails", async () => {
    mockDashboard([jobs[0]]);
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

<<<<<<< HEAD
=======
  it("requires a pay frequency for a salary and keeps hourly cents", async () => {
    axios.post.mockResolvedValue({ data: { id: 3 } });
    showPage(<CreateJob />, "/recruiter/jobs/new");
    fireEvent.change(screen.getByLabelText("Job title *"), { target: { value: "Developer" } });
    fireEvent.change(screen.getByLabelText("Company *"), { target: { value: "Maple Tech" } });
    fireEvent.change(screen.getByLabelText("Job description *"), { target: { value: "Build interfaces" } });
    fireEvent.change(screen.getByLabelText("Salary (CAD)"), { target: { value: "26.5" } });
    const submit = screen.getByRole("button", { name: "Publish posting" });
    await userEvent.click(submit);
    expect(axios.post).not.toHaveBeenCalled();
    await userEvent.selectOptions(screen.getByLabelText("Pay frequency"), "hour");
    await userEvent.click(submit);
    expect(axios.post).toHaveBeenCalledWith("/api/recruiter/jobs", expect.objectContaining({ salary: "CAD 26.50 / hour" }));
  });

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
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

function showEditor() {
  return render(<MemoryRouter initialEntries={["/recruiter/jobs/1/edit"]}>
    <Routes>
      <Route path="/recruiter/jobs/:id/edit" element={<EditJob />} />
      <Route path="/recruiter/dashboard" element={<h1>Your job postings</h1>} />
      <Route path="/login" element={<h1>Login page</h1>} />
    </Routes>
  </MemoryRouter>);
}

describe("Editing job postings", () => {
  it("loads existing optional and custom values and retains edits after a save failure", async () => {
    axios.get.mockResolvedValue({ data: {
      ...jobs[0], status: "CLOSED", location: null, salary: null, requirements: null,
      category: "Engineering", employment_type: "Temporary",
    } });
    axios.put.mockRejectedValueOnce(new Error("Unavailable")).mockResolvedValue({ data: { jobId: 1 } });
    showEditor();
    expect(screen.getByText("Loading your posting...")).toBeInTheDocument();
    expect(await screen.findByLabelText("Job title *")).toHaveValue("Frontend Developer");
    expect(screen.getByLabelText("Location")).toHaveValue("");
<<<<<<< HEAD
    expect(screen.getByLabelText("Salary")).toHaveValue("");
=======
    expect(screen.getByLabelText("Salary (CAD)")).toHaveValue("");
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    expect(screen.getByLabelText("Requirements")).toHaveValue("");
    expect(screen.getByLabelText("Category")).toHaveValue("Engineering");
    expect(screen.getByLabelText("Employment type")).toHaveValue("Temporary");
    fireEvent.change(screen.getByLabelText("Job title *"), { target: { value: "  Updated developer  " } });
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("could not save");
    expect(screen.getByLabelText("Job title *")).toHaveValue("  Updated developer  ");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("heading", { name: "Your job postings" })).toBeInTheDocument();
    expect(axios.put).toHaveBeenLastCalledWith("/api/recruiter/jobs/1", {
      title: "Updated developer", company: "Maple Tech", description: "Build useful interfaces.",
      location: "", salary: "", requirements: "", category: "Engineering", employment_type: "Temporary",
    });
    expect(axios.post).not.toHaveBeenCalled();
  });

  it("retries a failed load", async () => {
    axios.get.mockRejectedValueOnce(new Error("Unavailable")).mockResolvedValue({ data: jobs[0] });
    showEditor();
    expect(await screen.findByRole("alert")).toHaveTextContent("could not load");
    expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByLabelText("Job title *")).toHaveValue("Frontend Developer");
  });

  it("shows missing or inaccessible postings as an error", async () => {
    axios.get.mockRejectedValue({ response: { status: 404, data: { message: "Job not found" } } });
    showEditor();
    expect(await screen.findByRole("alert")).toHaveTextContent("Job not found");
    expect(screen.queryByLabelText("Job title *")).not.toBeInTheDocument();
  });

  it("redirects to login when the load session expires", async () => {
    axios.get.mockRejectedValue({ response: { status: 401 } });
    showEditor();
    expect(await screen.findByRole("heading", { name: "Login page" })).toBeInTheDocument();
  });

  it("redirects to login when the save session expires", async () => {
    axios.get.mockResolvedValue({ data: jobs[0] });
    axios.put.mockRejectedValue({ response: { status: 401 } });
    showEditor();
    await screen.findByLabelText("Job title *");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("heading", { name: "Login page" })).toBeInTheDocument();
  });

  it("cancels editing without submitting changes", async () => {
    axios.get.mockResolvedValue({ data: jobs[0] });
    showEditor();
    fireEvent.change(await screen.findByLabelText("Job title *"), { target: { value: "Unsaved title" } });
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(await screen.findByRole("heading", { name: "Your job postings" })).toBeInTheDocument();
    expect(axios.put).not.toHaveBeenCalled();
  });

  it("rejects a whitespace-only required field when editing", async () => {
    axios.get.mockResolvedValue({ data: jobs[0] });
    showEditor();
    fireEvent.change(await screen.findByLabelText("Job title *"), { target: { value: "   " } });
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("cannot be blank");
    expect(axios.put).not.toHaveBeenCalled();
  });

  it("offers edit links for open and closed postings", async () => {
    mockDashboard();
    showPage(<RecruiterDashboard />);
    const openPosting = await screen.findByRole("article", { name: "Frontend Developer" });
    const closedPosting = screen.getByRole("article", { name: "Product Designer" });
    expect(within(openPosting).getByRole("link", { name: "Edit posting" }))
      .toHaveAttribute("href", "/recruiter/jobs/1/edit");
    expect(within(closedPosting).getByRole("link", { name: "Edit posting" }))
      .toHaveAttribute("href", "/recruiter/jobs/2/edit");
  });

  it("edits a posting through the app routes and reloads the updated dashboard", async () => {
    let posting = { ...jobs[0] };
    axios.get.mockImplementation((url) => {
      if (url === "/api/auth/profile") return Promise.resolve({ data: { id: 1, role: "RECRUITER" } });
      if (url === "/api/recruiter/jobs") return Promise.resolve({ data: [posting] });
      if (url === "/api/recruiter/jobs/1") return Promise.resolve({ data: posting });
      if (url === "/api/recruiter/applications") return Promise.resolve({ data: [] });
      return Promise.resolve({ data: { unreadCount: 0 } });
    });
    axios.put.mockImplementation((url, payload) => {
      posting = { ...posting, ...payload };
      return Promise.resolve({ data: { jobId: 1 } });
    });
    window.history.replaceState({}, "", "/recruiter/dashboard");
    render(<App />);
    await userEvent.click(await screen.findByRole("link", { name: "Edit posting" }));
    expect(window.location.pathname).toBe("/recruiter/jobs/1/edit");
    fireEvent.change(await screen.findByLabelText("Job title *"), { target: { value: "Senior Developer" } });
<<<<<<< HEAD
    fireEvent.change(screen.getByLabelText("Salary"), { target: { value: "CAD 90000/year" } });
=======
    fireEvent.change(screen.getByLabelText("Salary (CAD)"), { target: { value: "85000" } });
    await userEvent.selectOptions(screen.getByLabelText("Pay frequency"), "year");
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("heading", { name: "Senior Developer" })).toBeInTheDocument();
    expect(screen.getByText("Your job posting has been updated.")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/recruiter/dashboard");
    expect(axios.put).toHaveBeenCalledWith("/api/recruiter/jobs/1", expect.objectContaining({
<<<<<<< HEAD
      title: "Senior Developer", salary: "CAD 90000/year",
=======
      title: "Senior Developer", salary: "CAD 85,000 / year",
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    }));
  });
});
