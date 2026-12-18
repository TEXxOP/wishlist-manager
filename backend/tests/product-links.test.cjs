const test = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios').default;
const express = require('express');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const { extractProductUrl, retailerRequest } = require('../src/services/retailers');
const { scrapeProduct } = require('../src/services/scraper');
const { Product } = require('../src/models');
const { requireOwner } = require('../src/session');
const routes = require('../src/routes/products').default;

const samples = [
    ['Check this! (https://www.amazon.in/name/dp/B09XS7JWHH/ref=abc?tag=abc&th=1#reviews).',
        'https://www.amazon.in/dp/B09XS7JWHH'],
    ['https://example.org/info or https://amzn.in/d/abc123?utm_medium=copy 👀', 'https://amzn.in/d/abc123'],
    ['Try www.flipkart.com/phone/p/itm?pid=BLUE&amp;lid=LST123&affid=test&otracker=foo.',
        'https://www.flipkart.com/phone/p/itm?pid=BLUE&lid=LST123'],
    ['On Flipkart\nhttps://dl.flipkart.com/s/a!2_3?utm_source=share', 'https://dl.flipkart.com/s/a!2_3'],
    ['See https://www.myntra.com/shirts/item/123/buy?utm_source=wa&size=M&ref=share!',
        'https://www.myntra.com/shirts/item/123/buy?size=M'],
    ['https://www.nykaa.com/name/p/123?skuId=456&fbclid=tracking#info',
        'https://www.nykaa.com/name/p/123?skuId=456'],
    ['http://www.nykaafashion.com/dress/p/23?color=Blue&utm_medium=copy',
        'https://www.nykaafashion.com/dress/p/23?color=Blue'],
    ['Savana https://sharein.savana.com/dc/details/bow-a-line-dress-2028302?utm_source=copy&skcPGs=42-7&vid=7💙',
        'https://www.savana.com/details/2028302?skcPGs=42-7&vid=7'],
    ['https://sharein.savana.com/db/details/1912232?vid=86', 'https://www.savana.com/details/1912232?vid=86'],
];

test('removes captions and tracking before preview or storage, preserving variants', () => {
    for (const [input, expected] of samples) {
        assert.equal(extractProductUrl(input), expected);
        assert.equal(extractProductUrl(expected), expected);
    }
});

test('rejects invalid, non-product and cross-store destinations', () => {
    for (const value of [null, 123, {}, ['https://amazon.in/dp/foo'], 'https://amazon.in/',
        'https://amazon.in.example.org/dp/123', 'file:///amazon.in/dp/123', 'https://user@amazon.in/dp/123',
        'https://www.flipkart.com/search?q=watch', 'https://example.org/?next=https://amazon.in/dp/foo']) {
        assert.equal(extractProductUrl(value), undefined);
    }
    const { beforeRedirect } = retailerRequest('https://amzn.in/d/abc');
    beforeRedirect({ href: 'https://www.amazon.in/dp/B09XS7JWHH' });
    assert.throws(() => beforeRedirect({ href: 'https://www.myntra.com/123/buy' }));
    assert.throws(() => beforeRedirect({ href: 'http://localhost/amazon.in' }));
});

test('Savana uses the item record instead of unrelated coupons and icons', async t => {
    const state = {
        campaign: { price: 90, coverImage: 'social-icon' },
        '/n/api/intention/item/v4/detail': {
            goodsId: 2028302, goodsName: 'Dress', isPromotion: true, promotePrice: 1341,
            salesPrice: 1490, images: [{ picThumb: 'https://img.example/dress.jpg' }],
        },
    };
    t.mock.method(axios, 'get', async () => ({ data: '<script>window.$preData = ' + JSON.stringify(state) + ';</script>' }));
    const item = await scrapeProduct(samples[7][1]);
    assert.equal(item.currentPrice, 1341);
    assert.equal(item.originalPrice, 1490);
    assert.equal(item.imageUrl, 'https://img.example/dress.jpg');
    await assert.rejects(scrapeProduct(samples[8][1]), /No valid price/);
});

test('Nykaa variants use structured product data when the store serves it', async t => {
    t.mock.method(axios, 'get', async () => ({
        data: '<script type="application/ld+json">{"@type":"Product","name":"Lipstick","offers":{"price":"599"}}</script>',
    }));
    for (const [, url] of samples.slice(5, 7)) {
        assert.equal((await scrapeProduct(url)).currentPrice, 599);
    }
});

test('preview keeps APK 1.0.1 compatible and save stores the cleaned redirect destination', async t => {
    const app = express();
    app.use(express.json());
    app.use('/api/products', requireOwner, routes);
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => server.close());
    const owner = 'guest-' + randomUUID();
    const url = 'https://amzn.in/d/abc?utm_source=share';
    const post = async (path, data) => {
        const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/products' + path, {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'X-User-Id': owner },
            body: JSON.stringify(data),
        });
        return { status: response.status, ...await response.json() };
    };
    const mock = t.mock.method(axios, 'get', async link => {
        assert.equal(link, 'https://amzn.in/d/abc');
        return {
            request: { res: { responseUrl: samples[0][1] + '?tag=tracking&ref_=abc' } },
            data: '<h1 id="productTitle">Headphones</h1><span class="a-price-whole">2,499</span>',
        };
    });
    t.mock.method(Product, 'exists', async () => null);
    t.mock.method(Product.prototype, 'save', async function () { return this; });
    const preview = await post('/preview', { url });
    assert.equal(preview.status, 200);
    assert.equal(preview.data.url, url);
    assert.equal(preview.data.canonicalUrl, samples[0][1]);
    const saved = await post('', { url: 'Share this: ' + url + '!', targetPrice: 2000 });
    assert.equal(saved.status, 201);
    assert.equal(saved.data.url, samples[0][1]);
    assert.equal(saved.data.targetPrice, 2000);
    assert.equal(saved.data.userId, owner);
    mock.mock.mockImplementation(async () => { throw new axios.AxiosError('Forbidden', 'ERR_BAD_REQUEST', {}, {}, { status: 403 }); });
    const blocked = await post('/preview', { url });
    assert.equal(blocked.status, 422);
    assert.match(blocked.error, /blocked/);
});
