require("./register-ts.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const { scrubAnalyticsEvent } = require("../src/lib/analytics.ts");

test("analytics strips query parameters, fragments and credentials", () => {
  const event = {type:"pageview",url:"https://x:y@glutify.vercel.app/?barcode=123#private",extra:"ingredient"};
  assert.deepEqual(scrubAnalyticsEvent(event),{type:"pageview",url:"https://glutify.vercel.app/"});
});

test("analytics accepts only public pages and discards custom events", () => {
  assert.deepEqual(scrubAnalyticsEvent({type:"pageview",url:"https://glutify.vercel.app/privacy"}),{type:"pageview",url:"https://glutify.vercel.app/privacy"});
  for(const event of [
    {type:"event",url:"https://glutify.vercel.app/"},
    {type:"pageview",url:"https://glutify.vercel.app/api/usda?barcode=123"},
    {type:"pageview",url:"https://glutify.vercel.app/scan/123"},
    {type:"pageview",url:"invalid"},
    {type:"pageview",url:"file:///"},
  ]) assert.equal(scrubAnalyticsEvent(event),null);
});
