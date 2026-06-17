import { defineConfig } from "@trigger.dev/sdk/v3";

export default defineConfig({
  project: "proj_bxpwrbpkaipijlrydfqd",
  runtime: "node",
  logLevel: "log",
  // Directory where Trigger.dev background tasks reside
  dirs: ["src/trigger"],
  maxDuration: 300, // Duration in seconds
});
