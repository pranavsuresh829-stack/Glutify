require('./register-ts.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const { LocalUsdaBudget, quotaAvailable, reserveSharedQuota, SHARED_HOURLY_LIMIT } = require('../src/lib/usdaQuota.ts');
const { GET } = require('../src/app/api/usda/route.ts');
const { lookupBarcode } = require('../src/lib/openFoodFacts.ts');
const config = { url:'https://qa-redis.upstash.io',token:'FAKE_TEST_TOKEN',production:true };
const code='0024000258292';
const url='https://glutify.test/api/usda?barcode=';
const food = { gtinUpc:code,fdcId:42,dataType:'Branded',description:'Test product',ingredients:'Rice, salt',marketCountry:'Canada' };
const HOUR = 3600000;

test('preview-only local budget has burst and hourly ceilings',()=>{
  const budget = new LocalUsdaBudget();
  for(let minute=0;minute<6;minute++) {
    for(let i=0;i<20;i++) assert.ok(budget.reserve(minute*60000,false));
    assert.equal(budget.reserve(minute*60000,false),false);
  }
  assert.equal(budget.reserve(360000,false),false);
  assert.ok(budget.reserve(HOUR,true));
});
test('local quota pause lasts a full hour',()=>{
  const budget = new LocalUsdaBudget();
  budget.pause(100);
  assert.equal(budget.reserve(HOUR,false),false);
  assert.equal(budget.reserve(HOUR+100,false),true);
});
test('production requires a valid HTTPS Upstash endpoint and token',()=>{
  assert.equal(quotaAvailable({production:true}),false);
  assert.equal(quotaAvailable({production:false}),true);
  assert.equal(quotaAvailable({...config,token:undefined}),false);
  assert.equal(quotaAvailable({...config,url:'https://qa.upstash.io.evil.test'}),false);
  assert.equal(quotaAvailable({...config,url:'http://qa.upstash.io'}),false);
  assert.ok(quotaAvailable(config));
});
test('shared budget atomically reserves aggregate hourly counter, without barcode or IP',async()=>{
  const outcome=await reserveSharedQuota(config, 2*HOUR+6, async (endpoint, options)=>{
    assert.equal(endpoint,config.url);
    assert.equal(options.headers.Authorization,'Bearer FAKE_TEST_TOKEN');
    assert.equal(options.redirect,'error');
    const args=JSON.parse(options.body);
    assert.equal(args[0],'EVAL');
    assert.match(args[1],/redis.call\('INCR'/);
    assert.equal(args[3],'glutify:usda:quota:v1:2');
    assert.equal(args[4],String(SHARED_HOURLY_LIMIT));
    assert.ok(!options.body.includes(code));
    return Response.json({result:1});
  });
  assert.equal(outcome,'allowed');
});
test('shared cap and service failures fail closed',async()=>{
  assert.equal(await reserveSharedQuota(config,0,async()=>Response.json({result:0})),'limited');
  assert.equal(await reserveSharedQuota(config,0,async()=>Response.json({error:'bad'})),'unavailable');
  assert.equal(await reserveSharedQuota(config,0,async()=>{throw Error('offline')}),'unavailable');
  assert.equal(await reserveSharedQuota({production:true},0,async()=>assert.fail('network called')),'unavailable');
});
test('production without shared quota never contacts USDA',async()=>{
  const original=global.fetch;
  const env={...process.env};
  try{
    process.env.VERCEL_ENV='production';process.env.USDA_FDC_API_KEY='FAKE';
    delete process.env.UPSTASH_REDIS_REST_URL;delete process.env.UPSTASH_REDIS_REST_TOKEN;
    global.fetch=async()=>assert.fail('unexpected upstream call');
    const r=await GET(new Request(url+code));
    assert.equal(r.status,503);
    assert.equal(r.headers.get('cache-control'),'no-store');
  }finally{global.fetch=original; process.env=env;}
});
test('preview same-barcode simultaneous and repeated requests use one upstream call',async()=>{
  const original=global.fetch;const env={...process.env};let calls=0;
  try{
    process.env.VERCEL_ENV='preview';process.env.USDA_FDC_API_KEY='FAKE';
    delete process.env.UPSTASH_REDIS_REST_URL;delete process.env.UPSTASH_REDIS_REST_TOKEN;
    global.fetch=async()=>{calls++;return Response.json({foods:[food]})};
    const [a,b]=await Promise.all([GET(new Request(url+code)),GET(new Request(url+code))]);
    const c=await GET(new Request(url+code));
    for(const r of [a,b,c]){assert.equal(r.status,200);assert.equal((await r.json()).status,'found');}
    assert.equal(calls,1);
  }finally{global.fetch=original;process.env=env;}
});
test('production denied shared quota does not call USDA',async()=>{
  const original=global.fetch;const env={...process.env};let calls=0;
  try{
    Object.assign(process.env,{VERCEL_ENV:'production',USDA_FDC_API_KEY:'FAKE',UPSTASH_REDIS_REST_URL:config.url,UPSTASH_REDIS_REST_TOKEN:config.token});
    global.fetch=async endpoint=>{calls++;assert.equal(endpoint,config.url);return Response.json({result:0})};
    const r=await GET(new Request(url+'0099447210127'));
    assert.equal(r.status,429);
    assert.equal(calls,1);
  }finally{global.fetch=original;process.env=env;}
});
test('client reports rate limit without pretending there was no product',async()=>{
  const original=global.fetch;
  try{
    global.fetch=async endpoint=>String(endpoint).includes('openfoodfacts')?new Response('',{status:404}):Response.json({status:'busy'},{status:429});
    const r=await lookupBarcode(code);assert.equal(r.result,null);assert.match(r.statusMessage,/busy/);
  }finally{global.fetch=original;}
});
