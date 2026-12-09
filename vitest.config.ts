import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/vision/**/*.ts"],
      exclude: ["src/vision/**/*.test.ts", "src/vision/**/*.d.ts", "src/vision/ui/**"],
      thresholds: {
        "src/vision/cv/**": { statements: 90, branches: 80, functions: 85, lines: 90 },
        "src/vision/solver/**": { statements: 85, branches: 70, functions: 75, lines: 85 },
      },
    },
    projects: [
      {
        test: {
          name: "board",
          include: ["src/board/**/*.test.ts"],
          environment: "jsdom",
        },
      },
      {
        test: {
          name: "node",
          include: ["src/{core,bench,adapters,vision}/**/*.test.ts"],
          environment: "node",
        },
      },
    ],
  },
});
