import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import "./JobSearch.css";
import "./CandidateBoard.css";

const fields = [
  ["search", "Keyword or name"], ["skill", "Skill"], ["qualification", "Qualification"],
  ["experience", "Experience"], ["location", "Location"],
];

function CandidateResults({ query, navigatePage }) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    axios.get("/api/recruiter/candidates", {
      params: new URLSearchParams(query),
      signal: controller.signal,
    }).then(({ data }) => {
      if (!controller.signal.aborted) setResult(data);
    }).catch((err) => {
      if (!controller.signal.aborted) setError(err.response?.data?.message || "Unable to load candidates. Please try again.");
    });
    return () => controller.abort();
  }, [query]);

  if (error) return <p className="jobs-state" role="alert">{error}</p>;
  if (!result) return <p className="jobs-state" role="status">Loading candidates…</p>;
  const params = new URLSearchParams(query);
  const page = Number(params.get("page") || 1);
  const hasFilters = fields.some(([name]) => params.has(name));
  return (
    <>
      {result.candidates.length === 0 && (
        <p className="jobs-state" role="status">
          {hasFilters || page > 1 ? "No candidates found." : "No job seekers have listed their profiles yet."}
        </p>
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

  function search(event) {
    event.preventDefault();
    const next = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (value.trim()) next.set(key, value.trim());
    }
    setParams(next);
    setAttempt((n) => n + 1);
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
            setParams({});
            setAttempt((n) => n + 1);
          }}>Clear filters</button>
        </div>
      </form>
      <CandidateResults key={query + ":" + attempt} query={query} navigatePage={navigatePage} />
    </section>
  );
}
