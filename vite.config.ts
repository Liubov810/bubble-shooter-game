/// <reference types="vitest/config" />
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  test: {
    // Only collect unit tests from src/; the Playwright e2e suites live in
    // tests/ and are run via `npm run test:e2e`, not Vitest.
    include: ["src/**/*.test.ts"],
  },
});