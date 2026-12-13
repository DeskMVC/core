import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.mjs",
  outputDir: "./test-results",
  snapshotPathTemplate: "./tests/snapshots/{testFileName}/{arg}{-platform}{ext}",
  use: {
    browserName: "chromium",
    headless: true,
    locale: "en-US",
    reducedMotion: "reduce",
    launchOptions: { args: ["--allow-file-access-from-files"] },
  },
});
