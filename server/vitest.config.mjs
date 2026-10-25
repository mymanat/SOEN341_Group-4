import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.js"],
    env: {
      // Each test file gets its own fresh in-memory database
      DB_PATH: ":memory:",
    },
  },
});
