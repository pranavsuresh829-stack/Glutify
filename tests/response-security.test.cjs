require("./register-ts.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const { boundedResponseText } = require("../src/lib/boundedResponse.ts");

test("bounded text handles multibyte data across chunks",async()=>{
  const bytes=new TextEncoder().encode("héllo");
  const stream=new ReadableStream({start(c){c.enqueue(bytes.slice(0,2));c.enqueue(bytes.slice(2));c.close()}});
  assert.equal(await boundedResponseText(new Response(stream),6),"héllo");
});
test("rejects both oversized declared and actual bodies",async()=>{
  await assert.rejects(boundedResponseText(new Response("a",{headers:{"content-length":"100"}}),10),/too large/);
  let cancelled=false;
  const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(11));},cancel(){cancelled=true}});
  await assert.rejects(boundedResponseText(new Response(stream),10),/too large/);
  assert.equal(cancelled,true);
  await assert.rejects(boundedResponseText(new Response(new Uint8Array([0xff])),10));
});
test("feedback refuses missing captcha in mandatory mode and refuses redirects",async()=>{
  const {feedbackPayload,submitFeedback}=require("../src/lib/feedback.ts");
  const draft={category:"idea",message:"test feedback",email:""};
  assert.equal(feedbackPayload(draft,true).ok,false);
  const result=feedbackPayload({...draft,captchaToken:"mock-verification-token"},true);
  assert.equal(result.ok,true);
  assert.equal(await submitFeedback(result.payload,async(_url,opts)=>{assert.equal(opts.redirect,"error");assert.equal(JSON.parse(opts.body)["h-captcha-response"],"mock-verification-token");return Response.json({success:true})}),true);
});
