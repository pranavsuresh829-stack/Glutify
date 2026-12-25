require('./register-ts.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const { canonicalGtin, interpretUsdaSearch } = require('../src/lib/usda.ts');
const { parseRecallFeed, mergeRecalls } = require('../src/lib/recalls.ts');
const { lookupBarcode } = require('../src/lib/openFoodFacts.ts');
const { GET: usdaRoute } = require('../src/app/api/usda/route.ts');
const { GET: recallRoute } = require('../src/app/api/recalls/route.ts');

const code = '3017620422003';
const food = {
  gtinUpc: '03017620422003', fdcId: 999999, dataType: 'Branded',
  description: 'TEST FIXTURE, NOT A REAL PRODUCT', brandName: 'QA', ingredients: 'Wheat flour, salt, sugar',
  marketCountry: 'Canada', publishedDate: '2026-01-02'
};
const search = (...foods) => ({foods});
const rss = (items) => '<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>Health and safety recalls and alerts</title>'+items+'</channel></rss>';
const item = (title, url, date='2026-12-17T12:00:00') => '<item><title>'+title+'</title><link>'+url+'</link><pubDate>'+date+'</pubDate></item>';
const noticeUrl = 'https://recalls-rappels.canada.ca/en/alert-recall/qa-fixture';

test('GTIN padding preserves exact match and rejects invalid checksum', () => {
  assert.equal(canonicalGtin(code),canonicalGtin(food.gtinUpc));
  assert.equal(canonicalGtin('3017620422004'),null);
  assert.equal(canonicalGtin(3017620422003),null);
});
test('USDA fuzzy matches are rejected', () => {
  assert.equal(interpretUsdaSearch(search({...food,gtinUpc:'4006381333931'}),code),null);
  assert.equal(interpretUsdaSearch(search({...food,dataType:'Foundation'}),code),null);
});
test('USDA matching branded record retains attribution, market and flags', () => {
  const r = interpretUsdaSearch(search(food),code);
  assert.equal(r.verdict,'bad');
  assert.equal(r.source,'USDA FoodData Central');
  assert.equal(r.recordMarket,'Canada');
  assert.equal(r.sourceRecordId,999999);
  assert.equal(r.barcode,code);
  assert.ok(r.flags.some(f=>f.label==='wheat flour'));
});
test('USDA neutral or absent ingredients stay unknown even in Canada', () => {
  for (const ingredients of ['rice, salt, sugar','',undefined]) {
    assert.equal(interpretUsdaSearch(search({...food,ingredients}),code).verdict,'unknown');
  }
});
test('USDA precautionary warning is not a direct ingredient', () => {
  assert.equal(interpretUsdaSearch(search({...food,ingredients:'Rice, salt. May contain wheat.'}),code).verdict,'warn');
});
test('USDA prefers explicitly Canadian records and warns on foreign market', () => {
  const us = {...food,marketCountry:'United States',ingredients:'Rice, sugar, salt'};
  assert.equal(interpretUsdaSearch(search(us,food),code).verdict,'bad');
  const r=interpretUsdaSearch(search(us),code);
  assert.equal(r.verdict,'unknown');
  assert.match(r.sourceNote,/not confirmed as Canada/);
});
test('Conflicting exact database records are unknown, not cherry-picked', () => {
  const r = interpretUsdaSearch(search(food,{...food,ingredients:'Rice, sugar, salt'}),code);
  assert.equal(r.verdict,'unknown');
  assert.match(r.subtitle,/disagree/);
  assert.equal(r.rawText,undefined);
});
test('Invalid USDA API input never uses a key or calls upstream', async () => {
  const response=await usdaRoute(new Request('https://glutify.test/api/usda?barcode=invalid'));
  assert.equal(response.status,400);
});
test('USDA endpoint is disabled without a key', async () => {
  const old = process.env.USDA_FDC_API_KEY;
  delete process.env.USDA_FDC_API_KEY;
  try {
    const r=await usdaRoute(new Request('https://glutify.test/api/usda?barcode='+code));
    assert.equal(r.status,503);
    assert.equal((await r.json()).status,'unavailable');
  } finally { if(old!==undefined) process.env.USDA_FDC_API_KEY=old; }
});
test('USDA server uses secret upstream and returns only sanitized exact match', async () => {
  const original=global.fetch, old=process.env.USDA_FDC_API_KEY;
  process.env.USDA_FDC_API_KEY='FAKE_UNIT_TEST_KEY';
  try {
    global.fetch=async (url, options)=>{
      assert.equal(new URL(url).hostname,'api.nal.usda.gov');
      assert.equal(new URL(url).searchParams.get('api_key'),'FAKE_UNIT_TEST_KEY');
      assert.deepEqual(JSON.parse(options.body).dataType,['Branded']);
      return Response.json(search({...food, gtinUpc:'4006381333931'},food));
    };
    const r=await usdaRoute(new Request('https://glutify.test/api/usda?barcode='+code));
    const data=await r.json();
    assert.equal(r.status,200);
    assert.equal(data.result.verdict,'bad');
    assert.equal(data.result.barcode,code);
    assert.ok(!JSON.stringify(data).includes('FAKE_UNIT_TEST_KEY'));
  } finally {global.fetch=original; if(old===undefined)delete process.env.USDA_FDC_API_KEY; else process.env.USDA_FDC_API_KEY=old;}
});
test('No reassessment against USDA when OFF returns a direct warning', async () => {
  const original=global.fetch; let calls=0;
  try {
    global.fetch=async ()=>{calls++;return Response.json({status:1,code:'3017620422003',product:{ingredients_text_en:'Wheat flour, salt'}})};
    assert.equal((await lookupBarcode(code)).result.verdict,'bad');
    assert.equal(calls,1);
  } finally {global.fetch=original;}
});
test('Missing OFF triggers USDA fallback', async () => {
  const original=global.fetch; let calls=0;
  try {
    global.fetch=async url=>{calls++;return String(url).includes('openfoodfacts') ? new Response('',{status:404}) : Response.json({status:'found',result:interpretUsdaSearch(search(food),code)})};
    const r=await lookupBarcode(code);
    assert.equal(r.result.source,'USDA FoodData Central');
    assert.equal(r.result.verdict,'bad');
    assert.equal(calls,2);
  } finally {global.fetch=original;}
});
test('USDA failure retains unknown OFF result rather than declaring safe', async () => {
  const original=global.fetch;
  try {
    global.fetch=async url=>String(url).includes('openfoodfacts')?Response.json({status:1,code:'3017620422003',product:{product_name:'Example'}}):new Response('',{status:503});
    assert.equal((await lookupBarcode(code)).result.verdict,'unknown');
  } finally {global.fetch=original;}
});
test('Recall RSS safely parses dates and official URLs', ()=>{
  const a=parseRecallFeed(rss(item('Example &amp; Test recalled',noticeUrl)), 'gluten');
  assert.equal(a[0].title,'Example & Test recalled');
  assert.equal(a[0].date,'2026-12-17');
  assert.equal(a[0].url,noticeUrl);
  assert.deepEqual(a[0].topics,['gluten']);
});
test('Recall deduplication retains both topics and sorts newest first',()=>{
  const a=parseRecallFeed(rss(item('Older',noticeUrl,'2026-12-01')+item('Newer',noticeUrl+'-new','2026-12-17')), 'gluten');
  const b=parseRecallFeed(rss(item('Updated',noticeUrl,'2026-12-02')), 'wheat');
  const merged=mergeRecalls([...a,...b]);
  assert.equal(merged.length,2);
  assert.equal(merged[0].title,'Newer');
  assert.equal(merged[1].title,'Updated');
  assert.deepEqual(merged[1].topics,['gluten','wheat']);
});
test('Recall parser rejects malformed XML, external links and declared entities',()=>{
  assert.throws(()=>parseRecallFeed('<rss>', 'gluten'));
  assert.throws(()=>parseRecallFeed(rss(item('Fake','https://example.com/alert-recall/fake')),'gluten'));
  assert.throws(()=>parseRecallFeed('<!DOCTYPE rss [<!ENTITY x "test">]>'+rss(''),'wheat'));
  assert.deepEqual(parseRecallFeed(rss(''),'gluten'),[]);
});
test('Recall endpoint reports partial failure explicitly and suppresses cache',async()=>{
  const original=global.fetch;
  try{
    global.fetch=async url=>String(url).includes('gluten')?new Response(rss(item('Fixture',noticeUrl))):new Response('',{status:503});
    const response=await recallRoute();
    assert.equal(response.status,200);
    const data=await response.json();
    assert.equal(data.notices.length,1);
    assert.deepEqual(data.unavailable,['wheat']);
    assert.equal(response.headers.get('cache-control'),'no-store');
  }finally{global.fetch=original;}
});
test('Recall endpoint returns unavailable status when both feeds fail',async()=>{
  const original=global.fetch;
  try{
    global.fetch=async ()=>new Response('',{status:503});
    const response=await recallRoute();
    assert.equal(response.status,503);
    assert.deepEqual((await response.json()).unavailable,['gluten','wheat']);
  }finally{global.fetch=original;}
});
