import { defineConfig, devices } from "@playwright/test";

// E2E runs against a local dev server with AUTH_DEV_LOGIN=true and the
// fixture data from `npm run db:seed:e2e`. Tests share one database, so they
// run in order on one worker.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    channel: "chrome",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop-light", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1280, height: 800 }, colorScheme: "light" } },
    { name: "mobile-dark", use: { ...devices["Pixel 7"], channel: "chrome", viewport: { width: 375, height: 812 }, colorScheme: "dark" }, testMatch: /layout\.spec\.ts/ },
  ],
});
