import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {saveCoupon,deleteCoupon,couponTotals,couponClaim,listCoupons,publicCouponOffers} from '../src/coupons.mjs';
import {workshopDefaults} from '../src/workshop-pricing.mjs';
import worker from '../src/worker.mjs';
const owner={email:'owner@example.test'},user={id:'u1'},other={id:'u2'};
function fixture(){const db=new DatabaseSync(':memory:');for(const file of fs.readdirSync('migrations').sort())db.exec(fs.readFileSync('migrations/'+file,'utf8'));for(const id of ['u1','u2'])db.prepare('INSERT INTO users(id,email,name,password,created_at) VALUES(?,?,?,?,?)').run(id,id+'@example.test',id,'hash',0);const prepare=sql=>({args:[],bind(...args){this.args=args;return this;},async first(){return db.prepare(sql).get(...this.args)||null;},async all(){return {results:db.prepare(sql).all(...this.args)};},async run(){return {meta:db.prepare(sql).run(...this.args)};}});return {db,DB:{prepare,async batch(statements){db.exec('BEGIN');try{const result=[];for(const statement of statements)result.push(await statement.run());db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}}};}
const items=[{product_id:'p1',price:20000,quantity:2,category:'Anı Defteri',customization:{}},{product_id:'p4',price:10000,quantity:1,category:'Sticker & Washi',customization:{}}];
const defaults={code:'TEST20',name:'Deneme kampanyası',kind:'percent',amount:2000,scope:'all',audience:'all',active:true};
const quote=(env,code='TEST20',u=user,time)=>couponTotals(env,items,code,u,workshopDefaults,time);
function order(env,id,code='',u=user,status='pending'){env.db.prepare('INSERT INTO orders(id,user_id,cart_id,status,subtotal,discount,shipping,total,customer,coupon,idempotency_key,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,u.id,'cart',status,50000,1000,4990,53990,'{}',code,id,Math.floor(Date.now()/1000),Math.floor(Date.now()/1000)+86400);}
async function reserve(env,id,coupon,u=user){const time=Math.floor(Date.now()/1000);return env.DB.batch([env.DB.prepare('INSERT INTO orders(id,user_id,cart_id,subtotal,discount,shipping,total,customer,coupon,idempotency_key,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,u.id,'cart',20000,1000,4990,23990,'{}',coupon.code,id,time,time+86400),env.DB.prepare('INSERT INTO order_items VALUES(?,?,?,?,?,?,?)').bind('item-'+id,id,'p1','Defter',1,20000,'{}'),...couponClaim(env,id,coupon)]);}

test('coupon rules support percent/fixed/shipping, scoped items, caps, amounts and quantities',async()=>{
 const env=fixture();let saved=await saveCoupon(env,owner,{...defaults,scope:'categories',scope_values:['Anı Defteri'],min_subtotal:40000,min_quantity:2,max_discount:5000});let q=await quote(env);assert.equal(q.totals.discount,5000);assert.equal(q.totals.shipping,12900);assert.equal(q.totals.total,57900);
 saved=await saveCoupon(env,owner,{...saved.coupon,kind:'fixed',amount:60000,scope:'products',scope_values:['p4'],min_subtotal:0,min_quantity:1,max_discount:null});q=await quote(env);assert.equal(q.totals.discount,10000);
 saved=await saveCoupon(env,owner,{...saved.coupon,kind:'shipping',amount:0});q=await quote(env);assert.equal(q.totals.discount,0);assert.equal(q.totals.shipping,0);
 await saveCoupon(env,owner,{...saved.coupon,min_quantity:5});await assert.rejects(()=>quote(env),/uygun adet/);
 await assert.rejects(()=>saveCoupon(env,owner,{...defaults,code:'TOOMUCH',amount:10001}));await assert.rejects(()=>saveCoupon(env,owner,{...defaults,code:'BADPRODUCT',scope:'products',scope_values:['missing']}));
});
test('scoped coupon thresholds exclude other products and count actual prints across sizes and packages',async()=>{
 const env=fixture(),pricing=structuredClone(workshopDefaults);pricing.photo.size['7x10 cm']=500;pricing.photo.size['10x15 cm']=700;
 const photo=(count,size='10x15 cm',quantity=1)=>({product_id:'p2',product_type:'photo',category:'Fotoğraf Baskısı',price:1,quantity,customization:{print_count:count,size}});
 const book={product_id:'p1',product_type:'general',category:'Anı Defteri',price:300000,quantity:1,customization:{}};
 let saved=await saveCoupon(env,owner,{...defaults,code:'NET500',kind:'fixed',amount:50000,scope:'categories',scope_values:['Fotoğraf Baskısı'],min_subtotal:250000,min_quantity:500});
 const calculate=rows=>couponTotals(env,rows,'NET500',user,pricing);
 await assert.rejects(()=>calculate([photo(1),book]),/uygun ürünlerin toplamı/);
 await assert.rejects(()=>calculate([photo(499),book]),/500 uygun adet/);
 await assert.rejects(()=>calculate([book]),/uygun ürün bulunmuyor/);
 const exact=await calculate([photo(500,'7x10 cm'),book]);assert.equal(exact.totals.discount,50000);assert.equal(exact.totals.subtotal,550000);
 const mixed=await calculate([photo(250,'7x10 cm'),photo(250)]);assert.equal(mixed.totals.discount,50000);
 assert.equal((await calculate([photo(250,'7x10 cm',2)])).totals.discount,50000);
 saved=await saveCoupon(env,owner,{...saved.coupon,kind:'percent',amount:2000,scope:'products',scope_values:['p2'],min_subtotal:0,min_quantity:0});
 assert.equal((await calculate([photo(1),book])).totals.discount,140);
 await saveCoupon(env,owner,{...saved.coupon,kind:'fixed',amount:50000});assert.equal((await calculate([photo(1),book])).totals.discount,700);
});

test('dates, customer eligibility and seeded first-order coupons are enforced',async()=>{
 const env=fixture();const q=await quote(env,'ANILAR15');assert.equal(q.totals.discount,7500);await assert.rejects(()=>quote(env,'ANILAR15',null),e=>e.status===401);
 let saved=await saveCoupon(env,owner,{...defaults,starts_at:2000,ends_at:3000});await assert.rejects(()=>quote(env,'TEST20',user,1500),/başlamadı/);assert.equal((await quote(env,'TEST20',user,2500)).totals.discount,10000);await assert.rejects(()=>quote(env,'TEST20',user,3000),/süresi doldu/);
 saved=await saveCoupon(env,owner,{...saved.coupon,starts_at:null,ends_at:null,audience:'returning'});await assert.rejects(()=>quote(env),/alışveriş/);order(env,'previous','',user,'paid');assert.equal((await quote(env)).totals.discount,10000);await assert.rejects(()=>quote(env,'ANILAR15'),/ilk sipariş/);
});
test('concurrent coupon reservations cannot exceed limits and roll back stock; cancellation releases the limit',async()=>{
 const env=fixture();env.db.exec("UPDATE products SET stock=5 WHERE id='p1'");const saved=await saveCoupon(env,owner,{...defaults,max_uses:1,user_limit:1});const beforeA=await quote(env),beforeB=await quote(env);await reserve(env,'one',beforeA.coupon);
 await assert.rejects(()=>reserve(env,'two',beforeB.coupon,other),/coupon_limit/);assert.equal(env.db.prepare("SELECT count(*) n FROM orders WHERE id='two'").get().n,0);assert.equal(env.db.prepare("SELECT stock FROM products WHERE id='p1'").get().stock,4);await assert.rejects(()=>quote(env),/kullanım sınırı/);
 env.db.exec("UPDATE orders SET status='cancelled' WHERE id='one'");assert.equal(env.db.prepare("SELECT stock FROM products WHERE id='p1'").get().stock,5);await reserve(env,'three',(await quote(env)).coupon);assert.equal((await listCoupons(env,new URLSearchParams())).coupons.find(c=>c.code===saved.coupon.code).usage.reserved,1);
});
test('per-customer limits and rule changes are checked at the atomic reservation boundary',async()=>{
 const env=fixture();env.db.exec("UPDATE products SET stock=8 WHERE id='p1'");let saved=await saveCoupon(env,owner,{...defaults,user_limit:1});const stale=(await quote(env)).coupon;await reserve(env,'one',stale);await assert.rejects(()=>reserve(env,'two',stale),/coupon_user_limit/);await reserve(env,'other',stale,other);
 saved=await saveCoupon(env,owner,{...saved.coupon,amount:1500});await assert.rejects(()=>reserve(env,'stale',stale),/coupon_changed/);assert.equal(env.db.prepare("SELECT count(*) n FROM orders WHERE id='stale'").get().n,0);
});
test('CRUD uses revisions, soft deletion preserves order history, and only the manager can list coupons',async()=>{
 const env=fixture();const saved=await saveCoupon(env,owner,defaults);await assert.rejects(()=>saveCoupon(env,owner,defaults),e=>e.status===409);await assert.rejects(()=>saveCoupon(env,owner,{...saved.coupon,revision:999}),e=>e.status===409);
 order(env,'history','TEST20',user,'paid');await deleteCoupon(env,owner,'TEST20',saved.coupon.revision);assert.equal((await listCoupons(env,new URLSearchParams({q:'TEST20'}))).total,0);assert.equal(env.db.prepare("SELECT coupon FROM orders WHERE id='history'").get().coupon,'TEST20');await assert.rejects(()=>quote(env));
 assert.equal((await worker.fetch(new Request('https://aniidefterim.com/api/coupons'),env,{waitUntil(){}})).status,404);
});
test('disabled or deleted public coupons are no longer advertised by public offer data',async()=>{
 const env=fixture();assert.ok((await publicCouponOffers(env)).ANILAR15);const data=await listCoupons(env,new URLSearchParams());const coupon=data.coupons.find(c=>c.code==='ANILAR15');await saveCoupon(env,owner,{...coupon,active:false});assert.equal((await publicCouponOffers(env)).ANILAR15,undefined);
});
