import { defineConfig } from "@playwright/test";
import { resolve } from "node:path";
const baseURL = "http://localhost:3218";
process.env.DATABASE_URL = "file:" + resolve("prisma/e2e.db");
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 60000,
  use: { baseURL, viewport: { width: 360, height: 800 } },
  webServer: {
    command:
      "npx prisma migrate deploy && npm run db:seed && npm run start -- -p 3218",
    url: baseURL + "/login",
    reuseExistingServer: false,
    timeout: 90000,
  },
});
