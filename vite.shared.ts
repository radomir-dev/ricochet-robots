import { execSync } from "node:child_process";

function gitOutput(command: string, fallback: string): string {
  try {
    return execSync(command, { encoding: "utf8" }).trim();
  } catch {
    return fallback;
  }
}

export const siteBase = process.env.SITE_BASE ?? "/";

export const repoName =
  process.env.GITHUB_REPOSITORY ??
  gitOutput("git remote get-url origin", "radomir-dev/ricochet-robots")
    .replace(/^git@github\.com:/, "")
    .replace(/^https:\/\/github\.com\//, "")
    .replace(/\.git$/, "");

const fromGit = gitOutput("git describe --tags --abbrev=0", "").replace(/^v/, "");
export const siteVersion = process.env.VITE_VERSION ?? (fromGit || "0.0.0-dev");

export function defineValues(staticSite: boolean): Record<string, string> {
  return {
    __STATIC__: JSON.stringify(staticSite),
    __REPO__: JSON.stringify(repoName),
    __VERSION__: JSON.stringify(siteVersion),
  };
}
