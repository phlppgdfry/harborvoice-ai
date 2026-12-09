import { execFileSync } from "node:child_process";

// The commit a report or build was made from. Vercel CLI deploys upload files
// without .git and pass the commit in VERCEL_GIT_COMMIT_SHA; GitHub Actions
// sets GITHUB_SHA. Local runs fall back to git.
export function sourceCommit(): string {
  return (
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim()
  );
}
