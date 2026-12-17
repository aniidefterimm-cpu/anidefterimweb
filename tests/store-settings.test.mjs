import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {readStoreSettings,writeStoreSettings,storeSettingsResponse} from '../src/store-settings.mjs';
import {storeDefaults,validateStoreConfig,renderAnnouncements,renderHomeBanner,photoBannerPreset,additionalBannerPresets} from '../src/store-settings-shared.mjs';
import {couponTotals} from '../src/coupons.mjs';
import {merchantFeedResponse} from '../src/seo.mjs';
import {productImage} from '../src/product-images.mjs';
import {managementApi} from '../src/admin-worker.mjs';
import worker from '../src/worker.mjs';
const actor={email:'owner@example.test'},clone=()=>structuredClone(storeDefaults);
function fixture(){const db=new DatabaseSync(':memory:');for(const f of fs.readdirSync('migrations').sort())db.exec(fs.readFileSync('migrations/'+f,'utf8'));const DB={prepare(sql){return {args:[],bind(...args){this.args=args;return this;},async first(){return db.prepare(sql).get(...this.args)||null;},async all(){return {results:db.prepare(sql).all(...this.args)};},async run(){return {meta:db.prepare(sql).run(...this.args)};}};},async batch(list){db.exec('BEGIN');try{const rows=[];for(const item of list)rows.push(await item.run());db.exec('COMMIT');return rows;}catch(e){db.exec('ROLLBACK');throw e;}}};return {DB,db,PHOTOS:{get:async()=>({body:new Uint8Array([1,2,3])})}};}
const item=price=>({id:'p1',product_id:'p1',price,quantity:1,category:'Sticker',product_type:'standard',customization:{}});
test('minimum order setting validates integer kuruş and zero disables the rule without changing tariffs',async()=>{
 const env=fixture(),config=clone();assert.equal((await couponTotals(env,[item(100)],'',null)).minimumOrder.eligible,true);
 config.checkout.minimumSubtotal=50000;await writeStoreSettings(env,actor,{revision:0,config});assert.equal((await readStoreSettings(env)).config.checkout.minimumSubtotal,50000);assert.equal((await couponTotals(env,[item(49999)],'',null)).minimumOrder.remaining,1);assert.equal((await couponTotals(env,[item(50000)],'',null)).minimumOrder.eligible,true);
 config.checkout.minimumSubtotal=-1;assert.throws(()=>validateStoreConfig(config));config.checkout.minimumSubtotal=0.5;assert.throws(()=>validateStoreConfig(config));config.checkout.minimumSubtotal=0;await writeStoreSettings(env,actor,{revision:1,config});assert.equal((await couponTotals(env,[item(100)],'',null)).minimumOrder.eligible,true);assert.deepEqual((await readStoreSettings(env)).config.shipping,{fee:12900,freeThreshold:100000});
});
test('additional banner collection persists independently with a single visible slide and real club/workshop destinations',async()=>{
 const env=fixture(),config=clone();config.banner={...photoBannerPreset};config.extraBanners=Object.values(additionalBannerPresets).map(p=>({...p}));config.carousel={autoplay:false,interval:8};const saved=await writeStoreSettings(env,actor,{revision:0,config});assert.equal(saved.config.extraBanners.length,3);
 const html=renderHomeBanner((await readStoreSettings(env)).config);assert.equal((html.match(/data-banner-slide role/g)||[]).length,4);assert.equal((html.match(/aria-label="[2-4] \/ 4" hidden/g)||[]).length,3);assert.match(html,/href="\/mail-club#kulube-katil"/);assert.match(html,/>Bilgi al <span/);assert.match(html,/href="\/iletisim"/);assert.doesNotMatch(html,/\[TARİH\]|\[SAAT\]|\[YER\]|href="#"|<script|support\.js/);
 config.extraBanners[0].enabled=false;assert.equal((renderHomeBanner(config).match(/data-banner-slide role/g)||[]).length,3);config.carousel.interval=1;assert.throws(()=>validateStoreConfig(config));config.carousel.interval=8;config.extraBanners.push(...Object.values(additionalBannerPresets),{...photoBannerPreset});assert.throws(()=>validateStoreConfig(config));
});
test('imported photo banner uses safe native markup, real destinations and editable content while old configurations stay compatible',()=>{
 const config=clone();assert.equal(validateStoreConfig(config).banner.design,'standard');config.banner={...photoBannerPreset};const valid=validateStoreConfig(config),html=renderHomeBanner(valid);assert.match(html,/photo-lotus-banner/);assert.match(html,/<em>nilüfer gibi<\/em>/);assert.match(html,/href="\/fotograf-baski#size-title"/);assert.match(html,/7×10 cm/);assert.match(html,/viewBox="0 0 176 232"/);assert.doesNotMatch(html,/<script|<iframe|{{|href="#"|react|support\.js|open-from-disk/i);
 config.banner.title='<script>alert(1)</script>';assert.doesNotMatch(renderHomeBanner(validateStoreConfig(config)),/<script>/);config.banner.secondaryUrl='javascript:alert(1)';assert.throws(()=>validateStoreConfig(config));
});
test('shipping uses saved policy after discounts, has an inclusive free threshold and updates the merchant feed',async()=>{
 const env=fixture();assert.deepEqual((await readStoreSettings(env)).config.shipping,{fee:12900,freeThreshold:100000});
 assert.equal((await couponTotals(env,[item(99999)],'',null)).totals.shipping,12900);assert.equal((await couponTotals(env,[item(100000)],'',null)).totals.shipping,0);assert.equal((await couponTotals(env,[],'',null)).totals.total,0);
 const quote=await couponTotals(env,[item(110000)],'ANILAR15',{id:'buyer',email:'buyer@example.test'});assert.equal(quote.totals.discount,16500);assert.equal(quote.totals.shipping,12900);
 const config=clone();config.shipping={fee:20000,freeThreshold:150000};await writeStoreSettings(env,actor,{revision:0,config});assert.equal((await couponTotals(env,[item(100000)],'',null)).totals.total,120000);
 const xml=await (await merchantFeedResponse(env)).text();assert.match(xml,/<g:price>200.00 TRY<\/g:price><\/g:shipping>/);
 config.shipping.freeThreshold=0;await writeStoreSettings(env,actor,{revision:1,config});assert.equal((await couponTotals(env,[item(100)],'',null)).totals.shipping,0);
});
test('settings writes reject stale edits and unsafe content, preserve the saved version on audit failure, and remain admin-only',async()=>{
 const env=fixture(),config=clone(),saved=await writeStoreSettings(env,actor,{revision:0,config});assert.equal(saved.revision,1);await assert.rejects(()=>writeStoreSettings(env,actor,{revision:0,config}),e=>e.status===409);
 for(const change of [c=>c.banner.buttonUrl='javascript:alert(1)',c=>c.banner.background='red;display:none',c=>c.banner.mobileHeight=0,c=>c.announcements[0].href='//evil.test',c=>c.shipping.fee=-1]){const c=clone();change(c);if(c.announcements[0].href)c.announcements[0].type='link';assert.throws(()=>validateStoreConfig(c));}
 env.db.exec("CREATE TRIGGER reject_settings_audit BEFORE INSERT ON audit_log BEGIN SELECT RAISE(ABORT,'audit unavailable'); END;");config.shipping.fee=900;await assert.rejects(()=>writeStoreSettings(env,actor,{revision:1,config}),/audit unavailable/);assert.equal((await readStoreSettings(env)).config.shipping.fee,12900);
 const req=new Request('https://example.test/api/store-settings');const result=await managementApi(req,env,actor);assert.equal((await result.json()).revision,1);const customer=await worker.fetch(req,env,{waitUntil(){}});assert.equal(customer.status,404);
});
test('server renders edited announcements, ordered copy buttons, banner dimensions and legal shipping values without JavaScript',async()=>{
 const env=fixture(),config=clone();config.shipping={fee:15000,freeThreshold:200000};config.announcements=[{id:'copy',type:'copy',text:'Kodu kopyala',value:'ANILAR15',href:'',position:'right',mobile:true,enabled:true},{id:'notice',type:'shipping',text:'{threshold} üzeri · kargo {fee}',value:'',href:'',position:'left',mobile:false,enabled:true}];config.banner.title='<img src=x onerror=alert(1)>';config.banner.desktopHeight=300;config.banner.mobileHeight=180;await writeStoreSettings(env,actor,{revision:0,config});
 const html='<!--store-announcement-start-->OLD<!--store-announcement-end--><!--store-banner-start--><!--store-banner-end--><span data-shipping-threshold>OLD</span><span data-shipping-fee>OLD</span>';
 const response=await storeSettingsResponse(new Request('https://example.test/'),env,new Response(html,{headers:{'Content-Type':'text/html'}})),rendered=await response.text();assert.equal(response.headers.get('Cache-Control'),'no-store');assert.match(rendered,/2.000 TL üzeri · kargo 150 TL/);assert.match(rendered,/data-copy-text="ANILAR15"/);assert.match(rendered,/--banner-height:300px;--banner-mobile-height:180px/);assert.match(rendered,/&lt;img src=x onerror=alert\(1\)&gt;/);assert.doesNotMatch(rendered,/OLD|<img src=x/);
 assert.ok(renderAnnouncements(config).indexOf('2.000 TL')<renderAnnouncements(config).indexOf('Kodu kopyala'));config.banner.enabled=false;assert.equal(renderHomeBanner(config),'');
});
test('only the published banner grants public access to an uploaded draft image; customer photos remain unrelated',async()=>{
 const env=fixture(),id=crypto.randomUUID(),url='https://aniidefterim.com/media/products/'+id;env.db.prepare('INSERT INTO product_images VALUES(?,?,?,?,?)').run(id,'catalog/'+id,'image/jpeg',3,0);const req=new Request(url);
 assert.equal((await productImage(req,env)).status,404);const config=clone();config.banner.image=url;await writeStoreSettings(env,actor,{revision:0,config});assert.equal((await productImage(req,env)).status,200);
 config.banner.image='';config.extraBanners=[{...clone().banner,image:url}];await writeStoreSettings(env,actor,{revision:1,config});assert.equal((await productImage(req,env)).status,200);
 config.extraBanners[0].enabled=false;await writeStoreSettings(env,actor,{revision:2,config});assert.equal((await productImage(req,env)).status,404);
});
