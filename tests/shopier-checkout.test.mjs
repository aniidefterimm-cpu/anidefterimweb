import {test} from 'node:test';import assert from 'node:assert/strict';import {shopierCheckoutUrl} from '../src/shopier-checkout.mjs';
test('checkout accepts official product links and rejects internal delivery routes and unsafe destinations',()=>{
 for(const url of ['https://www.shopier.com/53976213','https://shopier.com/anomalhouse/53976213'])assert.equal(shopierCheckoutUrl(url),url);
 for(const url of ['https://www.shopier.com/s/shipping/anomalhouse','https://www.shopier.com/anomalhouse','https://shopier.com.evil.test/123','https://evil.test/123','http://www.shopier.com/123','https://www.shopier.com:8443/123','https://user:pass@www.shopier.com/123','https://www.shopier.com/123?email=private','https://www.shopier.com/123#delivery',undefined])assert.equal(shopierCheckoutUrl(url),null);
});
