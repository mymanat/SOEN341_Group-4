import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import JobCard from "../components/JobCard";
import { CATEGORIES, EMPLOYMENT_TYPES } from "../utils/jobs";
import "./JobSearch.css";

const PAGE_SIZE = 6;
<<<<<<< HEAD
const FILTER_FIELDS = ["search", "location", "category", "employment_type"];
=======
const FILTER_FIELDS = ["search", "location", "category", "employment_type", "min_salary"];

// Yearly amounts; the API converts hourly rates to yearly pay before comparing.
const SALARY_OPTIONS = [
  { value: "40000", label: "$40,000+" },
  { value: "60000", label: "$60,000+" },
  { value: "80000", label: "$80,000+" },
  { value: "100000", label: "$100,000+" },
];
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7

function readFilters(searchParams) {
  return {
    search: searchParams.get("search") || "",
    location: searchParams.get("location") || "",
    category: searchParams.get("category") || "",
    employment_type: searchParams.get("employment_type") || "",
<<<<<<< HEAD
=======
    min_salary: searchParams.get("min_salary") || "",
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  };
}

function JobSearch() {
  // The URL is the source of truth, so searches survive refresh and back navigation
  const [searchParams, setSearchParams] = useSearchParams();
  const [formData, setFormData] = useState(() => readFilters(searchParams));

  const [jobs, setJobs] = useState([]);
<<<<<<< HEAD
=======
  const [savedJobs, setSavedJobs] = useState(null);
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  const [applicationStatuses, setApplicationStatuses] = useState({});
  const [pagination, setPagination] = useState({ page: 1, totalPages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const queryString = searchParams.toString();
<<<<<<< HEAD
=======
  const sort = searchParams.get("sort") || "newest";
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  const hasFilters = FILTER_FIELDS.some((field) => searchParams.get(field));

  useEffect(() => {
    let cancelled = false;
    const fetchJobs = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        const params = new URLSearchParams(queryString);
        params.set("limit", PAGE_SIZE);

        const res = await axios.get("/api/jobs", { params });
        if (cancelled) return;
        setJobs(res.data.data);
        setPagination(res.data.pagination);

        try {
          const applicationsRes = await axios.get("/api/applications/me");
          if (cancelled) return;
          if (Array.isArray(applicationsRes.data)) {
            const statuses = {};
            for (const application of applicationsRes.data) {
              statuses[application.job_id] = application.status;
            }
            setApplicationStatuses(statuses);
          }
        } catch {
          if (!cancelled) setApplicationStatuses({});
        }
      } catch (err) {
        if (cancelled) return;
        setJobs([]);
        setErrorMessage(err.response?.data?.message || "Failed to load jobs. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchJobs();
    return () => { cancelled = true; };
  }, [queryString]);

<<<<<<< HEAD
=======
  useEffect(() => {
    let cancelled = false;
    axios.get("/api/notifications/saved-jobs").then(
      ({ data }) => {
        if (!cancelled && Array.isArray(data)) {
          setSavedJobs(Object.fromEntries(data.map((job) => [job.id, Boolean(job.is_favorite)])));
        }
      },
      () => { /* Saved jobs are only available to signed-in job seekers. */ },
    );
    return () => { cancelled = true; };
  }, []);

  async function updateFavorite(id, isFavorite) {
    await axios.patch(`/api/notifications/saved-jobs/${id}/favorite`, { isFavorite });
    setSavedJobs((current) => ({ ...current, [id]: isFavorite }));
  }

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Only keep filters that have a value; a new search starts on page 1
<<<<<<< HEAD
    const params = {};
=======
    const params = sort === "newest" ? {} : { sort };
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
    for (const field of FILTER_FIELDS) {
      const value = formData[field].trim();
      if (value) params[field] = value;
    }
    setSearchParams(params);
  };

  const handleClear = () => {
    setFormData(readFilters(new URLSearchParams()));
    setSearchParams({});
  };

<<<<<<< HEAD
=======
  const changeSort = (event) => {
    const params = new URLSearchParams(searchParams);
    params.set("sort", event.target.value);
    params.delete("page");
    setSearchParams(params);
  };

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
  const goToPage = (page) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", page);
    setSearchParams(params);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  let jobsContent;
  if (loading) {
    jobsContent = (
      <div className="jobs-state">
        <div className="jobs-spinner" aria-hidden="true"></div>
        <p>Loading jobs...</p>
      </div>
    );
  } else if (errorMessage) {
    jobsContent = (
      <div className="jobs-state jobs-state-error" role="alert">
        <h2>Something went wrong</h2>
        <p>{errorMessage}</p>
      </div>
    );
  } else if (jobs.length === 0) {
    jobsContent = (
      <div className="jobs-state">
        <div className="jobs-state-icon">?</div>
        <h2>No jobs found</h2>
        <p>
          {hasFilters
            ? "Try different keywords or remove some filters."
            : "There are no open positions right now. Check back soon."}
        </p>
        {hasFilters && (
          <button type="button" className="jobs-button-secondary" onClick={handleClear}>
            Clear filters
          </button>
        )}
      </div>
    );
  } else {
    jobsContent = (
      <>
        <p className="jobs-count">
          {pagination.total} {pagination.total === 1 ? "job" : "jobs"} found
        </p>

        <div className="jobs-grid">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              searchQuery={queryString}
<<<<<<< HEAD
=======
              showFavorite={savedJobs !== null}
              saved={Object.hasOwn(savedJobs ?? {}, job.id)}
              favorite={Boolean(savedJobs?.[job.id])}
              onFavorite={updateFavorite}
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
              applicationStatus={applicationStatuses[job.id] || "Opened"}
            />
          ))}
        </div>

        {pagination.totalPages > 1 && (
          <nav className="jobs-pagination" aria-label="Pagination">
            <button
              type="button"
              className="jobs-button-secondary"
              onClick={() => goToPage(pagination.page - 1)}
              disabled={pagination.page <= 1}
            >
              Previous
            </button>

            <span>
              Page {pagination.page} of {pagination.totalPages}
            </span>

            <button
              type="button"
              className="jobs-button-secondary"
              onClick={() => goToPage(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages}
            >
              Next
            </button>
          </nav>
        )}
      </>
    );
  }

  return (
    <div className="jobs-page">

      <div className="jobs-header">
        <p className="page-label">Job opportunities</p>
        <h1>Find your next role</h1>
        <p>
          Search open positions by keyword, location, category,
<<<<<<< HEAD
          or employment type.
=======
          employment type, or minimum salary.
>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
        </p>
      </div>

      <form className="jobs-search-card" onSubmit={handleSubmit} role="search">
        <div className="jobs-search-row">
          <div className="jobs-field jobs-field-wide">
            <label htmlFor="search">Keywords</label>
            <input
              id="search"
              name="search"
              placeholder="Job title, company, or keyword"
              value={formData.search}
              onChange={handleChange}
              maxLength={100}
            />
          </div>

          <div className="jobs-field">
            <label htmlFor="location">Location</label>
            <input
              id="location"
              name="location"
              placeholder="e.g. Montreal"
              value={formData.location}
              onChange={handleChange}
              maxLength={100}
            />
          </div>
        </div>

        <div className="jobs-search-row">
          <div className="jobs-field">
            <label htmlFor="category">Category</label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
            >
              <option value="">All categories</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          <div className="jobs-field">
            <label htmlFor="employment_type">Employment type</label>
            <select
              id="employment_type"
              name="employment_type"
              value={formData.employment_type}
              onChange={handleChange}
            >
              <option value="">All types</option>
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

<<<<<<< HEAD
=======
          <div className="jobs-field">
            <label htmlFor="min_salary">Minimum salary</label>
            <select
              id="min_salary"
              name="min_salary"
              value={formData.min_salary}
              onChange={handleChange}
            >
              <option value="">Any salary</option>
              {SALARY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <div className="jobs-field">
            <label htmlFor="job-sort">Sort by</label>
            <select id="job-sort" value={sort} onChange={changeSort}>
              <option value="newest">Date posted: most recent first</option>
              <option value="oldest">Date posted: oldest first</option>
              <option value="salary_desc">Salary: high to low</option>
              <option value="salary_asc">Salary: low to high</option>
            </select>
          </div>

>>>>>>> 84a771d01b2fa083b60c610502f37bc0f43ee6d7
          <div className="jobs-actions">
            <button type="button" className="jobs-button-secondary" onClick={handleClear}>
              Clear
            </button>
            <button type="submit" className="jobs-button-primary">
              Search
            </button>
          </div>
        </div>
      </form>

      {jobsContent}

    </div>
  );
}

export default JobSearch;
