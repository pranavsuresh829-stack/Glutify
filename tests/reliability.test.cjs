require("./register-ts.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const {checkIngredientsText, analyzeIngredients, MAX_INGREDIENT_CHARS}=require("../src/lib/glutenCheck.ts");
const {interpretProduct, lookupBarcode, matchesOffBarcode}=require("../src/lib/openFoodFacts.ts");
const {imageInputError,MAX_IMAGE_BYTES}=require("../src/lib/imageInput.ts");
const {HISTORY_LIMIT,loadHistory,saveScan,setHistorySaved,clearHistory}=require("../src/lib/storage.ts");
const code="3017620422003";
const makeRecord=(product)=>({status:1,code,product});
const originalResult=checkIngredientsText("rice flour, salt");
const fixtures=[
 ["Ingredients: rice, salt. May contain milk Contains wheat","bad"],
 ["Ingrédients: riz, sel. Peut contenir du lait Contient blé","bad"],
 ["Rice flour, sugar. Manufactured in a facility that contains wheat.","warn"],
 ["Ingredients: N/A, unknown","unknown"],
 ["Ingredients: not available, not provided","unknown"],
 ["Gluten-free, vegan, organic","unknown"],
 ["May contain milk, peanuts","unknown"],
 ["Contains milk, eggs","unknown"],
 ["Nutrition Facts: sugars, sodium","unknown"],
 ["Ingredients: rice flour, salt. May contain barley","warn"],
 ["Ingrédients: sucre, sel, farine de blé","bad"],
 ["Ingredients: wheat flour, rice. Gluten-free","bad"],
 ["Ingredients: buckwheat, sugar, salt","clear"],
 ["Ingredients: rice flour, sugar, salt","clear"],
];
for(const [label,expected] of fixtures)test("reliability fixture: "+label,()=>assert.equal(checkIngredientsText(label).verdict,expected));
test("oversized label returns unknown instead of partial reassuring result",()=>{
 const text="rice, salt ".repeat(MAX_INGREDIENT_CHARS)+"wheat";
 const r=checkIngredientsText(text);assert.equal(r.verdict,"unknown");assert.equal(r.rawText,undefined);
});
test("repeat regex matches remain stable",()=>{
 const sample="Ingredients: rice, salt. May contain barley. Contains: wheat";
 const expected=analyzeIngredients(sample);
 for(let i=0;i<20;i++)assert.deepEqual(analyzeIngredients(sample),expected);
});
test("OFF barcode matches normalized zero padding only",()=>{
 assert.ok(matchesOffBarcode(makeRecord({code:"03017620422003"}),code));
 assert.ok(matchesOffBarcode({product:{code}},code));
 for(const row of [{product:{}},makeRecord({code:"4006381333931"}),{code:"4006381333931",product:{code}},makeRecord([]),makeRecord({code:3017620422003})]) assert.equal(matchesOffBarcode(row,code),false);
});
test("malformed OFF metadata is sanitized and malformed ingredient fields cannot yield a no-match verdict",()=>{
 const r=interpretProduct({product_name:{malformed:true},brands:[],last_modified_t:Infinity,ingredients_text_en:"rice, salt",ingredients_text_fr:{bad:1},allergens_tags:"bad"},code);
 assert.equal(r.verdict,"unknown");assert.equal(r.productName,code);assert.equal(r.brand,"");assert.equal(r.recordUpdatedAt,undefined);
});
test("oversized OFF data is explicitly incomplete but positive findings are retained",()=>{
 const text="rice, salt ".repeat(MAX_INGREDIENT_CHARS);
 assert.equal(interpretProduct({ingredients_text_en:text},code).verdict,"unknown");
 assert.equal(interpretProduct({ingredients_text_en:"wheat, "+text},code).verdict,"bad");
});
test("invalid or mismatched provider results never get rendered as verified product records",async()=>{
 const original=global.fetch;
 try{
  for(const record of [{status:1,product:{ingredients_text_en:"rice, salt"}},{...makeRecord({ingredients_text_en:"rice, salt"}),code:"4006381333931"},makeRecord([]),null]){
   global.fetch=async url=>String(url).includes("openfoodfacts")?Response.json(record):Response.json({status:"not-found"});
   const out=await lookupBarcode(code);assert.equal(out.result,null);assert.match(out.statusMessage,/invalid or mismatched/);
  }
 }finally{global.fetch=original}
});
test("malformed USDA payload and a clear USDA result are rejected",async()=>{
 const original=global.fetch;
 try{
  for(const result of [{source:"USDA FoodData Central",barcode:code,verdict:"bad",flags:null,title:"bad",subtitle:"bad"},{source:"USDA FoodData Central",barcode:code,verdict:"clear",flags:[],title:"clear",subtitle:"clear"}]){
   global.fetch=async url=>String(url).includes("openfoodfacts")?Response.json({status:0}):Response.json({status:"found",result});
   assert.equal((await lookupBarcode(code)).result,null);
  }
 }finally{global.fetch=original}
});
test("image validation bounds empty, oversized and unsupported files",()=>{
 for(const file of [{size:0,type:"image/png"},{size:MAX_IMAGE_BYTES+1,type:"image/jpeg"},{size:1,type:"text/html"},{size:1,type:"image/svg+xml"}])assert.ok(imageInputError(file));
 assert.equal(imageInputError({size:MAX_IMAGE_BYTES,type:"image/jpeg"}),null);
 assert.equal(imageInputError({size:1,type:""}),null);
});
function memory(raw=null){return {raw,fail:false,getItem(){return this.raw},setItem(_key,v){if(this.fail)throw Error("blocked");this.raw=v}}}
test("history saves only confirmed writes, handles failed save and toggle",()=>{
 const m=memory();m.fail=true;assert.equal(saveScan(originalResult,m).ok,false);assert.equal(m.raw,null);
 m.fail=false;const saved=saveScan(originalResult,m);assert.equal(saved.ok,true);assert.equal(loadHistory(m).history.length,1);
 m.fail=true;assert.equal(setHistorySaved(saved.id,true,m).ok,false);assert.equal(loadHistory(m).history[0].saved,false);
 assert.equal(clearHistory(m).ok,false);assert.equal(loadHistory(m).history.length,1);
});
test("history preserves malformed data and reads legacy scans as unknown",()=>{
 const malformed=memory('{"not":"array"}');assert.equal(loadHistory(malformed).ok,false);assert.equal(saveScan(originalResult,malformed).ok,false);assert.equal(malformed.raw,'{"not":"array"}');
 const legacy=memory(JSON.stringify([{id:"old",name:"Legacy",when:1,saved:true,verdict:"clear"}]));
 assert.equal(loadHistory(legacy).history[0].verdict,"unknown");assert.equal(loadHistory(legacy).history[0].saved,true);
 assert.equal(JSON.parse(legacy.raw)[0].version,undefined);
});
test("history limit preserves saved entries and never silently evicts them",()=>{
 const entries=Array.from({length:HISTORY_LIMIT},(_,i)=>({id:"legacy-"+i,name:"fixture",when:i,saved:true,verdict:"clear",version:2}));
 const m=memory(JSON.stringify(entries));assert.equal(saveScan(originalResult,m).ok,false);assert.equal(JSON.parse(m.raw).length,HISTORY_LIMIT);
 entries[2].saved=false;m.raw=JSON.stringify(entries);assert.equal(saveScan(originalResult,m).ok,true);
 const now=loadHistory(m).history;assert.equal(now.length,HISTORY_LIMIT);assert.equal(now.filter(e=>e.saved).length,HISTORY_LIMIT-1);assert.equal(now.some(e=>e.id==="legacy-2"),false);
});
test("history mutation reads latest entries and does not pretend missing items exist",()=>{
 const m=memory();assert.equal(setHistorySaved("absent",true,m).ok,false);
 const entry=saveScan(originalResult,m);assert.ok(entry.ok);assert.ok(setHistorySaved(entry.id,true,m).ok);assert.equal(loadHistory(m).history[0].saved,true);assert.equal(clearHistory(m).ok,true);assert.deepEqual(loadHistory(m).history,[]);
});
