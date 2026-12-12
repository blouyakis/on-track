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
  // Test static mutants too, against every test. With true, Stryker skips
  // them, and runs a mutant that also runs inside a test only against the
  // tests it saw run it: tests that build their data at describe level are
  // left out, so mutants they kill are reported as survived. The cost is
  // about a minute more per full run (4m45s instead of 3m25s on the first
  // run); with the current tests a full run takes about 4 minutes.
  ignoreStatic: false,
  reporters: ["html", "clear-text", "progress", "json"],
  thresholds: { high: 80, low: 60, break: null },
};

export default config;
