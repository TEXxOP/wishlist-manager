const test = require('node:test');
const assert = require('node:assert/strict');
require('node:module').createRequire(require.resolve('../backend/package.json'))('tsx/cjs');
const { readProductShare, sameItem } = require('../src/utils/productLink.ts');

const short = 'https://dl.flipkart.com/s/am3DaHuuuN';
const product = 'https://www.flipkart.com/item/p/itme?pid=BLOHSUCUCZEZ68ZQ&lid=LIST1';

test('Flipkart caption supplies the item name and link without typing', () => {
    const text = 'Take a look at this Blue cotton top on Flipkart\n(' + short + '?utm_source=share).';
    assert.deepEqual(readProductShare({ text }), { sharedUrl: short, sharedTitle: 'Blue cotton top' });
});

test('separate title and URL fields preserve variant and seller identifiers', () => {
    const share = { webUrl: product.replace('&', '&amp;') + '&_refId=123#abc', meta: { title: 'Blue top | Flipkart' } };
    assert.deepEqual(readProductShare(share), { sharedUrl: product, sharedTitle: 'Blue top' });
    assert.equal(readProductShare({ text: 'Link:' + short }).sharedUrl, short);
    assert.equal(readProductShare({ text: 'a private note\n' + short }).sharedTitle, 'Flipkart item');
    assert.equal(readProductShare({ text: 'fkrt.it/short' }).sharedUrl, 'https://fkrt.it/short');
});

test('invalid shares prompt a new share without guessing a product', () => {
    for (const text of ['Only a photo', 'https://flipkart.com.evil.test/p/abc',
        'https://evil.test/' + short, 'https://flipkart.com/search?q=shoes']) {
        assert.ok(readProductShare({ text }).shareError);
    }
});

test('repeated shares compare by PID and keep different variants separate', () => {
    assert.ok(sameItem(product, product.replace('item', 'renamed').replace('LIST1', 'LIST2')));
    assert.ok(!sameItem(product, product.replace('68ZQ', '68ZR')));
    assert.ok(!sameItem(short, short + '2'));
});
