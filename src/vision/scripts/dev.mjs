import { spawn } from "node:child_process";

const args = process.argv.slice(2);
const open = args[0]?.startsWith("/") ? args.shift() : null;
const port = process.env.VITE_PORT ?? "5183";
const apiPort = process.env.PORT ?? "5185";
const viteArgs = [
  "vite",
  "--config",
  "vite.dev.config.ts",
  "--host",
  "--port",
  port,
  "--strictPort",
  ...(open ? ["--open", open] : []),
];
const viteEnv = { ...process.env, API_TARGET: process.env.API_TARGET ?? `http://localhost:${apiPort}` };

const api = spawn("npx", ["tsx", "src/vision/server/main.ts"], {
  stdio: "inherit",
  env: { ...process.env, PORT: apiPort },
});
const vite = spawn("npx", viteArgs, { stdio: "inherit", env: viteEnv });

api.on("exit", (code) => {
  if (code && code !== 0) {
    console.error(
      `\nThe API could not start — port ${apiPort} is taken. Stop the other dev server, or run with PORT=… to pick another.`,
    );
    vite.kill("SIGTERM");
    process.exit(code);
  }
});

const stop = () => {
  api.kill("SIGTERM");
  vite.kill("SIGTERM");
  process.exit(0);
};

process.on("SIGINT", stop);
process.on("SIGTERM", stop);
