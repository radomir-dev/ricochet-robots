import basicSsl from "@vitejs/plugin-basic-ssl";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const staticSite = process.env.VISION_STATIC === "1";
const board = new URL("../../packages/board/src", import.meta.url).pathname;
const core = new URL("../../packages/core/src", import.meta.url).pathname;

export default defineConfig({
  base: "./",
  define: { __STATIC__: JSON.stringify(staticSite) },
  // The packages are read from source here, so editing one hot-reloads instead of needing a build.
  resolve: {
    alias: [
      { find: /^ricochet-robots-board\/board\.css$/, replacement: `${board}/board.css` },
      { find: /^ricochet-robots-board\/player\.css$/, replacement: `${board}/player.css` },
      { find: /^ricochet-robots-board$/, replacement: `${board}/index.ts` },
      { find: /^ricochet-robots-core$/, replacement: `${core}/index.ts` },
    ],
  },
  plugins: [
    ...(process.env.HTTPS ? [basicSsl()] : []),
    ...(staticSite ? [] : [VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Ricochet Robots Vision",
        short_name: "Ricochet CV",
        description: "Read a Ricochet Robots board from a photo and solve it.",
        display: "standalone",
        start_url: ".",
        background_color: "#0b1017",
        theme_color: "#0b1017",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
    })]),
  ],
  server: {
    proxy: { "/api": process.env.API_TARGET ?? "http://localhost:5175" },
  },
  build: {
    rollupOptions: {
      input: {
        main: "index.html",
        review: "review.html",
        scan: "scan.html",
      },
    },
  },
});
