import basicSsl from "@vitejs/plugin-basic-ssl";
import { execSync } from "node:child_process";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

function gitOutput(command: string, fallback: string): string {
  try {
    return execSync(command, { encoding: "utf8" }).trim();
  } catch {
    return fallback;
  }
}

const repo =
  process.env.GITHUB_REPOSITORY ??
  gitOutput("git remote get-url origin", "radomir-dev/ricochet-robots")
    .replace(/^git@github\.com:/, "")
    .replace(/^https:\/\/github\.com\//, "")
    .replace(/\.git$/, "");

const fromGit = gitOutput("git describe --tags --abbrev=0", "").replace(/^v/, "");
const version = process.env.VITE_VERSION ?? (fromGit || "0.0.0-dev");

export default defineConfig(({ command }) => {
  const staticSite = command === "build";
  return {
    base: process.env.SITE_BASE ?? "/",
    define: {
      __STATIC__: JSON.stringify(staticSite),
      __REPO__: JSON.stringify(repo),
      __VERSION__: JSON.stringify(version),
    },
    plugins: [
      ...(process.env.HTTPS ? [basicSsl()] : []),
      // The deployed page has never shipped the service worker; keep it that way.
      ...(staticSite
        ? []
        : [
            VitePWA({
              registerType: "autoUpdate",
              manifest: {
                name: "Ricochet Robots Vision",
                short_name: "Ricochet CV",
                description: "Read a Ricochet Robots board from a photo and solve it.",
                display: "standalone",
                start_url: "vision/",
                background_color: "#0b1017",
                theme_color: "#0b1017",
                icons: [
                  { src: "icon-192.png", sizes: "192x192", type: "image/png" },
                  { src: "icon-512.png", sizes: "512x512", type: "image/png" },
                ],
              },
            }),
          ]),
    ],
    server: {
      port: 5183,
      strictPort: true,
      proxy: { "/api": process.env.API_TARGET ?? "http://localhost:5185" },
    },
    build: {
      target: "es2022",
      rollupOptions: {
        input: {
          home: "index.html",
          vision: "vision/index.html",
          review: "review.html",
          centres: "centres.html",
          race: "race.html",
          table: "table.html",
        },
      },
    },
  };
});
