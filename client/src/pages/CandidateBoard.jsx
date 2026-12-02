import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import "./JobSearch.css";
import "./CandidateBoard.css";

const fields = [
  ["search", "Keyword or name"], ["skill", "Skill"], ["qualification", "Qualification"],
  ["experience", "Experience"], ["location", "Location"],
];

function CandidateResults({ query, navigatePage, retry, clearFilters }) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let controller;
    function loadCandidates() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      axios.get("/api/recruiter/candidates", { params: new URLSearchParams(query), signal })
        .then(({ data }) => {
          if (signal.aborted) return;
          if (!Array.isArray(data?.candidates)) throw new Error("Invalid candidate list");
          setResult(data);
          setError("");
        }).catch((err) => {
          if (!signal.aborted) setError(err.response?.data?.message || "Unable to load candidates. Please try again.");
        });
    }
    function refreshIfVisible() {
      if (!document.hidden) loadCandidates();
    }
    loadCandidates();
    const timer = window.setInterval(refreshIfVisible, 15000);
    document.addEventListener("visibilitychange", refreshIfVisible);
    window.addEventListener("focus", refreshIfVisible);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshIfVisible);
      window.removeEventListener("focus", refreshIfVisible);
    };
  }, [query]);

  if (error) return (
    <section className="jobs-state jobs-state-error" role="alert">
      <h2>Couldn’t load candidates</h2>
      <p>{error}</p>
      <button className="jobs-button-secondary" onClick={retry}>Try again</button>
    </section>
  );
  if (!result) return <p className="jobs-state" role="status">Loading candidates…</p>;
  const params = new URLSearchParams(query);
  const page = Number(params.get("page") || 1);
  const hasFilters = fields.some(([name]) => params.has(name));
  return (
    <>
      {result.candidates.length === 0 && (
        <section className="jobs-state" role="status">
          <h2>{hasFilters ? "No candidates match your filters" : page > 1 ? "No more candidates" : "No candidates listed yet"}</h2>
          <p>{hasFilters || page > 1
            ? "View all listed candidates or try a different search."
            : "Job seekers appear here when they turn on candidate board visibility in their profile."}</p>
          {hasFilters || page > 1
            ? <button className="jobs-button-secondary" onClick={clearFilters}>Show all candidates</button>
            : <button className="jobs-button-secondary" onClick={retry}>Refresh candidates</button>}
        </section>
      )}
      <div className="jobs-grid">
        {result.candidates.map((person) => (
          <article className="candidate-card" key={person.username}>
            <h2>{[person.first_name, person.last_name].filter(Boolean).join(" ") || person.username}</h2>
            {person.location && <p>{person.location}</p>}
            <dl>
              <dt>Skills</dt><dd>{person.skills || "None listed"}</dd>
              <dt>Qualifications</dt><dd>{person.education || "None listed"}</dd>
              <dt>Experience</dt><dd>{person.experience || "None listed"}</dd>
            </dl>
            <details>
              <summary>View profile</summary>
              <p>@{person.username}</p>
              <p>{person.bio || "No bio provided."}</p>
            </details>
          </article>
        ))}
      </div>
      {(page > 1 || result.hasMore) && (
        <nav className="jobs-pagination" aria-label="Candidate results pages">
          <button className="jobs-button-secondary" disabled={page === 1} onClick={() => navigatePage(page - 1)}>Previous</button>
          <span>Page {page}</span>
          <button className="jobs-button-secondary" disabled={!result.hasMore} onClick={() => navigatePage(page + 1)}>Next</button>
        </nav>
      )}
    </>
  );
}

export default function CandidateBoard() {
  const [params, setParams] = useSearchParams();
  const query = params.toString();
  const [attempt, setAttempt] = useState(0);

  const refresh = () => setAttempt((n) => n + 1);
  function clearFilters() {
    setParams({});
    refresh();
  }

  function search(event) {
    event.preventDefault();
    const next = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (value.trim()) next.set(key, value.trim());
    }
    setParams(next);
    refresh();
  }

  function navigatePage(page) {
    const next = new URLSearchParams(params);
    next.set("page", String(page));
    setParams(next);
  }

  return (
    <section className="jobs-page">
      <header className="jobs-header"><h1>Candidate board</h1></header>
      <form className="jobs-search-card" key={query} onSubmit={search}>
        <div className="candidate-filters">
          {fields.map(([name, label]) => (
            <label key={name} className="jobs-field">
              {label}
              <input type="search" name={name} defaultValue={params.get(name) || ""} maxLength={200} />
            </label>
          ))}
        </div>
        <div className="jobs-actions">
          <button className="jobs-button-primary" type="submit">Search candidates</button>
          <button className="jobs-button-secondary" type="button" onClick={(event) => {
            event.currentTarget.form.reset();
            clearFilters();
          }}>Clear filters</button>
        </div>
      </form>
      <CandidateResults key={query + ":" + attempt} query={query} navigatePage={navigatePage} retry={refresh} clearFilters={clearFilters} />
    </section>
  );
}
