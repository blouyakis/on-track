// Mutation testing for the pure rules in src/lib/ (issue #47). Run it with
// `npm run test:mutation`; the write-up is in docs/mutation-testing.md.
/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  mutate: ["src/lib/**/*.ts", "!src/lib/__tests__/**"],
  testRunner: "vitest",
  // The same config as `npm test`: jsdom and the server-only alias. Stryker
  // runs without coverage, so the coverage thresholds there do not apply.
  vitest: { configFile: "vitest.config.mts" },
  // Run only the tests that cover each mutant.
  coverageAnalysis: "perTest",
  concurrency: 4,
  // Skip mutants in values computed once at load time, such as the logo SVG
  // string: every test would have to run for each of them. The report lists
  // them as ignored, and the score leaves them out.
  ignoreStatic: true,
  reporters: ["html", "clear-text", "progress", "json"],
  thresholds: { high: 80, low: 60, break: null },
};

export default config;
