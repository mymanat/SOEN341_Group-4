import { describe, expect, it } from "vitest";
import {
  dashboardStatus,
  filterAndSortApplications,
  formatPeriod,
  summarizeStatusCounts,
} from "./dashboard";

describe("dashboardStatus", () => {
  it.each([
    ["Applied", "Pending"],
    ["Under Review", "Pending"],
    ["Interview", "Interview"],
    ["Offered", "Offered"],
    ["Rejected", "Rejected"],
    [undefined, "Pending"],
  ])("maps %s to %s", (status, expected) => {
    expect(dashboardStatus(status)).toBe(expected);
  });
});

describe("summarizeStatusCounts", () => {
  it("groups Applied and Under Review into Pending and keeps zeros", () => {
    expect(
      summarizeStatusCounts({
        Applied: 2,
        "Under Review": 1,
        Interview: 0,
        Offered: 0,
        Rejected: 4,
      }),
    ).toEqual([
      { label: "Pending", count: 3 },
      { label: "Interview", count: 0 },
      { label: "Offered", count: 0 },
      { label: "Rejected", count: 4 },
    ]);
  });

  it("returns zero for every label when there are no counts", () => {
    expect(summarizeStatusCounts()).toEqual([
      { label: "Pending", count: 0 },
      { label: "Interview", count: 0 },
      { label: "Offered", count: 0 },
      { label: "Rejected", count: 0 },
    ]);
  });
});

describe("formatPeriod", () => {
  it("labels weeks and months and tolerates bad input", () => {
    expect(formatPeriod("2026-10-05", "week")).toMatch(/^Week of /);
    expect(formatPeriod("2026-10", "month")).toMatch(/2026/);
    expect(formatPeriod("not-a-date", "week")).toBe("not-a-date");
    expect(formatPeriod(null, "week")).toBe("");
  });
});

describe("filterAndSortApplications", () => {
  const applications = [
    { id: 1, status: "Applied", applied_at: "2026-10-01 10:00:00" },
    { id: 2, status: "Interview", applied_at: "2026-10-03 10:00:00" },
    { id: 3, status: "Under Review", applied_at: "2026-10-02 10:00:00" },
  ];

  it("sorts newest first by default and oldest first on request", () => {
    expect(filterAndSortApplications(applications, "all", "newest").map((a) => a.id)).toEqual([2, 3, 1]);
    expect(filterAndSortApplications(applications, "all", "oldest").map((a) => a.id)).toEqual([1, 3, 2]);
  });

  it("filters by the dashboard label, so Pending includes Under Review", () => {
    expect(filterAndSortApplications(applications, "Pending", "newest").map((a) => a.id)).toEqual([3, 1]);
    expect(filterAndSortApplications(applications, "Rejected", "newest")).toEqual([]);
  });

  it("does not change the original list", () => {
    filterAndSortApplications(applications, "all", "newest");
    expect(applications.map((a) => a.id)).toEqual([1, 2, 3]);
  });
});
