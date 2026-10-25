import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { setupDatabase, createApp, jobFixtures } from "./helpers/testApp";

let app;

beforeAll(() => {
  setupDatabase();
  app = createApp();
});

// Task 4.8
describe("GET /api/jobs/:id - job details", () => {
  it("returns the full details of an open job", async () => {
    const res = await request(app).get("/api/jobs/1");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: 1,
      title: jobFixtures[0].title,
      company: jobFixtures[0].company,
      location: jobFixtures[0].location,
      employment_type: jobFixtures[0].employment_type,
      category: jobFixtures[0].category,
      description: jobFixtures[0].description,
      requirements: jobFixtures[0].requirements,
      salary: jobFixtures[0].salary,
      created_at: jobFixtures[0].created_at
    });
  });

  it("returns null for optional fields that are empty", async () => {
    // Job 5 (Product Designer) has no salary
    const res = await request(app).get("/api/jobs/5");

    expect(res.status).toBe(200);
    expect(res.body.title).toBe("Product Designer");
    expect(res.body.salary).toBeNull();
  });

  it("returns the same job that appears in the search results", async () => {
    const search = await request(app).get("/api/jobs").query({ search: "Data Analyst" });
    const listed = search.body.data[0];

    const res = await request(app).get(`/api/jobs/${listed.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject(listed);
  });

  it("returns 404 for a job that does not exist", async () => {
    const res = await request(app).get("/api/jobs/9999");

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Open job not found.");
  });

  it("returns 404 for a closed job", async () => {
    // Job 8 (Senior Blockchain Architect) is closed
    const res = await request(app).get("/api/jobs/8");

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Open job not found.");
  });

  it.each(["abc", "0", "-1", "1.5", "1abc", "99999999999999999999"])(
    "returns 400 for the invalid id %s",
    async (id) => {
      const res = await request(app).get(`/api/jobs/${id}`);

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Job ID must be a positive integer.");
    }
  );
});
