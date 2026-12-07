import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import JobSearch from "./JobSearch";

vi.mock("axios");

const sampleJobs = [
  {
    id: 1,
    title: "Junior Software Developer",
    company: "Maple Tech Solutions",
    location: "Montreal, QC",
    employment_type: "Full-time",
    category: "Software Engineering",
    salary: "$65,000 - $75,000",
    description: "Build web applications with React.",
    created_at: "2026-10-01 09:00:00",
  },
  {
    id: 2,
    title: "Data Analyst",
    company: "Laurentian Insights",
    location: "Toronto, ON",
    employment_type: "Part-time",
    category: "Data Science",
    salary: null,
    description: "Turn data into dashboards.",
    created_at: "2026-10-02 09:00:00",
  },
];

function mockJobsResponse(data, pagination = {}) {
  axios.get.mockResolvedValue({
    data: {
      data,
      pagination: { page: 1, limit: 6, total: data.length, totalPages: 1, ...pagination },
    },
  });
}

function renderPage(url = "/jobs") {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <JobSearch />
    </MemoryRouter>
  );
}

// Params sent in the most recent API call
function lastRequestParams() {
  const calls = axios.get.mock.calls.filter(([url]) => url === "/api/jobs");
  const call = calls.at(-1);
  expect(call).toBeTruthy();
  return Object.fromEntries(call[1].params);
}

beforeEach(() => {
  vi.clearAllMocks();
});

