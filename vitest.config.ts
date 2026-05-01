import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx", "tests/**/*.test.ts"],
    globals: false,
    environmentMatchGlobs: [
      ["src/context/**/*.test.tsx", "happy-dom"],
      ["src/components/**/*.test.tsx", "happy-dom"],
    ],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
