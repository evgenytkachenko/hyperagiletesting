// Authored teaching fixtures in the formats accepted by Release Confidence Brief.
// No Playwright tests, load generation, or production measurements were run.
export const evidenceContext = "Authored training fixture: checkout-v27, synthetic staging, Web plus Android";

const cases = [
  ["R-01A: Retry after an order is recorded returns the original order", "expected", "passed"],
  ["R-01B: Two concurrent submits with one checkout key produce one order and one capture", "expected", "passed"],
  ["R-01C: An independent checkout can still place its own order", "expected", "passed"],
  ["R-01D: Android resumes from background after losing the first response", "skipped", "skipped"],
];

export const playwrightFixture = {
  config: { version: "authored-training-fixture", projects: [{ name: "checkout-demo", retries: 0 }] },
  suites: [{
    title: "Checkout retry requirements",
    file: "demo/checkout-retry.spec.ts",
    specs: cases.map(([title, status, expectedStatus], index) => ({
      id: `checkout-training-${index + 1}`,
      title,
      file: "demo/checkout-retry.spec.ts",
      tests: [{
        projectId: "checkout-demo",
        projectName: "checkout-demo",
        expectedStatus,
        status,
        results: status === "skipped" ? [] : [{ status: "passed", retry: 0, duration: 250 }],
      }],
    })),
  }],
  stats: { expected: 3, unexpected: 0, flaky: 0, skipped: 1 },
  errors: [],
};

export const k6Fixture = {
  metrics: {
    http_reqs: { count: 1800, rate: 30 },
    http_req_duration: {
      "p(95)": 206,
      "p(99)": 365,
      thresholds: { "p(95)<250": false, "p(99)<500": false },
    },
    http_req_failed: { value: 0.003, thresholds: { "rate<0.01": false } },
  },
};
