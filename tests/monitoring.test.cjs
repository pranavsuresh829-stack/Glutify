require("./register-ts.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const { GET } = require("../src/app/api/health/route.ts");
const { reportOperationalEvent } = require("../src/lib/monitoring.ts");
test("liveness exposes minimal uncached response", async () => {
  const original = global.fetch;
  global.fetch = () => { throw Error("health must not access providers"); };
  try {
    const response = GET();
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), { status: "ok" });
  } finally { global.fetch = original; }
});
test("fixed sanitized event format, severity, and one log per minute per event", () => {
  const originalWarn = console.warn, originalError = console.error;
  const entries = [];
  console.warn = message => entries.push(["warn", JSON.parse(message)]);
  console.error = message => entries.push(["error", JSON.parse(message)]);
  try {
    reportOperationalEvent("usda_rate_limited", 0);
    reportOperationalEvent("usda_rate_limited", 59_999);
    reportOperationalEvent("usda_unavailable", 59_999);
    reportOperationalEvent("malicious input with private data", 60_000);
    reportOperationalEvent("usda_rate_limited", 60_000);
    assert.deepEqual(entries, [
      ["warn", {service:"glutify", event:"usda_rate_limited"}],
      ["error", {service:"glutify", event:"usda_unavailable"}],
      ["warn", {service:"glutify", event:"usda_rate_limited"}],
    ]);
  } finally { console.warn = originalWarn; console.error = originalError; }
});
