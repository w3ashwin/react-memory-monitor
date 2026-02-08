import { defineConfig } from "vitest/config";
import { resolve } from "path";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "lcov"],
      include: ["src/**/*.ts", "src/**/*.tsx"],
      exclude: ["**/*.test.ts", "**/*.test.tsx", "**/index.ts", "**/index.tsx", "**/global.d.ts"],
      thresholds: {
        statements: 73,
        branches: 73,
        functions: 58,
        lines: 73,
      },
    },
  },
  resolve: { alias: { "@": resolve(__dirname, "./src") } },
});
