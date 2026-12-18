const test = require('node:test');
const assert = require('node:assert/strict');
const fromBackend = require('node:module').createRequire(require.resolve('../backend/package.json'));
fromBackend('tsx/cjs');
const { extractProductLink } = require('../src/utils/productLink.ts');
const { detectStore, retailerRequest } = require('../backend/src/services/retailers.ts');
const { priceEvent, wantsEvent } = require('../backend/src/services/priceAlerts.ts');
const { requireOwner, JWT_SECRET } = require('../backend/src/session.ts');
const { Product, Alert, Device } = require('../backend/src/models/index.ts');
const { refreshPrice } = require('../backend/src/services/tracking.ts');
const { Expo } = fromBackend('expo-server-sdk');

test('extracts links from shared captions, including punctuation, query strings and short links', () => {
    for (const [host, store] of Object.entries({
        'www.amazon.in': 'amazon', 'a.co': 'amazon', 'amzn.in': 'amazon', 'amzn.to': 'amazon',
        'dl.flipkart.com': 'flipkart', 'fkrt.it': 'flipkart', 'www.myntra.com': 'myntra',
        'www.nykaa.com': 'nykaa', 'nykaafashion.com': 'nykaa', 'savana.com': 'savana',
    })) {
        const link = 'https://' + host + '/product/abc?pid=23&color=blue';
        assert.equal(extractProductLink('See https://example.org/ or this one!\n(' + link + ').'), link);
        assert.equal(detectStore(link), store);
    }
    assert.equal(extractProductLink(' amazon.in/dp/123 '), 'https://amazon.in/dp/123');
});

test('unsupported hosts, lookalikes, embedded store names and unsafe redirects are refused', () => {
    for (const value of ['no link', 'https://notamazon.in', 'https://amazon.in.example.org/a',
        'https://a.co@localhost/', 'https://example.org/?ref=amazon.in', 'file:///amazon.in']) {
        assert.equal(extractProductLink(value), undefined);
        assert.equal(detectStore(value), null);
    }
    const { beforeRedirect } = retailerRequest('https://amzn.in/d/abc');
    beforeRedirect({ href: 'https://www.amazon.in/dp/id' });
    assert.throws(() => beforeRedirect({ href: 'http://localhost/amazon.in' }));
});

test('targets trigger on a crossing and invalid prices never count as drops', () => {
    assert.equal(priceEvent(100, 95), 'price_drop');
    assert.equal(priceEvent(100, 80), 'deal');
    assert.equal(priceEvent(100, 81, 80), null);
    assert.equal(priceEvent(100, 80, 80), 'target_reached');
    assert.equal(priceEvent(80, 80, 80), null);
    assert.equal(priceEvent(80, 70, 80), null);
    assert.equal(priceEvent(70, 75, 80), null);
    assert.equal(priceEvent(100, 110), null);
    for (const price of [NaN, 0, Infinity, -1]) assert.throws(() => priceEvent(100, price));
    const prefs = { priceDrop: false, dealAlerts: true, targetReached: false };
    assert.equal(wantsEvent(prefs, 'price_drop'), false);
    assert.equal(wantsEvent(prefs, 'target_reached'), false);
    assert.equal(wantsEvent(prefs, 'deal'), true);
});

test('signed-in identity comes from JWT, guests must use per-installation IDs', () => {
    const owner = '0123456789abcdef01234567';
    const guest = 'guest-' + require('node:crypto').randomUUID();
    const token = fromBackend('jsonwebtoken').sign({ userId: owner }, JWT_SECRET);
    function check(id, auth) {
        const req = { get: key => key === 'Authorization' ? auth : id };
        const res = { locals: {}, status(code) { this.code = code; return this; }, json() {} };
        requireOwner(req, res, () => {});
        return res.code || res.locals.userId;
    }
    assert.equal(check(owner), 401);
    assert.equal(check('default-user'), 401);
    assert.equal(check(guest), guest);
    assert.equal(check(guest, 'Bearer invalid'), 401);
    assert.equal(check(guest, 'Bearer ' + token), owner);
});

test('price refresh saves history and creates one targeted inbox alert plus a push to opted-in devices', async t => {
    const item = new Product({ name: 'Shoes', userId: 'owner', url: 'https://www.flipkart.com/p/1',
        currentPrice: 1000, lowestPrice: 1000, highestPrice: 1000, targetPrice: 900,
        priceHistory: [{ date: '2025-01-01', price: 1000 }] });
    const alerts = [], pushes = [];
    t.mock.method(fromBackend('axios').default, 'get', async () => ({
        data: '<h1>Shoes</h1><meta property="product:price:amount" content="850">',
    }));
    t.mock.method(Product, 'findOneAndUpdate', async (filter, updates) => {
        assert.equal(filter.userId, 'owner');
        assert.ok(filter.lastChecked);
        Object.assign(item, updates.$set);
        return item;
    });
    t.mock.method(Alert, 'create', async data => { alerts.push(data); return { id: 'alert-1' }; });
    t.mock.method(Device, 'find', async ({ userId }) => {
        assert.equal(userId, 'owner');
        return [true, false].map(value => ({
            pushToken: 'ExpoPushToken[' + value + ']', preferences: { targetReached: value },
        }));
    });
    t.mock.method(Expo.prototype, 'sendPushNotificationsAsync', async messages => {
        pushes.push(...messages);
        return [{ status: 'ok' }];
    });
    assert.equal((await refreshPrice(item)).priceChanged, true);
    assert.equal((await refreshPrice(item)).priceChanged, false);
    assert.equal(item.priceHistory.length, 2);
    assert.equal(item.priceHistory[1].price, 850);
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].type, 'target_reached');
    assert.equal(pushes.length, 1);
    assert.equal(pushes[0].to, 'ExpoPushToken[true]');
    assert.equal(pushes[0].channelId, 'price-alerts');
    assert.equal(pushes[0].data.productId, item.id);
    assert.equal(pushes[0].data.alertId, 'alert-1');
});

test('bad scraper response cannot overwrite the stored price', async t => {
    t.mock.method(fromBackend('axios').default, 'get', async () => ({ data: '<html>Unavailable</html>' }));
    const save = t.mock.method(Product, 'findOneAndUpdate', async () => null);
    await assert.rejects(refreshPrice({ url: 'https://www.flipkart.com/p/1', currentPrice: 100 }), /valid price/);
    assert.equal(save.mock.callCount(), 0);
});
