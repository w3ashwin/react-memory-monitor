import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["**/*.test.ts", "**/index.ts"],
      thresholds: { statements: 85, branches: 80, functions: 85, lines: 85 },
    },
  },
});
