require("./register-ts.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const { PUBLIC_URL, PUBLIC_PAGES, publicPage, deploymentMetadata } = require("../src/lib/site.ts");
const { feedbackPayload, submitFeedback, FEEDBACK_ENDPOINT, FEEDBACK_LIMIT, feedbackUiEnabled } = require("../src/lib/feedback.ts");
const { scrubAnalyticsEvent } = require("../src/lib/analytics.ts");
const draft = {category:"idea", message:"Improve the app", email:"",captchaToken:"mock-token"};

test("production alone indexes; preview images use only valid Vercel hosts", () => {
  assert.equal(deploymentMetadata("production","other.vercel.app").indexable,true);
  assert.equal(deploymentMetadata("production","other.vercel.app").base.href,PUBLIC_URL);
  assert.equal(deploymentMetadata("preview","branch.vercel.app").base.href,"https://branch.vercel.app/");
  assert.equal(deploymentMetadata("preview","branch.vercel.app").indexable,false);
  assert.equal(deploymentMetadata(undefined).indexable,false);
  for (const host of ["evil.test","evil.vercel.app.evil.test","user@evil.vercel.app","evil.vercel.app/path"]) {
    assert.equal(deploymentMetadata("preview",host).base.href,PUBLIC_URL);
  }
});
test("canonical paths are public and no private routes are indexed", () => {
  assert.deepEqual(PUBLIC_PAGES.map(publicPage),[PUBLIC_URL,PUBLIC_URL+"about"]);
  assert.equal(publicPage("/privacy"),PUBLIC_URL+"privacy");
});
test("about analytics remain scrubbed", () => {
  assert.deepEqual(scrubAnalyticsEvent({type:"pageview",url:PUBLIC_URL+"about?secret=private#x"}),{type:"pageview",url:PUBLIC_URL+"about"});
});
test("feedback allows anonymous submissions and never auto-attaches scan data", () => {
  const res=feedbackPayload({...draft, message:"  Improve the app   ", barcode:"secret", result:"secret", name:"secret"});
  assert.equal(res.ok,true);
  assert.equal(res.payload.message,"Improve the app");
  assert.equal(res.payload.category,"Feature suggestion");
  assert.equal(res.payload.subject,"Glutify feedback — Feature suggestion");
  assert.equal(res.payload.email,undefined);
  assert.equal(res.payload.replyto,undefined);
  assert.equal(res.payload.name,undefined);
  assert.equal(res.payload.barcode,undefined);
  assert.equal(res.payload.result,undefined);
});
test("feedback validates categories, length and optional email", () => {
  for (const patch of [{category:"__proto__"},{message:"    "},{message:"abc"},{message:"a".repeat(FEEDBACK_LIMIT+1)},{email:"a@b"},{email:"a\r\nb@example.com"}]) assert.equal(feedbackPayload({...draft,...patch}).ok,false);
  const res=feedbackPayload({...draft,email:" user@example.com "});
  assert.equal(res.payload.email,"user@example.com");
  assert.equal(res.payload.replyto,"user@example.com");
});
test("feedback confirms success only when provider returns 2xx and boolean true", async () => {
  const payload=feedbackPayload(draft).payload;
  let count=0;
  const request=async (url,options) => {
    count++;
    assert.equal(url,FEEDBACK_ENDPOINT);
    assert.equal(options.method,"POST");
    assert.ok(options.signal instanceof AbortSignal);
    assert.deepEqual(JSON.parse(options.body),payload);
    return new Response(JSON.stringify({success:true}),{status:200});
  };
  assert.equal(await submitFeedback(payload,request),true);
  assert.equal(count,1);
  for (const response of [
    new Response(JSON.stringify({success:true}),{status:429}),
    new Response(JSON.stringify({success:false}),{status:200}),
    new Response(JSON.stringify({success:"true"}),{status:200}),
    new Response("error",{status:200}),
  ]) assert.equal(await submitFeedback(payload,async()=>response),false);
  assert.equal(await submitFeedback(payload,async()=>{throw new Error("offline")}),false);
});


test("feedback UI stays disabled until an explicit environment opt-in", () => {
  const fixture = "00000000-0000-4000-8000-000000000000";
  for (const invalid of [undefined, "", "false", "TRUE"]) assert.equal(feedbackUiEnabled(fixture,invalid),false);
  assert.equal(feedbackUiEnabled("invalid","true"),false);
  assert.equal(feedbackUiEnabled(fixture,"true"),true);
});
test("beta share and title describe informational screening", () => {
  const {SITE_TITLE, SITE_DESCRIPTION, SHARE_TEXT} = require("../src/lib/site.ts");
  assert.match(SITE_TITLE,/Beta/);
  assert.match(SITE_DESCRIPTION,/informational beta/);
  assert.match(SHARE_TEXT,/Always verify the physical label/);
});
