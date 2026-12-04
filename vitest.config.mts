import { configDefaults, defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "jsdom",
    // Playwright owns e2e/. Its specs use their own runner and would fail
    // under Vitest.
    exclude: [...configDefaults.exclude, "e2e/**"],
    coverage: {
      provider: "v8",
      // Count every source file, not only the ones a test imports, so
      // untested files show up as 0% instead of being left out.
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/__tests__/**"],
      reporter: ["text", "html", "lcov"],
      // Write the report even when a test fails, so CI can upload it.
      reportOnFailure: true,
      // `npm run test:coverage`, which CI runs, fails when coverage drops
      // below these. Overall it must stay at 70% or more; the pure rules in
      // src/lib/ are written test-first, so they are held close to 100%.
      thresholds: {
        lines: 70,
        statements: 70,
        branches: 70,
        functions: 70,
        "src/lib/**": {
          lines: 95,
          statements: 95,
          branches: 95,
          functions: 95,
        },
      },
    },
  },
});
