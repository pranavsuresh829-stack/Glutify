require('./register-ts.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const { checkIngredientsText, analyzeIngredients } = require('../src/lib/glutenCheck.ts');
const { interpretProduct, lookupBarcode } = require('../src/lib/openFoodFacts.ts');
const { hasValidChecksum } = require('../src/lib/barcodeScan.ts');

const cases = [
  ['Ingredients: gluten, sugar, salt', 'bad'],
  ['Ingredients: wheat flour, sugar, salt', 'bad'],
  ['Ingrédients : farine de blé, sucre, sel', 'bad'],
  ['Ingrédients : orge, seigle, sucre', 'bad'],
  ['Ingredients: rice, salt. May contain wheat and barley.', 'warn'],
  ['Ingrédients: riz, sel. Peut contenir du blé.', 'warn'],
  ['Ingredients: sugar, rice. May contain gluten.', 'warn'],
  ['Ingredients: rice, salt. May contain milk; Contains: wheat', 'bad'],
  ['Ingredients: wheat, sugar. May contain milk.', 'bad'],
  ['Ingredients: oat flour, sugar', 'warn'],
  ['Ingrédients: avoine, sucre', 'warn'],
  ['Ingredients: maltodextrin, salt', 'warn'],
  ['Ingredients: buckwheat, sugar, salt', 'clear'],
  ['Ingredients: rice, salt. Gluten-free.', 'clear'],
  ['Ingrédients: riz, sel. Sans gluten.', 'clear'],
  ['Gluten-free', 'unknown'],
  ['N/A', 'unknown'],
  ['ingredients: unknown', 'unknown'],
  ['', 'unknown'],
  ['random text', 'unknown'],
  ['Ingredients: rice, whe\u00adat, salt', 'bad'],
  ['Ingredients: sugar, bar\u200bley, salt', 'bad'],
  ['Ingrédients : blés, sucre', 'bad'],
  ['Ingredients: oatmeal, sugar', 'warn'],
  ['Ingredients: malted flour, salt', 'warn'],
  ['Ingrédients : farine maltée, sel', 'warn'],
  ['Ingredients: maida, salt', 'warn'],
  ['Ingredients: rice, salt. May contain oats.', 'warn'],
  ['Ingredients: rice, salt...', 'unknown'],
  ['Ingredients: not available, contact manufacturer', 'unknown'],
  ['Ingredients: wheat, salt. See package.', 'bad'],
];
for (const [raw, expected] of cases) test(raw || 'empty', () => {
  assert.equal(checkIngredientsText(raw).verdict, expected);
});
test('precautionary statement is not classified as direct ingredient', () => {
  const result = analyzeIngredients('Ingredients: rice, salt. May contain wheat.');
  assert.equal(result.definite.length, 0);
  assert.ok(result.trace.some(t => t.includes('wheat')));
});
const code = '3017620422003';
test('missing ingredient data is unknown', () => {
  assert.equal(interpretProduct({product_name:'Example'}, code).verdict,'unknown');
  assert.equal(interpretProduct({product_name:'Example',allergens_tags:['en:milk']}, code).verdict,'unknown');
});
test('database explicit gluten allergen is detected without text', () => {
  assert.equal(interpretProduct({allergens_tags:['en:gluten']}, code).verdict,'bad');
});
test('database wheat and gluten traces are not direct ingredients', () => {
  assert.equal(interpretProduct({ingredients_text_en:'rice, sugar',traces_tags:['en:wheat','en:gluten']},code).verdict,'warn');
});
test('French database ingredient data works', () => {
  assert.equal(interpretProduct({ingredients_text_fr:'farine de blé, sucre'},code).verdict,'bad');
});
test('unknown-language generic ingredient data is not a clear result', () => {
  assert.equal(interpretProduct({ingredients_text:'harina, azúcar',lang:'es'},code).verdict,'unknown');
});
test('clear results carry source information', () => {
  const result=interpretProduct({ingredients_text_en:'rice, sugar',product_name:'Test',last_modified_t:123}, code);
  assert.equal(result.verdict,'clear');
  assert.equal(result.source,'Open Food Facts');
  assert.equal(result.barcode,code);
  assert.equal(result.recordUpdatedAt,123);
});
test('invalid manual GTINs fail before network lookup', async () => {
  assert.equal(hasValidChecksum(code),true);
  assert.equal(hasValidChecksum('3017620422004'),false);
  assert.equal(hasValidChecksum('123456789'),false);
  assert.equal((await lookupBarcode('3017620422004')).result,null);
});
test('lookup returns unknown when OFF responds with empty ingredient data', async () => {
  const original=global.fetch;
  try {
    global.fetch=async ()=>new Response(JSON.stringify({status:1, code:'3017620422003', product:{product_name:'Example'}}),{status:200});
    assert.equal((await lookupBarcode(code)).result.verdict,'unknown');
  } finally {global.fetch=original;}
});
test('ingredient header with only a free-from claim does not imply sufficient text', () => {
  assert.equal(checkIngredientsText('Ingredients: gluten-free').verdict,'unknown');
});
test('lookup failure cannot produce a result', async () => {
  const original=global.fetch;
  try {
    global.fetch=async ()=>new Response('',{status:503});
    assert.equal((await lookupBarcode(code)).result,null);
  } finally {global.fetch=original;}
});

test("database no-match result warns about record limitations", () => {
  const result = interpretProduct({ingredients_text_en:"rice, sugar"},code);
  assert.match(result.sourceNote,/outdated, incomplete or from another market/);
  assert.match(result.subtitle,/does not confirm/);
});
test("oversized OFF response falls back without a false result", async () => {
  const original=global.fetch;
  try {
    global.fetch=async url=>String(url).includes("openfoodfacts")?new Response("x".repeat(512*1024+1)):Response.json({status:"not-found"});
    assert.equal((await lookupBarcode(code)).result,null);
  } finally {global.fetch=original;}
});
