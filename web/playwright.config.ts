import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:5175",
    // Google Chrome, not the bundled Chromium: Chromium ships without the H.264/AAC decoders the HLS streams use.
    channel: "chrome",
    headless: true,
    locale: "mn-MN",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: { command: "npm run dev -- --host 127.0.0.1", url: "http://127.0.0.1:5175", reuseExistingServer: true, timeout: 60_000 },
});
