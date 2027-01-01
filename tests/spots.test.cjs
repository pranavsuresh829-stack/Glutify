require("./register-ts.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const { SPOTS_KEY, SPOT_LIMIT, loadSpots, saveSpot, removeSpot, filterSpots, discoveryMapsUrl, savedSpotMapsUrl } = require("../src/lib/spots.ts");

function memory(value = null) {
  const data = new Map(value === null ? [] : [[SPOTS_KEY, value]]);
  return { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}
const draft = {name:"Demo cafe", city:"Waterloo, ON", note:"Ask about fryer", status:"planned"};

test("legacy bookmarks retain every field and use neutral visit status", () => {
  const original = {id:"legacy",name:"A",city:"B",note:"C",addedAt:100};
  const storage = memory(JSON.stringify([original]));
  const result = loadSpots(storage);
  assert.equal(result.ok,true);
  assert.deepEqual(result.spots[0],{...original,updatedAt:100,status:"unspecified"});
  assert.deepEqual(JSON.parse(storage.getItem(SPOTS_KEY)),[original]);
  const saved=saveSpot(draft,undefined,storage);
  assert.equal(saved.ok,true);
  assert.deepEqual(saved.spots[1],{...original,updatedAt:100,status:"unspecified"});
});

test("new spot saves trimmed input, editing keeps ID and original added date, removal persists", () => {
  const storage=memory();
  let result=saveSpot({...draft,name:"  Demo cafe "},undefined,storage);
  assert.equal(result.ok,true);
  const spot=result.spots[0];
  assert.equal(spot.name,draft.name);
  result=saveSpot({...draft,name:"Updated cafe",status:"visited"},spot.id,storage);
  assert.equal(result.ok,true);
  assert.equal(result.spots[0].id,spot.id);
  assert.equal(result.spots[0].addedAt,spot.addedAt);
  assert.equal(result.spots[0].status,"visited");
  assert.deepEqual(loadSpots(storage).spots,result.spots);
  assert.deepEqual(removeSpot(spot.id,storage),{ok:true,spots:[]});
  assert.deepEqual(loadSpots(storage),{ok:true,spots:[]});
});

test("duplicate detection normalizes case and whitespace, but permits a different city", () => {
  const storage=memory();
  const first=saveSpot(draft,undefined,storage);
  assert.equal(saveSpot({...draft,name:" DEMO   CAFE ",city:"waterloo, on"},undefined,storage).ok,false);
  const second=saveSpot({...draft,city:"Guelph, ON"},undefined,storage);
  assert.equal(second.ok,true);
  assert.equal(second.spots.length,2);
  assert.equal(saveSpot({...draft,city:"Guelph, ON"},first.spots[0].id,storage).ok,false);
});

test("blank, oversized and invalid statuses do not modify existing data", () => {
  const storage=memory();
  saveSpot(draft,undefined,storage);
  const previous=storage.getItem(SPOTS_KEY);
  for (const patch of [{name:" "},{city:""},{note:"a".repeat(801)},{status:"safe"}]) {
    assert.equal(saveSpot({...draft,...patch},undefined,storage).ok,false);
  }
  assert.equal(storage.getItem(SPOTS_KEY),previous);
});

test("failed writes and corrupt saved data are reported, not overwritten", () => {
  const bad=memory("not JSON");
  assert.equal(loadSpots(bad).ok,false);
  assert.equal(saveSpot(draft,undefined,bad).ok,false);
  assert.equal(bad.getItem(SPOTS_KEY),"not JSON");
  const readOnly={ getItem:()=>null, setItem:()=>{throw Error("quota");} };
  assert.equal(saveSpot(draft,undefined,readOnly).ok,false);
  assert.equal(loadSpots({getItem:()=>{throw Error("blocked");},setItem:()=>{}}).ok,false);
});

test("latest storage is read before mutation, with no stale snapshot deletions", () => {
  const storage=memory();
  const first=saveSpot(draft,undefined,storage).spots[0];
  saveSpot({...draft,name:"Second cafe"},undefined,storage);
  const result=removeSpot(first.id,storage);
  assert.equal(result.ok,true);
  assert.equal(result.spots[0].name,"Second cafe");
  assert.equal(removeSpot(first.id,storage).ok,false);
  assert.equal(saveSpot(draft,first.id,storage).ok,false);
});

test("list cap prevents silent loss and edits still work", () => {
  const storage=memory(JSON.stringify(Array.from({length:SPOT_LIMIT},(_,i)=>({id:String(i),name:"Place "+i,city:"City",note:"",addedAt:i}))));
  assert.equal(saveSpot(draft,undefined,storage).ok,false);
  assert.equal(loadSpots(storage).spots.length,SPOT_LIMIT);
  assert.equal(saveSpot(draft,"0",storage).ok,true);
});

test("filter uses visit status and case-insensitive name, city and private notes", () => {
  const storage=memory();
  saveSpot(draft,undefined,storage);
  const spots=saveSpot({...draft,name:"Other",note:"Different",status:"visited"},undefined,storage).spots;
  assert.equal(filterSpots(spots,"FRYER","all").length,1);
  assert.equal(filterSpots(spots,"waterloo","visited").length,1);
  assert.equal(filterSpots(spots,"demo","visited").length,0);
  assert.equal(filterSpots(spots,"demo   cafe","all").length,1);
});

test("map links only include chosen category and city, not private notes or status", () => {
  const url=new URL(discoveryMapsUrl("Waterloo, ON & area", "bakeries"));
  assert.equal(url.origin,"https://www.google.com");
  assert.equal(url.pathname,"/maps/search/");
  assert.equal(url.searchParams.get("api"),"1");
  assert.equal(url.searchParams.get("query"),"gluten-free bakeries in Waterloo, ON & area");
  assert.equal(discoveryMapsUrl("   ","restaurants"),null);
  assert.equal(discoveryMapsUrl("x".repeat(101),"groceries"),null);
  const saved=new URL(savedSpotMapsUrl({...draft,note:"PRIVATE SECRET"}));
  assert.equal(saved.searchParams.get("query"),"Demo cafe, Waterloo, ON");
  assert.equal(saved.href.includes("PRIVATE"),false);
});
