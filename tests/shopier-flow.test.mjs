import {processMetaPurchases,revokeMetaMarketing} from '../src/meta-purchase.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../src/worker.mjs';
import {managementApi} from '../src/admin-worker.mjs';
import {checkout,paymentMaintenance,requestRefund,matchesPayment,shippingMaintenance} from '../src/shopier-flow.mjs';
import {encryptSecret} from '../src/secrets.mjs';
import {writeStoreSettings} from '../src/store-settings.mjs';
import {storeDefaults} from '../src/store-settings-shared.mjs';
import {saveCoupon} from '../src/coupons.mjs';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWZ0AAAAASUVORK5CYII=','base64');
async function fixture(){
 const db=new DatabaseSync(':memory:');for(const file of fs.readdirSync('migrations').sort())db.exec(fs.readFileSync('migrations/'+file,'utf8'));
 const DB={db,prepare(sql){return {args:[],bind(...args){this.args=args;return this;},async first(){return db.prepare(sql).get(...this.args)||null},async all(){return {results:db.prepare(sql).all(...this.args)}},async run(){return {meta:db.prepare(sql).run(...this.args)}}}},async batch(rows){db.exec('BEGIN');try{const result=[];for(const r of rows)result.push(await r.run());db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}};
 const files=new Map(),env={DB,SHOPIER_TOKEN:'test',SHOPIER_ENABLED:'1',SECRET_KEY:Buffer.alloc(32,1).toString('base64'),APP_ORIGIN:'https://example.test',PHOTOS:{async put(id,bytes){files.set(id,new Uint8Array(bytes))},async get(id){return files.has(id)?{body:files.get(id)}:null},async delete(id){files.delete(id)}},ASSETS:{fetch:async()=>new Response('asset')}};
 const secret='test-signing-key';for(const [id,event] of [['orders','order.created'],['refunds','refund.updated'],['requested','refund.requested'],['fulfilled','order.fulfilled']])db.prepare('INSERT INTO shopier_webhooks VALUES(?,?,?,?,1,0)').run(id,event,id,await encryptSecret(secret,env.SECRET_KEY));
 const jobs=[],jar=new Map();async function request(path,method='GET',body,headers={},cookies=jar){const req=new Request(env.APP_ORIGIN+path,{method,headers:{Origin:env.APP_ORIGIN,'CF-Connecting-IP':'127.0.0.41',Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...(body&&!(body instanceof FormData)&&typeof body!=='string'?{'Content-Type':'application/json'}:{}),...headers},body:body instanceof FormData||typeof body==='string'?body:body?JSON.stringify(body):undefined});const r=await worker.fetch(req,env,{waitUntil(p){jobs.push(p)}});for(const cookie of r.headers.getSetCookie()){const [pair]=cookie.split(';'),[k,v]=pair.split('=');cookies.set(k,v);}const bytes=Buffer.from(await r.arrayBuffer());let data;try{data=JSON.parse(bytes.toString())}catch{}return {status:r.status,data,bytes};}
 const user=(await request('/api/auth/register','POST',{name:'Photo Customer',email:'photo-payment@example.test',password:'Testing-password-123',terms:true})).data.user;
 db.exec("UPDATE products SET stock=10 WHERE id='p1'; UPDATE products SET stock=10 WHERE id='p2'");
 const customer={name:'Photo Customer',email:user.email,phone:'05409945816',city:'Bursa',district:'Yıldırım',address:'Karapınar test adresi',terms:true,pre_information:true,expected_total:48900};
 async function add(customization={}){return request('/api/cart/items','POST',{product_id:'p1',quantity:1,customization});}
 async function order(key='one',extra={}){return request('/api/checkout','POST',{...customer,...extra},{'Idempotency-Key':key});}
 async function webhook(payload,channel='orders',bad=false){const raw=JSON.stringify(payload),key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']),signature=Buffer.from(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(raw))).toString('base64');return request('/api/shopier/webhook/'+channel,'POST',raw,{'Shopier-Signature':bad?'wrong':signature,Origin:'https://provider.test'});}
 const drain=async()=>{for(const p of jobs.splice(0))await p;};
 return {env,db,files,user,jar,request,customer,add,order,webhook,drain};
}
function provider(f,{failCreate=false,ambiguous=false,outage=false,alterProduct=false}={}){
 const calls=[],products=new Map(),paid=new Map(),refunds=new Map(),shipments=new Map();let next=0;
 const original=globalThis.fetch;globalThis.fetch=async(url,options={})=>{
  const u=new URL(url);assert.equal(u.origin,'https://api.shopier.com');const path=u.pathname.replace('/v1/',''),method=options.method||'GET';calls.push({path,method,body:options.body?JSON.parse(options.body):null});
  if(path==='products'&&method==='POST'){if(failCreate)return Response.json({error:'rejected'},{status:400});const product={...JSON.parse(options.body),id:String(++next),url:'https://www.shopier.com/'+next};products.set(product.id,product);if(ambiguous)throw Error('Response lost');return Response.json(product);}
  if(outage)throw Error('Provider unavailable');
  if(path==='products')return Response.json([...products.values()]);
  if(path.startsWith('products/')){const p=products.get(path.split('/')[1]);if(!p)return new Response('',{status:404});if(method==='PUT')Object.assign(p,JSON.parse(options.body));return Response.json(alterProduct?{...p,title:'Someone changed the product'}:p);}
  if(path==='shippings'){const rows=[...shipments.values()].filter(s=>!u.searchParams.get('type')||s.type===u.searchParams.get('type'));const page=Number(u.searchParams.get('page')||1);return Response.json(rows.slice((page-1)*50,page*50));}
  if(path.startsWith('shippings/'))return Response.json(shipments.get(decodeURIComponent(path.split('/')[1]))||{});
  if(path==='orders')return Response.json([...paid.values()].filter(o=>!u.searchParams.get('productId')||o.lineItems.some(l=>l.productId===u.searchParams.get('productId'))));
  if(path.startsWith('orders/'))return paid.has(path.split('/')[1])?Response.json(paid.get(path.split('/')[1])):new Response('',{status:404});
  if(path==='refunds'&&method==='POST'){const b=JSON.parse(options.body),r={id:'refund-'+refunds.size,orderId:b.orderId,currency:'TRY',total:b.amount,status:'pending',note:b.note};refunds.set(r.id,r);return Response.json(r);}
  if(path.startsWith('refunds/'))return Response.json(refunds.get(path.split('/')[1]));
  throw Error('Unexpected path '+path);
 };
 function settle(id,override={}){const p=f.db.prepare('SELECT p.*,o.total FROM shopier_payments p JOIN orders o ON o.id=p.order_id WHERE p.order_id=?').get(id),amount=(p.total/100).toFixed(2);const o={id:'order-'+p.product_id,paymentStatus:'paid',currency:'TRY',totals:{total:amount,shipping:'0.00'},lineItems:[{productId:p.product_id,title:p.provider_title,type:'physical',quantity:1,price:amount,total:amount}],...override};paid.set(o.id,o);return o;}
 return {calls,products,paid,refunds,shipments,settle,restore(){globalThis.fetch=original}};
}

test('2000 original photo references survive cart and checkout with server pricing; 2001 is rejected',async()=>{
 const f=await fixture(),p=provider(f);try{
  const photos=Array.from({length:2000},()=>crypto.randomUUID()),insert=f.db.prepare('INSERT INTO photos(id,owner_id,object_key,name,content_type,size,created_at) VALUES(?,?,?,?,?,?,?)');
  for(const id of photos)insert.run(id,f.user.id,'private/'+id,id+'.png','image/png',100,0);
  const customization={size:'10x15 cm',print_count:2000,photos};
  assert.equal((await f.request('/api/cart/items','POST',{product_id:'p2',quantity:1,customization:{...customization,print_count:2001}})).status,400);
  const added=await f.request('/api/cart/items','POST',{product_id:'p2',quantity:1,customization});assert.equal(added.status,200,JSON.stringify(added.data));
  const created=await f.order('2000-photos',{expected_total:5600000});assert.equal(created.status,200,JSON.stringify(created.data));assert.equal(created.data.state,'pending_payment');
  assert.deepEqual(JSON.parse(f.db.prepare('SELECT customization FROM order_items').get().customization).photos,photos);
  assert.equal(f.db.prepare('SELECT total FROM orders').get().total,5600000);
  assert.equal(p.calls.find(c=>c.path==='products'&&c.method==='POST').body.priceData.price,'56000.00');
 }finally{p.restore();}
});

test('photo coupon rules agree in cart and checkout and reject mixed-cart bypasses before provider calls',async()=>{
 const f=await fixture(),p=provider(f);try{
  await saveCoupon(f.env,{email:'owner@example.test'},{code:'NET500',kind:'fixed',amount:50000,scope:'categories',scope_values:['Fotoğraf Baskısı'],min_subtotal:250000,min_quantity:500});
  const photos=Array.from({length:500},()=>crypto.randomUUID()),insert=f.db.prepare('INSERT INTO photos(id,owner_id,object_key,name,content_type,size,created_at) VALUES(?,?,?,?,?,?,?)');
  for(const id of photos)insert.run(id,f.user.id,'private/'+id,id+'.png','image/png',100,0);
  assert.equal((await f.request('/api/cart/items','POST',{product_id:'p1',quantity:10})).status,200);
  let photoItem;async function setCount(count){if(photoItem)assert.equal((await f.request('/api/cart/items/'+photoItem,'DELETE')).status,200);const added=await f.request('/api/cart/items','POST',{product_id:'p2',quantity:1,customization:{size:'10x15 cm',print_count:count,photos:photos.slice(0,count)}});assert.equal(added.status,200);photoItem=added.data.id;}
  for(const count of [1,499]){
   await setCount(count);assert.equal((await f.request('/api/cart?coupon=NET500')).status,400);assert.equal((await f.order('blocked-'+count,{coupon:'NET500',expected_total:1})).status,400);
   assert.equal(f.db.prepare('SELECT COUNT(*) n FROM orders').get().n,0);assert.equal(p.calls.length,0);
  }
  await setCount(500);const cart=(await f.request('/api/cart?coupon=NET500')).data;assert.equal(cart.totals.discount,50000);assert.equal(cart.totals.total,1710000);
  const created=await f.order('valid-500',{coupon:'NET500',expected_total:cart.totals.total});assert.equal(created.status,200,JSON.stringify(created.data));assert.equal(p.calls.filter(c=>c.path==='products'&&c.method==='POST').length,1);assert.equal(f.db.prepare('SELECT discount FROM orders').get().discount,50000);
 }finally{p.restore();}
});

test('minimum cart blocks before creating an order or reserving stock, excludes shipping and applies after coupons',async()=>{
 const f=await fixture(),p=provider(f),config=structuredClone(storeDefaults),actor={email:'owner@example.test'};try{
  await f.add();config.checkout.minimumSubtotal=40000;await writeStoreSettings(f.env,actor,{revision:0,config});const cart=(await f.request('/api/cart')).data;assert.equal(cart.totals.total,48900);assert.deepEqual(cart.minimumOrder,{amount:40000,subtotal:36000,remaining:4000,eligible:false});
  const blocked=await f.order();assert.equal(blocked.status,409);assert.match(blocked.data.error,/Minimum sepet tutarı 400 TL/);assert.equal(f.db.prepare('SELECT count(*) n FROM orders').get().n,0);assert.equal(f.db.prepare("SELECT stock FROM products WHERE id='p1'").get().stock,10);assert.equal(p.calls.length,0);
  config.checkout.minimumSubtotal=35000;await writeStoreSettings(f.env,actor,{revision:1,config});const discounted=(await f.request('/api/cart?coupon=ANILAR15')).data;assert.equal(discounted.minimumOrder.subtotal,30600);assert.equal(discounted.minimumOrder.remaining,4400);assert.equal((await f.order('coupon-minimum',{coupon:'ANILAR15',expected_total:43500})).status,409);assert.equal(f.db.prepare('SELECT count(*) n FROM coupon_claims').get().n,0);
  config.checkout.minimumSubtotal=36000;await writeStoreSettings(f.env,actor,{revision:2,config});assert.equal((await f.request('/api/cart')).data.minimumOrder.eligible,true);assert.equal((await f.order('meets-minimum')).status,200);assert.equal(p.calls.filter(x=>x.method==='POST').length,1);
 }finally{p.restore();}
});

test('server pricing, physical product reference and idempotency reserve stock once; consent and stale total are required',async()=>{
 const f=await fixture(),p=provider(f);try{f.env.SHOPIER_CHECKOUT_SHOP='anomalhouse';
 await f.add();assert.equal((await f.order('no-consent',{terms:false})).status,400);assert.equal((await f.order('wrong-price',{expected_total:1})).status,409);
 const a=await f.order();assert.equal(a.status,200);assert.equal(a.data.state,'pending_payment');assert.match(a.data.checkoutUrl,/shopier/);assert.equal(a.data.checkoutForm,undefined);const orders=(await f.request('/api/orders')).data.orders;assert.equal(orders[0].checkout_url,a.data.checkoutUrl);assert.equal(orders[0].checkout_form,undefined);assert.equal(JSON.parse(f.db.prepare('SELECT details FROM customer_delivery').get().details).address,f.customer.address);
 assert.deepEqual((await f.order()).data,a.data);assert.equal(p.calls.filter(c=>c.method==='POST').length,1);assert.equal(f.db.prepare("SELECT stock FROM products WHERE id='p1'").get().stock,9);
 const body=p.calls.find(c=>c.method==='POST').body;assert.equal(body.type,'physical');assert.equal(body.priceData.price,'489.00');assert.equal(body.shippingPayer,'sellerPays');assert.ok(body.title.includes(a.data.orderId));assert.equal(body.customNote,undefined);assert.doesNotMatch(JSON.stringify(body),/photo-payment@example.test|Karapınar/);
 assert.equal(f.db.prepare('SELECT payment_state FROM orders').get().payment_state,'pending_payment');assert.equal((await f.order('one',{address:'Different address'})).status,409);
 }finally{p.restore();}
});

test('signed duplicate webhooks use authoritative order API and preserve cart rows added after checkout',async()=>{
 const f=await fixture(),p=provider(f);try{await f.add();const created=await f.order(),id=created.data.orderId,paid=p.settle(id);await f.add({text:'Added after checkout'});
 assert.equal((await f.webhook(paid,'orders',true)).status,401);assert.equal(f.db.prepare('SELECT COUNT(*) n FROM payment_events').get().n,0);
 const one=await f.webhook(paid);assert.equal(one.status,200);await f.drain();await f.webhook(paid);await f.drain();await f.webhook({...paid,extra:'redelivery'});await f.drain();
 assert.equal(f.db.prepare('SELECT status FROM orders').get().status,'paid');assert.equal(f.db.prepare("SELECT stock FROM products WHERE id='p1'").get().stock,9);
 const cart=(await f.request('/api/cart')).data;assert.equal(cart.items.length,1);assert.equal(cart.items[0].customization.text,'Added after checkout');
 assert.ok(p.calls.some(c=>c.path==='orders/'+paid.id));
 }finally{p.restore();}
});

test('mismatched amount, currency, product, reference or quantity never marks an order paid',async()=>{
 const f=await fixture(),p=provider(f);try{await f.add();const id=(await f.order()).data.orderId,good=p.settle(id),payment=f.db.prepare('SELECT p.*,o.total FROM shopier_payments p JOIN orders o ON o.id=p.order_id').get();
 for(const bad of [{...good,currency:'USD'},{...good,totals:{total:'1.00',shipping:'0.00'}},...['title','productId','quantity'].map(k=>({...good,lineItems:[{...good.lineItems[0],[k]:k==='quantity'?2:'invalid'}]}))]){assert.equal(matchesPayment(payment,bad),false);p.paid.set(good.id,bad);await f.webhook({...good,nonce:JSON.stringify(bad)});await f.drain();assert.equal(f.db.prepare('SELECT status FROM orders').get().status,'pending');}
 }finally{p.restore();}
});

test('unknown creation is reconciled without repeating the POST; definite failure releases reservation and coupon',async()=>{
 const f=await fixture(),p=provider(f,{ambiguous:true});try{await f.add();assert.equal((await f.order()).status,502);assert.equal(f.db.prepare('SELECT state FROM shopier_payments').get().state,'creation_unknown');assert.equal((await f.order()).status,202);assert.equal(p.calls.filter(c=>c.method==='POST').length,1);
 f.db.exec('UPDATE shopier_payments SET next_check_at=0');await paymentMaintenance(f.env);assert.equal((await f.order()).data.state,'pending_payment');assert.equal(p.calls.filter(c=>c.method==='POST').length,1);
 }finally{p.restore();}
 const b=await fixture(),q=provider(b,{failCreate:true});try{await b.add();const result=await b.order();assert.equal(result.status,502);assert.equal(result.data.resetCheckout,true);assert.equal(b.db.prepare("SELECT stock FROM products WHERE id='p1'").get().stock,10);assert.equal(b.db.prepare('SELECT status FROM orders').get().status,'cancelled');assert.equal((await b.order()).data.resetCheckout,true);}finally{q.restore();}
});

test('expiry during provider outage releases stock once; a late payment is quarantined and cannot enter production',async()=>{
 const f=await fixture();let p=provider(f);await f.add();const id=(await f.order()).data.orderId;p.restore();f.db.exec('UPDATE shopier_payments SET expires_at=0,next_check_at=0');p=provider(f,{outage:true});try{await paymentMaintenance(f.env);await paymentMaintenance(f.env);assert.equal(f.db.prepare('SELECT status FROM orders').get().status,'expired');assert.equal(f.db.prepare("SELECT stock FROM products WHERE id='p1'").get().stock,10);}finally{p.restore();}
 p=provider(f);try{const paid=p.settle(id);await f.webhook(paid);await f.drain();const o=f.db.prepare('SELECT * FROM orders').get();assert.equal(o.payment_state,'review_required');assert.equal(o.status,'expired');assert.equal(o.stock_reserved,0);await assert.rejects(()=>managementApi(new Request('https://admin.test/api/orders',{method:'PATCH',body:JSON.stringify({id,status:'printing'})}),f.env,{email:'owner@example.test'}),e=>e.status===409);}finally{p.restore();}
});

test('provider verification failure is durably retried; cleanup disables only an exact owned physical product',async()=>{
 const f=await fixture(),p=provider(f);try{await f.add();const id=(await f.order()).data.orderId,paid=p.settle(id);const stored=p.paid.get(paid.id);p.paid.delete(paid.id);await f.webhook(paid);await f.drain();assert.equal(f.db.prepare('SELECT state FROM payment_events').get().state,'retry');p.paid.set(paid.id,stored);f.db.exec('UPDATE payment_events SET next_at=0,lease_until=0');await paymentMaintenance(f.env);assert.equal(f.db.prepare('SELECT state FROM payment_events').get().state,'done');assert.equal(p.products.get('1').stockQuantity,0);assert.equal(f.db.prepare('SELECT cleanup_state FROM shopier_payments').get().cleanup_state,'done');assert.ok(!p.calls.some(c=>c.method==='DELETE'));}finally{p.restore();}
 const b=await fixture(),q=provider(b,{alterProduct:true});try{await b.add();const id=(await b.order()).data.orderId;await b.request('/api/orders/cancel','POST',{id});await b.drain();assert.ok(!q.calls.some(c=>c.method==='PUT'));assert.notEqual(b.db.prepare('SELECT cleanup_state FROM shopier_payments').get().cleanup_state,'done');}finally{q.restore();}
});

test('partial and full refunds are budgeted, queued once, API-verified and never restore physical stock automatically',async()=>{
 const f=await fixture(),p=provider(f);try{await f.add();const id=(await f.order()).data.orderId,paid=p.settle(id);await f.webhook(paid);await f.drain();const actor={email:'owner@example.test'};
 await requestRefund(f.env,actor,{id,amount:10000,note:'Test partial'});await assert.rejects(()=>requestRefund(f.env,actor,{id,amount:10000}),e=>e.status===409);await paymentMaintenance(f.env);assert.equal(p.calls.filter(c=>c.path==='refunds'&&c.method==='POST').length,1);await paymentMaintenance(f.env);assert.equal(p.calls.filter(c=>c.path==='refunds'&&c.method==='POST').length,1);
 const partial=[...p.refunds.values()][0];partial.status='succeeded';p.paid.get(paid.id).refunds=[{id:partial.id}];await f.webhook(partial,'refunds');await f.drain();assert.equal(f.db.prepare('SELECT payment_state FROM orders').get().payment_state,'partially_refunded');
 await assert.rejects(()=>requestRefund(f.env,actor,{id,amount:40000}),e=>e.status===409);await requestRefund(f.env,actor,{id,amount:38900});await paymentMaintenance(f.env);const full=[...p.refunds.values()][1];full.status='succeeded';p.paid.get(paid.id).refunds.push({id:full.id});await f.webhook(full,'refunds');await f.drain();assert.equal(f.db.prepare('SELECT payment_state FROM orders').get().payment_state,'refunded');assert.equal(f.db.prepare('SELECT status FROM orders').get().status,'cancelled');assert.equal(f.db.prepare("SELECT stock FROM products WHERE id='p1'").get().stock,9);
 }finally{p.restore();}
});

test('payment clears its unchanged snapshot even after account cart consolidation and preserves new items',async()=>{
 const f=await fixture(),p=provider(f);try{
  await f.add({text:'Ödenecek ürün'});const result=await f.order(),id=result.data.orderId;
  const old=f.db.prepare('SELECT cart_id FROM orders WHERE id=?').get(id).cart_id,newCart=crypto.randomUUID();
  f.db.prepare('INSERT INTO carts VALUES(?,?,?)').run(newCart,f.user.id,0);f.db.prepare('UPDATE cart_items SET cart_id=? WHERE cart_id=?').run(newCart,old);f.jar.set('ad_cart',newCart);
  await f.add({text:'Daha sonra eklenen'});const paid=p.settle(id);await f.webhook(paid);await f.drain();
  const items=(await f.request('/api/cart')).data.items;assert.equal(items.length,1);assert.equal(items[0].customization.text,'Daha sonra eklenen');assert.equal(f.db.prepare('SELECT status FROM orders WHERE id=?').get(id).status,'paid');
 }finally{p.restore();}
});

test('photo bytes and SHA-256 are preserved privately and cropped previews retain an owned immutable original',async()=>{
 const f=await fixture(),form=new FormData();form.set('file',new File([png],'Original.png',{type:'image/png'}));const original=(await f.request('/api/photos','POST',form)).data;const fetched=await f.request(original.url);assert.deepEqual(fetched.bytes,png);assert.equal(original.size,png.length);assert.equal(original.sha256,Buffer.from(await crypto.subtle.digest('SHA-256',png)).toString('hex'));
 const crop=new FormData();crop.set('file',new File([png],'Preview.png',{type:'image/png'}));crop.set('original_id',original.id);crop.set('crop',JSON.stringify({x:0,y:0,width:1,height:1,sourceWidth:1,sourceHeight:1}));const preview=await f.request('/api/photos','POST',crop);assert.equal(preview.status,200);assert.equal(preview.data.original_url,original.url);assert.equal((await f.request(original.url,'DELETE')).status,409);assert.deepEqual((await f.request(original.url)).bytes,png);const metadata=(await f.request(preview.data.url+'/meta')).data;assert.equal(metadata.original_id,original.id);assert.equal(metadata.crop.width,1);
 assert.equal((await f.request(original.url,'GET',undefined,{},new Map())).status,404);
});

test('Shopier label code does not mark shipped; signed fulfillment pulls verified tracking and queues one mail',async()=>{
 const f=await fixture(),p=provider(f);try{await f.add();const id=(await f.order()).data.orderId,paid=p.settle(id);await f.webhook(paid);await f.drain();f.db.exec("UPDATE shopier_payments SET cleanup_state='done'");
 const shipment={orderId:paid.id,type:'firstShipment',method:'contracted',status:'notShipped',code:'LABEL-123',company:'yurtici'};p.shipments.set(shipment.code,shipment);await shippingMaintenance(f.env);
 let o=f.db.prepare('SELECT * FROM orders WHERE id=?').get(id);assert.equal(o.shipping_code,'LABEL-123');assert.equal(o.status,'paid');assert.equal(o.tracking_number,'');assert.equal(f.db.prepare("SELECT count(*) n FROM order_emails WHERE kind='shipped'").get().n,0);
 Object.assign(shipment,{status:'shipped',trackingNumber:'TRACK-789',trackingUrl:'https://www.yurticikargo.com/tr/online-servisler/gonderi-sorgula?code=789'});paid.fulfillments=[shipment];await f.webhook({id:paid.id},'fulfilled');await f.drain();await f.webhook({id:paid.id},'fulfilled');await f.drain();
 o=f.db.prepare('SELECT * FROM orders WHERE id=?').get(id);assert.equal(o.status,'shipped');assert.equal(o.tracking_number,'TRACK-789');assert.equal(o.shipping_source,'shopier');assert.equal(o.shipping_company,'yurtici');assert.equal(f.db.prepare("SELECT count(*) n FROM order_emails WHERE kind='shipped'").get().n,1);const snapshot=JSON.parse(f.db.prepare("SELECT snapshot FROM order_emails WHERE kind='shipped'").get().snapshot);assert.equal(snapshot.shippingCompany,'yurtici');assert.equal(snapshot.tracking,'TRACK-789');
 await assert.rejects(()=>managementApi(new Request('https://admin.test/api/orders',{method:'PATCH',body:JSON.stringify({id,status:'shipped',tracking_number:'MANUAL'})}),f.env,{email:'admin@test.com'}),e=>e.status===409);
 }finally{p.restore();}
});
test('shipping cron recovers missed fulfillment webhook after payment product cleanup; never trusts mismatched orders or return labels',async()=>{
 const f=await fixture(),p=provider(f);try{await f.add();const id=(await f.order()).data.orderId,paid=p.settle(id);await f.webhook(paid);await f.drain();f.db.exec("UPDATE shopier_payments SET cleanup_state='done'");const shipment={orderId:paid.id,type:'returnShipment',status:'shipped',code:'RETURN',trackingNumber:'RETURN-1',company:'mng'};paid.fulfillments=[shipment];await shippingMaintenance(f.env);assert.equal(f.db.prepare('SELECT status FROM orders').get().status,'paid');
 shipment.type='firstShipment';shipment.code='FIRST';shipment.trackingNumber='REAL-2';shipment.trackingUrl='https://attacker.invalid/collect';paid.totals.total='1.00';f.db.exec('UPDATE shopier_shipping_sync SET next_at=0');await shippingMaintenance(f.env);assert.equal(f.db.prepare('SELECT status FROM orders').get().status,'paid');
 paid.totals.total='489.00';f.db.exec('UPDATE shopier_shipping_sync SET next_at=0');await shippingMaintenance(f.env);const o=f.db.prepare('SELECT * FROM orders').get();assert.equal(o.status,'shipped');assert.equal(o.tracking_number,'REAL-2');assert.equal(o.tracking_url,'');assert.equal(f.db.prepare("SELECT count(*) n FROM order_emails WHERE kind='shipped'").get().n,1);
 shipment.status='notShipped';shipment.trackingNumber='';f.db.exec('UPDATE shopier_shipping_sync SET next_at=0');await shippingMaintenance(f.env);assert.equal(f.db.prepare('SELECT tracking_number FROM orders').get().tracking_number,'REAL-2');
 }finally{p.restore();}
});
test('multiple first-shipment labels are held for review and canceled orders never enter shipping',async()=>{
 const f=await fixture(),p=provider(f);try{await f.add();const id=(await f.order()).data.orderId,paid=p.settle(id);await f.webhook(paid);await f.drain();paid.fulfillments=['A','B'].map(code=>({orderId:paid.id,type:'firstShipment',status:'shipped',code,trackingNumber:code}));await shippingMaintenance(f.env);assert.equal(f.db.prepare('SELECT status FROM orders').get().status,'paid');assert.match(f.db.prepare('SELECT last_error FROM shopier_shipping_sync').get().last_error,/Birden fazla/);assert.equal(f.db.prepare("SELECT count(*) n FROM order_emails WHERE kind='shipped'").get().n,0);
 f.db.exec("UPDATE orders SET status='cancelled',payment_state='refunded'; UPDATE shopier_shipping_sync SET next_at=0");await shippingMaintenance(f.env);assert.equal(f.db.prepare('SELECT status FROM orders').get().status,'cancelled');
 }finally{p.restore();}
});

test('Meta Purchase follows verified paid webhook once, excludes invalid payment and private customization',async()=>{
 const f=await fixture(),p=provider(f),shopierFetch=globalThis.fetch,events=[];f.env.META_CAPI_ENABLED='1';f.env.META_CAPI_TOKEN='test-meta-token';
 globalThis.fetch=async(url,options)=>{if(new URL(url).hostname!=='graph.facebook.com')return shopierFetch(url,options);events.push(JSON.parse(options.body));assert.equal(options.headers.Authorization,'Bearer test-meta-token');return Response.json({events_received:1});};
 try{
  await f.add({text:'PRIVATE COVER TEXT'});const result=await f.request('/api/checkout','POST',{...f.customer,meta:{consent:true,version:'meta-purchase-v1',fbp:'fb.1.1797170000000.123456'}},{'Idempotency-Key':'meta-purchase','User-Agent':'Meta payment test browser'});assert.equal(result.status,200);const id=result.data.orderId;
  const good=p.settle(id);p.paid.set(good.id,{...good,currency:'USD'});await f.webhook({...good,attempt:1});await f.drain();assert.equal(events.length,0);assert.equal(f.db.prepare('SELECT count(*) n FROM meta_purchase_events').get().n,0);
  p.paid.set(good.id,good);await f.webhook({...good,attempt:2});await f.drain();await f.webhook({...good,attempt:3});await f.drain();await processMetaPurchases(f.env);
  assert.equal(events.length,1);const e=events[0].data[0];assert.equal(e.event_name,'Purchase');assert.equal(e.event_id,'purchase:'+id);assert.equal(e.custom_data.currency,'TRY');assert.equal(e.custom_data.value,489);assert.equal(e.custom_data.contents[0].id,'p1');assert.equal(e.custom_data.contents[0].quantity,1);assert.equal(e.user_data.fbp,'fb.1.1797170000000.123456');assert.match(e.user_data.external_id[0],/^[a-f0-9]{64}$/);assert.equal(e.user_data.client_user_agent,'Meta payment test browser');assert.doesNotMatch(JSON.stringify(e),/PRIVATE|photo-payment|Karapınar|054099/);assert.equal(f.db.prepare('SELECT state FROM meta_purchase_events').get().state,'sent');
 }finally{p.restore();}
});

test('Meta retry keeps paid order valid and the same event ID; consent withdrawal prevents further sends',async()=>{
 const f=await fixture(),p=provider(f),shopierFetch=globalThis.fetch,events=[];f.env.META_CAPI_ENABLED='1';f.env.META_CAPI_TOKEN='test-meta-token';let outage=true;
 globalThis.fetch=async(url,options)=>{if(new URL(url).hostname!=='graph.facebook.com')return shopierFetch(url,options);events.push(JSON.parse(options.body));return outage?Response.json({error:{code:2,message:'token must never be logged'}},{status:500}):Response.json({events_received:1});};
 try{
  await f.add();const result=await f.request('/api/checkout','POST',{...f.customer,meta:{consent:true,version:'meta-purchase-v1'}},{'Idempotency-Key':'meta-retry','User-Agent':'Meta payment test browser'});const id=result.data.orderId;await f.webhook(p.settle(id));await f.drain();assert.equal(f.db.prepare('SELECT status FROM orders').get().status,'paid');assert.equal(f.db.prepare('SELECT state FROM meta_purchase_events').get().state,'pending');assert.doesNotMatch(f.db.prepare('SELECT last_error FROM meta_purchase_events').get().last_error,/token/);
  outage=false;await Promise.all([processMetaPurchases(f.env,{time:Math.floor(Date.now()/1000)+120}),processMetaPurchases(f.env,{time:Math.floor(Date.now()/1000)+120})]);assert.equal(events.length,2);assert.deepEqual(events[0],events[1]);assert.equal(f.db.prepare('SELECT state FROM meta_purchase_events').get().state,'sent');
  f.db.prepare("UPDATE meta_purchase_events SET state='pending',next_at=0").run();await revokeMetaMarketing(f.env,f.user.id);await processMetaPurchases(f.env);assert.equal(events.length,2);assert.equal(f.db.prepare('SELECT state FROM meta_purchase_events').get().state,'skipped');
 }finally{p.restore();}
});

test('paid order without explicit Meta marketing permission never queues a Purchase',async()=>{const f=await fixture(),p=provider(f);try{await f.add();const id=(await f.order('no-meta')).data.orderId;await f.webhook(p.settle(id));await f.drain();assert.equal(f.db.prepare('SELECT status FROM orders').get().status,'paid');assert.equal(f.db.prepare('SELECT count(*) n FROM meta_purchase_events').get().n,0);}finally{p.restore();}});
