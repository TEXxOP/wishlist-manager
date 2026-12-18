const test = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios').default;
const { lookupFlipkart, resolveFlipkartShare } = require('../src/services/flipkart.ts');
const { scrapeProduct, RetailerError } = require('../src/services/scraper.ts');

const pid = 'BLOHSUCUCZEZ68ZQ';
const short = 'https://dl.flipkart.com/s/am3DaHuuuN';
const product = 'https://dl.flipkart.com/dl/product/p/itme?pid=' + pid + '&lid=LST123';
const info = {
    productId: pid, title: 'Blue cotton top', inStock: true,
    imageUrls: { '400x400': 'http://rukminim2.flixcart.com/image/item.jpeg' },
    flipkartSellingPrice: { amount: 599, currency: 'INR' },
    flipkartSpecialPrice: { amount: 499, currency: 'INR' },
    maximumRetailPrice: { amount: 799, currency: 'INR' },
};

test.beforeEach(t => {
    const env = process.env;
    process.env = { ...env, FLIPKART_AFFILIATE_ID: 'test-id', FLIPKART_AFFILIATE_TOKEN: 'test-token' };
    t.after(() => { process.env = env; });
});

test('Flipkart short link follows only the first required redirect and isolates credentials', async t => {
    const destroyed = t.mock.fn();
    const calls = t.mock.method(axios, 'get', async url => url === short
        ? { status: 301, headers: { location: product + '&utm_source=share' }, data: { destroy: destroyed } }
        : { data: { productBaseInfoV1: info } });
    const result = await scrapeProduct(short);
    assert.equal(calls.mock.calls.length, 2);
    const [, first] = calls.mock.calls[0].arguments;
    assert.equal(first.headers, undefined);
    assert.equal(first.maxRedirects, 0);
    assert.equal(destroyed.mock.callCount(), 1);
    const [endpoint, options] = calls.mock.calls[1].arguments;
    assert.equal(endpoint, 'https://affiliate-api.flipkart.net/affiliate/1.0/product.json');
    assert.deepEqual(options.params, { id: pid });
    assert.equal(options.maxRedirects, 0);
    assert.deepEqual(options.headers, { 'Fk-Affiliate-Id': 'test-id', 'Fk-Affiliate-Token': 'test-token' });
    assert.deepEqual(result, {
        store: 'flipkart', name: info.title, canonicalUrl: product, currentPrice: 499, originalPrice: 799,
        imageUrl: 'https://rukminim2.flixcart.com/image/item.jpeg',
    });
});

test('direct PID uses only the API, with no credentials the existing page lookup remains available', async t => {
    const get = t.mock.method(axios, 'get', async () => ({ data: { productBaseInfoV1: info } }));
    assert.equal((await scrapeProduct(product)).currentPrice, 499);
    delete process.env.FLIPKART_AFFILIATE_TOKEN;
    assert.equal(await lookupFlipkart(short), undefined);
    assert.equal(get.mock.callCount(), 1);
});

test('rejects untrusted share redirects and releases blocked responses', async t => {
    const destroy = t.mock.fn();
    let status = 302;
    const get = t.mock.method(axios, 'get', async () => ({
        status, headers: { location: 'https://flipkart.com.example.org/item' }, data: { destroy },
    }));
    await assert.rejects(resolveFlipkartShare(short), /Invalid Flipkart redirect/);
    status = 403;
    await assert.rejects(resolveFlipkartShare(short), /unavailable/);
    assert.equal(get.mock.callCount(), 2);
    assert.equal(destroy.mock.callCount(), 2);
});

test('wrong items, unavailable stock, missing prices and foreign currency cannot create alerts', async t => {
    let item;
    t.mock.method(axios, 'get', async () => ({ data: { productBaseInfoV1: item } }));
    for (const overrides of [{ productId: pid + '2' }, { inStock: false },
        { flipkartSellingPrice: null }, { flipkartSellingPrice: { amount: 42, currency: 'USD' } },
        { flipkartSellingPrice: { amount: 0, currency: 'INR' } }]) {
        item = { ...info, flipkartSpecialPrice: null, ...overrides };
        await assert.rejects(scrapeProduct(product), RetailerError);
    }
});

test('transport errors cannot expose API credentials', async t => {
    t.mock.method(axios, 'get', async () => { throw new Error('403 test-token'); });
    await assert.rejects(scrapeProduct(product), error =>
        error instanceof RetailerError && !error.message.includes('test-token'));
});
