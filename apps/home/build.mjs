import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

const root = new URL("../../", import.meta.url);
const here = new URL(".", import.meta.url);
const out = new URL("dist/", here);

const repo = process.env.GITHUB_REPOSITORY ?? fromGit();
const { version } = JSON.parse(readFileSync(new URL("packages/core/package.json", root), "utf8"));
const html = readFileSync(new URL("index.html", here), "utf8")
  .replaceAll("%REPO%", repo)
  .replaceAll("%VERSION%", version);

mkdirSync(out, { recursive: true });
writeFileSync(new URL("index.html", out), html);
copyFileSync(new URL("favicon.svg", here), new URL("favicon.svg", out));
console.log(`built ${repo} v${version}`);

function fromGit() {
  const remote = execSync("git remote get-url origin", { encoding: "utf8" }).trim();
  return remote.replace(/^git@github\.com:/, "").replace(/^https:\/\/github\.com\//, "").replace(/\.git$/, "");
}
