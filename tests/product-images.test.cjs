require('./register-ts.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const { trustedOffImage } = require('../src/lib/productImage.ts');
const { interpretProduct } = require('../src/lib/openFoodFacts.ts');

const code = '3017620422003';
const image = 'https://images.openfoodfacts.org/images/products/301/762/042/2003/front_en.23.200.jpg';
test('same-code provider image is retained and checksum-equivalent padded GTIN works', () => {
  assert.equal(trustedOffImage(image, code), image);
  assert.equal(trustedOffImage(image, '03017620422003'), image);
});
test('malformed, untrusted and mismatched product photos are rejected', () => {
  for (const value of [
    'http://images.openfoodfacts.org/images/products/301/762/042/2003/front_en.23.200.jpg',
    image.replace('images.openfoodfacts.org', 'images.openfoodfacts.org.evil.test'),
    image.replace('301/762/042/2003', '400/638/133/3931'),
    image.replace('front_en', 'ingredients_en'), image+'?tracker=1',
    'https://bad.test/p.jpg', 'javascript:alert(1)', 'data:image/png;base64,AAAA', null,
  ]) assert.equal(trustedOffImage(value, code), undefined);
});
test('database photo remains presentation only and cannot change ingredient verdict', () => {
  const product = { product_name:'Fixture', ingredients_text_en:'Wheat flour, sugar, salt', image_front_small_url:image };
  const a = interpretProduct(product, code);
  const b = interpretProduct({...product, image_front_small_url:'https://fake.test/image.jpg'}, code);
  assert.equal(a.verdict,'bad'); assert.equal(b.verdict,a.verdict);
  assert.deepEqual(a.flags,b.flags); assert.equal(a.productImage,image); assert.equal(b.productImage,undefined);
});
test('missing image never changes an incomplete barcode result', () => {
  const result = interpretProduct({product_name:'Fixture', image_front_small_url:image}, code);
  assert.equal(result.verdict,'unknown'); assert.equal(result.productImage,image);
});