// Task 4.6
describe("JobSearch page", () => {
  it("shows a loading state while jobs are being fetched", () => {
    axios.get.mockReturnValue(new Promise(() => {}));
    renderPage();

    expect(screen.getByText("Loading jobs...")).toBeInTheDocument();
  });

  it("displays a card for each job returned by the API", async () => {
    mockJobsResponse(sampleJobs);
    renderPage();

    expect(await screen.findByText("2 jobs found")).toBeInTheDocument();

    const cards = screen.getAllByRole("link", { name: /Developer|Analyst/ });
    expect(cards).toHaveLength(2);

    const first = within(cards[0]);
    expect(first.getByRole("heading", { name: "Junior Software Developer" })).toBeInTheDocument();
    expect(first.getByText("Maple Tech Solutions")).toBeInTheDocument();
    expect(first.getByText("Montreal, QC")).toBeInTheDocument();
    expect(first.getByText("Full-time")).toBeInTheDocument();
    expect(first.getByText("Software Engineering")).toBeInTheDocument();
    expect(first.getByText("$65,000 - $75,000")).toBeInTheDocument();
    expect(first.getByText("Build web applications with React.")).toBeInTheDocument();
    expect(first.getByText("Opened")).toBeInTheDocument();
  });

<<<<<<< HEAD
=======
  it("toggles the saved job's heart without following the card link", async () => {
    const user = userEvent.setup();
    axios.get.mockImplementation(async (url) => {
      if (url === "/api/jobs") {
        return { data: { data: sampleJobs, pagination: { page: 1, totalPages: 1, total: 2 } } };
      }
      if (url === "/api/notifications/saved-jobs") return { data: [{ id: 1, is_favorite: 0 }] };
      return { data: [] };
    });
    axios.patch.mockResolvedValue({ data: { isFavorite: true } });
    renderPage();

    const [savedHeart, unsavedHeart] = await screen.findAllByRole("button", { name: "Favorite" });
    expect(unsavedHeart).toBeDisabled();
    expect(savedHeart.closest("a")).toBeNull();
    await user.click(savedHeart);
    expect(axios.patch).toHaveBeenCalledWith("/api/notifications/saved-jobs/1/favorite", { isFavorite: true });
    expect(await screen.findByRole("button", { name: "Unfavorite" })).toHaveAttribute("aria-pressed", "true");
  });

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  it("shows a placeholder when a job has no salary", async () => {
    mockJobsResponse(sampleJobs);
    renderPage();

    const card = within(await screen.findByRole("link", { name: /Data Analyst/ }));
    expect(card.getByText("Salary not listed")).toBeInTheDocument();
  });

  it("links each card to its job details page", async () => {
    mockJobsResponse(sampleJobs);
    renderPage();

    const card = await screen.findByRole("link", { name: /Data Analyst/ });
    expect(card).toHaveAttribute("href", "/jobs/2");
  });

<<<<<<< HEAD
=======
  it("restores the sort from the URL and starts on page one after changing it", async () => {
    mockJobsResponse(sampleJobs);
    renderPage("/jobs?search=data&page=2&sort=oldest");
    await screen.findByText("2 jobs found");
    const sort = screen.getByLabelText("Sort by");
    expect(sort).toHaveValue("oldest");
    await userEvent.selectOptions(sort, "salary_desc");
    expect(lastRequestParams()).toEqual({ search: "data", sort: "salary_desc", limit: "6" });
    await userEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(lastRequestParams().sort).toBe("salary_desc");
  });

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  it("uses singular wording for one result", async () => {
    mockJobsResponse([sampleJobs[0]]);
    renderPage();

    expect(await screen.findByText("1 job found")).toBeInTheDocument();
  });

  it("sends the keyword and filters to the API when searching", async () => {
    const user = userEvent.setup();
    mockJobsResponse(sampleJobs);
    renderPage();
    await screen.findByText("2 jobs found");

    await user.type(screen.getByLabelText("Keywords"), "developer");
    await user.type(screen.getByLabelText("Location"), "Montreal");
    await user.selectOptions(screen.getByLabelText("Category"), "Software Engineering");
    await user.selectOptions(screen.getByLabelText("Employment type"), "Full-time");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(lastRequestParams()).toEqual({
      search: "developer",
      location: "Montreal",
      category: "Software Engineering",
      employment_type: "Full-time",
      limit: "6",
    });
  });

  it("does not send empty or whitespace-only filters", async () => {
    const user = userEvent.setup();
    mockJobsResponse(sampleJobs);
    renderPage("/jobs?search=old");
    await screen.findByText("2 jobs found");

    await user.clear(screen.getByLabelText("Keywords"));
    await user.type(screen.getByLabelText("Keywords"), "   ");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(lastRequestParams()).toEqual({ limit: "6" });
  });

<<<<<<< HEAD
=======
  // US-05
  it("sends the chosen minimum salary and keeps it in the URL", async () => {
    const user = userEvent.setup();
    mockJobsResponse(sampleJobs);
    renderPage("/jobs?min_salary=60000");
    await screen.findByText("2 jobs found");

    expect(lastRequestParams()).toEqual({ min_salary: "60000", limit: "6" });
    expect(screen.getByLabelText("Minimum salary")).toHaveValue("60000");

    await user.selectOptions(screen.getByLabelText("Minimum salary"), "$100,000+");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(lastRequestParams()).toEqual({ min_salary: "100000", limit: "6" });
  });

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  it("loads filters from the URL and fills in the form", async () => {
    mockJobsResponse(sampleJobs);
    renderPage("/jobs?search=data&category=Data+Science");
    await screen.findByText("2 jobs found");

    expect(lastRequestParams()).toEqual({ search: "data", category: "Data Science", limit: "6" });
    expect(screen.getByLabelText("Keywords")).toHaveValue("data");
    expect(screen.getByLabelText("Category")).toHaveValue("Data Science");
  });

  it("clears the form and the filters when Clear is clicked", async () => {
    const user = userEvent.setup();
    mockJobsResponse(sampleJobs);
    renderPage("/jobs?search=data&location=Toronto");
    await screen.findByText("2 jobs found");

    await user.click(screen.getByRole("button", { name: "Clear" }));

    expect(screen.getByLabelText("Keywords")).toHaveValue("");
    expect(screen.getByLabelText("Location")).toHaveValue("");
    expect(lastRequestParams()).toEqual({ limit: "6" });
  });

  it("shows a no results message with a way to clear filters", async () => {
    mockJobsResponse([]);
    renderPage("/jobs?search=astronaut");

    expect(await screen.findByRole("heading", { name: "No jobs found" })).toBeInTheDocument();
    expect(screen.getByText("Try different keywords or remove some filters.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeInTheDocument();
  });

  it("shows a different message when there are no jobs at all", async () => {
    mockJobsResponse([]);
    renderPage();

    expect(await screen.findByText(/There are no open positions right now/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Clear filters" })).not.toBeInTheDocument();
  });

  it("shows the error message returned by the API", async () => {
    axios.get.mockRejectedValue({
      response: { status: 400, data: { message: "search must not exceed 100 characters." } },
    });
    renderPage();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Something went wrong");
    expect(alert).toHaveTextContent("search must not exceed 100 characters.");
  });

  it("shows a generic error when the server cannot be reached", async () => {
    axios.get.mockRejectedValue(new Error("Network Error"));
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Failed to load jobs. Please try again."
    );
  });

  it("hides pagination when there is only one page", async () => {
    mockJobsResponse(sampleJobs);
    renderPage();
    await screen.findByText("2 jobs found");

    expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();
  });

  it("shows pagination and requests the next page", async () => {
    const user = userEvent.setup();
    mockJobsResponse(sampleJobs, { page: 1, total: 8, totalPages: 2 });
    window.scrollTo = vi.fn();
    renderPage();

    const pagination = await screen.findByRole("navigation", { name: "Pagination" });
    expect(within(pagination).getByText("Page 1 of 2")).toBeInTheDocument();
    expect(within(pagination).getByRole("button", { name: "Previous" })).toBeDisabled();

    await user.click(within(pagination).getByRole("button", { name: "Next" }));

    expect(lastRequestParams()).toEqual({ page: "2", limit: "6" });
  });

  it("disables Next on the last page", async () => {
    mockJobsResponse(sampleJobs, { page: 2, total: 8, totalPages: 2 });
    renderPage("/jobs?page=2");

    const pagination = await screen.findByRole("navigation", { name: "Pagination" });
    expect(within(pagination).getByRole("button", { name: "Next" })).toBeDisabled();
    expect(within(pagination).getByRole("button", { name: "Previous" })).toBeEnabled();
  });
});
