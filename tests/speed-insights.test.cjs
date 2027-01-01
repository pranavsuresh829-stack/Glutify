require("./register-ts.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const { performanceAllowed, performanceRoute, scrubPerformanceEvent, SPEED_SAMPLE_RATE } = require("../src/lib/speedInsights.ts");
const origin = "https://glutify.vercel.app";

test("performance events preserve vitals but strip user-controlled query, fragment and credentials", () => {
  const event = {type:"vital",url:"https://u:p@glutify.vercel.app/about/?barcode=123#private",route:"/about",value:123};
  assert.deepEqual(scrubPerformanceEvent(event,origin),{...event,url:origin+"/about"});
  assert.equal(SPEED_SAMPLE_RATE,0.25);
});
test("performance metrics limited to known same-origin routes; unknown route labels rejected", () => {
  assert.equal(performanceRoute("/"),"/");
  assert.equal(performanceRoute("/about/"),"/about");
  for(const url of [origin+"/privacy",origin+"/api/health",origin+"/scan/123","https://other.example/","invalid","file:///"]) {
    assert.equal(scrubPerformanceEvent({type:"vital",url},origin),null);
  }
  assert.equal(scrubPerformanceEvent({type:"vital",url:origin+"/about",route:"/[private-query]"},origin),null);
  assert.equal(scrubPerformanceEvent({type:"event",url:origin+"/"},origin),null);
});
test("performance collection respects DNT and GPC", () => {
  for(const signal of [{doNotTrack:"1"},{doNotTrack:"yes"},{globalPrivacyControl:true}]) assert.equal(performanceAllowed(signal),false);
  assert.equal(performanceAllowed({doNotTrack:"0",globalPrivacyControl:false}),true);
});
