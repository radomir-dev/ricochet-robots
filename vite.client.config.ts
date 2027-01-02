import basicSsl from "@vitejs/plugin-basic-ssl";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { defineValues, siteBase } from "./vite.shared.ts";

export default defineConfig(() => ({
  base: siteBase,
  define: defineValues(true),
  plugins: [
    ...(process.env.HTTPS ? [basicSsl()] : []),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Ricochet Robots Vision",
        short_name: "Ricochet CV",
        description: "Read a Ricochet Robots board from a photo and solve it, offline.",
        display: "standalone",
        start_url: "vision/",
        scope: siteBase,
        background_color: "#0b1017",
        theme_color: "#0b1017",
        icons: [
          { src: "vision/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "vision/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,jpg,jpeg,json,wasm,webmanifest}"],
        globIgnores: ["vision/samples/full/**"],
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: /\/samples\/full\//,
            handler: "CacheFirst",
            options: {
              cacheName: "sample-full",
              expiration: { maxEntries: 100 },
            },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5183,
    strictPort: true,
  },
  build: {
    target: "es2022",
    rollupOptions: {
      input: {
        home: "index.html",
        vision: "vision/index.html",
      },
    },
  },
}));
