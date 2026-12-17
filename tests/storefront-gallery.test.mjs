import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
test('storefront gallery switches the product and zoom images while keeping cover personalization on the cover',()=>{
 const main={src:'https://example.test/cover.jpg'},large={src:main.src},cover={hidden:false},buttons=[0,1].map(index=>({dataset:{sfImage:String(index)},setAttribute(k,v){this[k]=v;}}));
 const context=vm.createContext({page:'product',document:{addEventListener(){}},window:{sfCurrentProduct:{image:main.src,images:[main.src,'https://example.test/back.jpg']}},$:(selector)=>({'#sf-detail-image':main,'#sf-image-dialog img':large,'#sf-cover-name':cover})[selector],$$:()=>buttons});
 vm.runInContext(fs.readFileSync('src/storefront-client.js','utf8'),context);vm.runInContext('selectStorefrontImage(1)',context);
 assert.equal(main.src,'https://example.test/back.jpg');assert.equal(large.src,main.src);assert.equal(cover.hidden,true);assert.equal(buttons[1]['aria-pressed'],'true');assert.equal(buttons[0]['aria-pressed'],'false');
 vm.runInContext('selectStorefrontImage(0);selectStorefrontImage(99)',context);assert.equal(main.src,'https://example.test/cover.jpg');assert.equal(cover.hidden,false);
});
