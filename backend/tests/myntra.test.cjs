const test = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios').default;
const { scrapeProduct, RetailerError } = require('../src/services/scraper');
const { extractProductUrl } = require('../src/services/retailers');

const url = 'https://www.myntra.com/tshirts/roadster/black-tee/2275352/buy';
const image = 'https://assets.myntassets.com/v1/assets/images/2275352/shirt.jpg';
const style = {
    id: 2275352, name: 'Black cotton T-shirt', relatedStyles: [{ discountedPrice: 1 }],
    price: { mrp: 599, discounted: 265 },
    buyButtonSellerOrder: [{ skuId: 42, sellerPartnerId: 2 }],
    sizes: [
        { skuId: 42, styleId: 2275352, label: 'M', available: true, sizeSellerData: [
            { sellerPartnerId: 1, discountedPrice: 200 }, { sellerPartnerId: 2, discountedPrice: 280 },
        ] },
        { skuId: 43, styleId: 2275352, label: 'S', available: false },
    ],
};
const page = data => '<meta property="og:image" content="' + image + '">' +
    '<script>{"discountedPrice":12,"price":7}</script>' +
    '<script>window.__myx = ' + JSON.stringify({ pdpData: data }) + ';</script>';

test('Myntra extracts the style record, ignores recommended products and cleans mailer shares', async t => {
    const share = 'Check this out! ' + url.replace('.com/', '.com/mailers/') + '?utm_source=social_share_pdp';
    const get = t.mock.method(axios, 'get', async () => ({ data: page(style) }));
    const item = await scrapeProduct(extractProductUrl(share));
    assert.equal(get.mock.calls[0].arguments[0], url);
    assert.deepEqual(item, { store: 'myntra', name: style.name, currentPrice: 265, originalPrice: 599,
        imageUrl: image, canonicalUrl: url });
});

test('short link redirects retain the exact selected size and seller on refresh', async t => {
    t.mock.method(axios, 'get', async () => ({ request: { res: { responseUrl: url } }, data: page(style) }));
    const item = await scrapeProduct('https://myntr.it/abc?size=M&utm_campaign=promo');
    assert.equal(item.currentPrice, 280);
    assert.equal(item.canonicalUrl, url + '?size=M');
    assert.equal((await scrapeProduct(item.canonicalUrl)).currentPrice, 280);
    assert.equal((await scrapeProduct(url + '?skuId=42')).currentPrice, 280);
    for (const query of ['?size=S', '?skuId=43', '?size=L', '?skuId=42&size=S']) {
        await assert.rejects(scrapeProduct(url + query), RetailerError);
    }
});

test('an empty handoff page retries the public numeric style URL without losing the original variant', async t => {
    const get = t.mock.method(axios, 'get', async address =>
        ({ data: address === 'https://www.myntra.com/2275352' ? page(style) : '<html>Open app</html>' }));
    const item = await scrapeProduct(url + '?size=M');
    assert.equal(get.mock.callCount(), 2);
    assert.equal(item.currentPrice, 280);
    assert.equal(item.canonicalUrl, url + '?size=M');
});

test('only matching in-stock structured INR offers can supply a missing price', async t => {
    const offer = { priceCurrency: 'INR', price: '1,249', availability: 'https://schema.org/InStock' };
    const record = { '@type': 'Product', sku: '2275352', name: style.name, image, offers: offer };
    t.mock.method(axios, 'get', async () => ({
        data: '<script type="application/ld+json">' + JSON.stringify({ '@graph': [record] }) + '</script>',
    }));
    assert.equal((await scrapeProduct(url)).currentPrice, 1249);
    await assert.rejects(scrapeProduct(url + '?size=M'), RetailerError);
    for (const bad of [{ price: '1,249 off' }, { price: 0 }, { availability: 'OutOfStock' }, { priceCurrency: 'USD' }]) {
        record.offers = { ...offer, ...bad };
        await assert.rejects(scrapeProduct(url), RetailerError);
    }
    record.offers = offer;
    record.sku = '88888';
    await assert.rejects(scrapeProduct(url), RetailerError);
});

test('unavailable styles, different product redirects and unrelated prices cannot trigger tracking', async t => {
    let data, responseUrl;
    t.mock.method(axios, 'get', async () => ({ data, request: { res: { responseUrl } } }));
    for (data of [page({ ...style, id: 42 }), page({ ...style, sizes: [style.sizes[1]] }),
        page({ ...style, price: { mrp: 599 } }), '<script>{"price": 1}</script>']) {
        await assert.rejects(scrapeProduct(url), RetailerError);
    }
    data = page(style);
    responseUrl = url.replace('2275352', '88888');
    await assert.rejects(scrapeProduct(url), RetailerError);
});
