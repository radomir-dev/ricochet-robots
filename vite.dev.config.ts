import basicSsl from "@vitejs/plugin-basic-ssl";
import { defineConfig, type Plugin } from "vite";
import { defineValues } from "./vite.shared.ts";

const ROUTES = new Set(["/review", "/centres", "/race", "/table"]);
const LEGACY = new Map([
  ["/review.html", "/review"],
  ["/centres.html", "/centres"],
  ["/race.html", "/race"],
  ["/table.html", "/table"],
]);

function devRoutes(): Plugin {
  return {
    name: "dev-routes",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? "/", "http://localhost");
        const redirect = LEGACY.get(url.pathname) ?? (url.pathname === "/" ? "/review" : null);
        if (redirect) {
          res.statusCode = 302;
          res.setHeader("Location", `${redirect}${url.search}`);
          res.end();
          return;
        }
        if (ROUTES.has(url.pathname)) req.url = `/dev.html${url.search}`;
        next();
      });
    },
  };
}

export default defineConfig(() => ({
  base: "/",
  define: defineValues(false),
  plugins: [...(process.env.HTTPS ? [basicSsl()] : []), devRoutes()],
  server: {
    port: 5183,
    strictPort: true,
    proxy: { "/api": process.env.API_TARGET ?? "http://localhost:5185" },
  },
  build: {
    target: "es2022",
    outDir: "dist-dev",
    rollupOptions: {
      input: {
        dev: "dev.html",
      },
    },
  },
}));
