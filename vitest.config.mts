import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    // "server-only" throws unless it is resolved as a React Server module,
    // which Next.js does in its server build. Tests run server code without
    // that condition, so they get the package's own empty module instead.
    alias: [
      {
        find: /^server-only$/,
        replacement: fileURLToPath(
          new URL("./node_modules/server-only/empty.js", import.meta.url),
        ),
      },
    ],
  },
  test: {
    environment: "jsdom",
    // Playwright owns e2e/. Its specs use their own runner and would fail
    // under Vitest. .stryker-tmp/ holds Stryker's copy of the project, whose
    // tests would otherwise run twice.
    exclude: [...configDefaults.exclude, "e2e/**", ".stryker-tmp/**"],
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
