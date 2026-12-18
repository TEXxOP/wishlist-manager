const test = require('node:test');
const assert = require('node:assert/strict');
require('node:module').createRequire(require.resolve('../backend/package.json'))('tsx/cjs');
const { readProductShare, sameItem, shareStore } = require('../src/utils/productLink.ts');
const { extractProductUrl } = require('../backend/src/services/retailers.ts');

const url = 'https://www.myntra.com/tshirts/roadster/black-cotton-tee/2275352/buy';
test('Myntra share text carries a readable title and selected size through link cleanup', () => {
    const text = 'Check out Black Tee on Myntra!\n(' + url.replace('.com/', '.com/mailers/') +
        '?utm_source=social_share_pdp&amp;size=M&skuId=42#details).';
    const shared = readProductShare({ text });
    assert.deepEqual(shared, { sharedUrl: url + '?size=M&skuId=42', sharedTitle: 'Black Tee · M' });
    assert.equal(shared.sharedUrl, extractProductUrl(text));
    assert.equal(shareStore(shared.sharedUrl), 'myntra');
});

test('bare and short Myntra shares work without a caption or manual URL entry', () => {
    assert.equal(readProductShare({ webUrl: url }).sharedTitle, 'Black cotton tee');
    assert.deepEqual(readProductShare({ text: 'myntr.it/link', meta: { title: 'T-shirt | Myntra' } }),
        { sharedUrl: 'https://myntr.it/link', sharedTitle: 'T-shirt' });
    assert.ok(readProductShare({ text: 'https://myntra.com.evil.example/2275352' }).shareError);
    assert.ok(readProductShare({ text: 'https://www.myntra.com/search?q=tee' }).shareError);
});

test('Myntra aliases deduplicate by style while sizes and SKUs remain distinct', () => {
    assert.ok(sameItem(url, 'https://www.myntra.com/2275352?utm_medium=share'));
    assert.ok(sameItem(url + '?skuId=42&size=M', url + '?size=m&skuId=42'));
    assert.ok(!sameItem(url + '?size=M', url + '?size=S'));
    assert.ok(!sameItem(url + '?skuId=42', url + '?skuId=43'));
    assert.ok(!sameItem(url, url.replace('2275352', '2275353')));
});
