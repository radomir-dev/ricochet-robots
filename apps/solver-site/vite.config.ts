import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { defineConfig } from "vite";

const solvers = new URL("../../packages/solver/src", import.meta.url).pathname;
const core = new URL("../../packages/core/src", import.meta.url).pathname;
const board = new URL("../../packages/board/src", import.meta.url).pathname;
const { version } = JSON.parse(readFileSync(new URL("../../packages/core/package.json", import.meta.url), "utf8"));

export default defineConfig({
  base: process.env.SITE_BASE ?? "/",
  define: {
    __REPO__: JSON.stringify(process.env.GITHUB_REPOSITORY ?? "radomir-dev/ricochet-robots"),
    __VERSION__: JSON.stringify(version),
  },
  resolve: {
    alias: [
      { find: /^ricochet-robots-solver\/worker$/, replacement: `${solvers}/worker.ts` },
      { find: /^ricochet-robots-solver\/protocol$/, replacement: `${solvers}/protocol.ts` },
      { find: /^ricochet-robots-solver$/, replacement: `${solvers}/index.ts` },
      { find: /^ricochet-robots-core$/, replacement: `${core}/index.ts` },
      { find: /^ricochet-robots-board\/board\.css$/, replacement: `${board}/board.css` },
      { find: /^ricochet-robots-board\/player\.css$/, replacement: `${board}/player.css` },
      { find: /^ricochet-robots-board$/, replacement: `${board}/index.ts` },
    ],
  },
  build: { target: "es2022" },
});
