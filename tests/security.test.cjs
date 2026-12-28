require("./register-ts.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const {documentCsp}=require("../src/lib/securityHeaders.ts");
const {trustedClientAddress,clientBucketKey,reserveSharedQuota,SHARED_HOURLY_LIMIT,CLIENT_MINUTE_LIMIT}=require("../src/lib/usdaQuota.ts");
const cfg={url:"https://qa-redis.upstash.io",token:"FAKE_TEST_TOKEN",production:true};
test("production CSP requires a nonce, disallows arbitrary script eval and limits frame/worker origins",()=>{
 const c=documentCsp("abc");
 assert.match(c,/script-src 'self' 'nonce-abc' 'wasm-unsafe-eval';/);
 assert.ok(!c.includes("'unsafe-eval'"));
 assert.match(c,/frame-ancestors 'none'/);
 assert.match(c,/frame-src 'none'/);
 assert.match(c,/object-src 'none'/);
 assert.match(c,/base-uri 'none'/);
 assert.match(c,/connect-src 'self' https:\/\/world.openfoodfacts.org https:\/\/api.web3forms.com;/);
 assert.ok(!c.includes("hcaptcha.com"));
 assert.match(documentCsp("abc",false,true),/frame-src https:\/\/hcaptcha.com https:\/\/\*\.hcaptcha.com/);
});
test("network identifier uses Vercel ingress only and rejects spoofable alternative headers",()=>{
 const headers = new Headers({"x-forwarded-for":"198.51.100.10","x-vercel-forwarded-for":"203.0.113.7"});
 assert.equal(trustedClientAddress(headers,false),undefined);
 assert.equal(trustedClientAddress(headers,true),"203.0.113.7");
 assert.equal(trustedClientAddress(new Headers({"x-forwarded-for":"198.51.100.10"}),true),"unknown");
 assert.equal(trustedClientAddress(new Headers({"x-vercel-forwarded-for":"203.0.113.7, 203.0.113.8"}),true),"unknown");
 assert.equal(trustedClientAddress(new Headers({"x-vercel-forwarded-for":"2001:0db8:0000:0000:0000:0000:0000:0001"}),true),"[2001:db8::1]");
});
test("keyed network buckets change each minute and never reveal raw IP",()=>{
 const ip="203.0.113.7";const key=clientBucketKey(ip,cfg.token,0);
 assert.ok(!key.includes(ip));assert.ok(!key.includes(cfg.token));
 assert.equal(key,clientBucketKey(ip,cfg.token,59999));
 assert.notEqual(key,clientBucketKey(ip,cfg.token,60000));
 assert.notEqual(key,clientBucketKey("203.0.113.8",cfg.token,0));
 assert.notEqual(key,clientBucketKey(ip,"another",0));
});
test("client and hourly limits share one atomic reservation and fail closed",async()=>{
 for(const outcome of [0,1]){
  const result=await reserveSharedQuota(cfg,1234,async(endpoint,options)=>{
   const command=JSON.parse(options.body);
   assert.equal(command[0],"EVAL");assert.equal(command[2],"2");
   assert.match(command[1],/redis.call\('EXPIRE', KEYS\[2\], 120\)/);
   assert.equal(command[3],"glutify:usda:quota:v1:0");
   assert.equal(command[4],clientBucketKey("203.0.113.7",cfg.token,1234));
   assert.equal(command[5],String(SHARED_HOURLY_LIMIT));assert.equal(command[6],String(CLIENT_MINUTE_LIMIT));
   assert.ok(!options.body.includes("203.0.113.7"));
   return Response.json({result:outcome});
  },"203.0.113.7");
  assert.equal(result,outcome?"allowed":"limited");
 }
 assert.equal(await reserveSharedQuota(cfg,0,async()=>{throw Error("offline")},"unknown"),"unavailable");
});
test("captcha-enabled feedback rejects missing or malformed tokens and includes only verified field",()=>{
 const {feedbackPayload}=require("../src/lib/feedback.ts");
 const draft={category:"idea",message:"Test feedback",email:""};
 for(const token of [undefined,"","bad token","a".repeat(8193)]) assert.equal(feedbackPayload({...draft,captchaToken:token},true).ok,false);
 const valid=feedbackPayload({...draft,captchaToken:"mock-token"},true);
 assert.equal(valid.ok,true);assert.equal(valid.payload["h-captcha-response"],"mock-token");
 assert.equal(feedbackPayload({...draft,captchaToken:"mock-token"}).payload["h-captcha-response"],undefined);
});
