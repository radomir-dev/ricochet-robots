/**
 * Copies a built site into the `gh-pages` branch, keeping whatever else is already there, so the
 * release publishes the root while a pull request publishes `preview/pr-<n>/` beside it.
 *
 * Usage: node src/site/publish.mjs <dist> [destination] [message]
 *        node src/site/publish.mjs - [destination] [message]   (removes the destination)
 */
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [dist, into = ".", message = "publish"] = process.argv.slice(2);
if (!dist) throw new Error("usage: publish.mjs <dist> [destination] [message]");

const root = git(["rev-parse", "--show-toplevel"]).trim();
const work = join(root, ".gh-pages");
const branch = "gh-pages";
const remote =
  process.env.GITHUB_TOKEN && process.env.GITHUB_REPOSITORY
    ? `https://x-access-token:${process.env.GITHUB_TOKEN}@github.com/${process.env.GITHUB_REPOSITORY}.git`
    : git(["remote", "get-url", "origin"]).trim();

rmSync(work, { recursive: true, force: true });
const published = git(["ls-remote", "--heads", remote, branch]).trim();
if (published) {
  git(["clone", "--depth", "1", "--branch", branch, "--single-branch", remote, work]);
} else {
  mkdirSync(work, { recursive: true });
  git(["init", "--initial-branch", branch], { cwd: work });
  git(["remote", "add", "origin", remote], { cwd: work });
}
git(["config", "user.name", "github-actions[bot]"], { cwd: work });
git(["config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"], { cwd: work });

// The root is the clone itself: deleting "." would take the clone's .git with it.
const target = into === "." ? work : join(work, into);
if (target !== work) rmSync(target, { recursive: true, force: true });
if (dist === "-") {
  if (target === work) throw new Error("the root cannot be removed");
} else {
  mkdirSync(target, { recursive: true });
  cpSync(dist, target, { recursive: true });
  for (const stale of ["review.html", "centres.html", "race.html", "table.html", "dev.html"]) {
    rmSync(join(target, stale), { force: true });
  }
}
writeFileSync(join(work, ".nojekyll"), "");
git(["add", "--all"], { cwd: work });

if (git(["status", "--porcelain"], { cwd: work }).trim()) {
  git(["commit", "--message", message], { cwd: work });
  push();
  console.log(`published ${into} to ${branch}`);
} else {
  console.log("nothing changed");
}

rmSync(work, { recursive: true, force: true });

function push(attempt = 1) {
  try {
    git(["push", "origin", `HEAD:${branch}`], { cwd: work });
  } catch (error) {
    if (attempt >= 3) throw error;
    // Another run published in between: replay this one on top of it.
    const known = git(["fetch", "--depth", "1", "origin", branch], { cwd: work, allowFailure: true });
    if (!known) throw error;
    git(["rebase", `origin/${branch}`], { cwd: work });
    push(attempt + 1);
  }
}

function git(args, options = {}) {
  try {
    return execFileSync("git", args, {
      cwd: options.cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (options.allowFailure) return "";
    throw error;
  }
}
