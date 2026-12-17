import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {managementApi} from '../src/admin-worker.mjs';
import {reportRange} from '../src/admin-insights.mjs';
import {recordTelemetry,telemetryRoute} from '../src/telemetry.mjs';
import vm from 'node:vm';
import {workshopDefaults,workshopPrice} from '../src/workshop-pricing.mjs';
import {writeWorkshopPricing,readWorkshopPricing} from '../src/pricing-store.mjs';
const owner={email:'owner@example.test'};
function fixture(){
 const db=new DatabaseSync(':memory:');for(const f of fs.readdirSync('migrations').sort())db.exec(fs.readFileSync('migrations/'+f,'utf8'));
 const DB={prepare(sql){return {args:[],bind(...v){this.args=v;return this;},async first(){return db.prepare(sql).get(...this.args)||null;},async all(){return {results:db.prepare(sql).all(...this.args)};},async run(){return {meta:db.prepare(sql).run(...this.args)};}};}};
 db.prepare('INSERT INTO users VALUES(?,?,?,?,?,?,?)').run('u1','real@example.test','Gerçek Müşteri','private-password','customer','05550000000',1795813200);
 return {db,DB};
}
const call=(env,path,method='GET',body)=>managementApi(new Request('https://yonetim.aniidefterim.com/api'+path,{method,body:body?JSON.stringify(body):undefined}),env,owner).then(r=>r.json());
function order(env,id,status,time,total=10000){env.db.prepare('INSERT INTO orders(id,user_id,cart_id,status,subtotal,discount,shipping,total,customer,idempotency_key,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(id,'u1','cart',status,total,0,0,total,JSON.stringify({name:'Gerçek Müşteri',email:'real@example.test'}),'key-'+id,time,time+86400);}

test('report ranges use Istanbul midnight and reject invalid and unbounded dates',()=>{
 const r=reportRange(new URLSearchParams({from:'2026-11-29',to:'2026-11-29'}));assert.equal(r.start,Date.parse('2026-11-28T21:00:00Z')/1000);assert.equal(r.end-r.start,86400);
 for(const params of [{from:'2026-99-99'},{from:'2026-02-30'},{from:'2026-11-30',to:'2026-11-01'},{from:'2020-01-01',to:'2026-11-29'}])assert.throws(()=>reportRange(new URLSearchParams(params)),e=>e.status===400);
});
test('dashboard reports only verified sales in the requested dates and actual status and stock counts',async()=>{
 const env=fixture(),start=Date.parse('2026-11-28T21:00:00Z')/1000;
 order(env,'paid','paid',start,10000);order(env,'pending','pending',start+1,30000);order(env,'prior','delivered',start-1,9000);order(env,'cancelled','cancelled',start+2,50000);
 const d=await call(env,'/dashboard?from=2026-11-29&to=2026-11-29');assert.equal(d.summary.orders,3);assert.equal(d.summary.revenue,10000);assert.equal(d.summary.paid_orders,1);assert.equal(d.previous.revenue,9000);assert.equal(d.daily[0].day,'2026-11-29');assert.equal(d.stock.products,8);assert.equal(d.stock.empty,8);assert.equal(d.top.length,0);
});
test('orders are searched and paginated beyond the latest 100 records and never expose idempotency keys',async()=>{
 const env=fixture();for(let i=0;i<205;i++)order(env,'o-'+String(i).padStart(3,'0'),'paid',100000+i);
 const first=await call(env,'/orders?page=1&limit=100');assert.equal(first.total,205);assert.equal(first.orders.length,100);assert.equal(first.orders[0].id,'o-204');assert.ok(!('idempotency_key' in first.orders[0]));
 const last=await call(env,'/orders?page=3&limit=100');assert.equal(last.orders.length,5);assert.equal(last.orders.at(-1).id,'o-000');
 const found=await call(env,'/orders?q=o-000');assert.equal(found.total,1);assert.equal(found.orders[0].id,'o-000');
 assert.equal((await call(env,"/orders?q="+encodeURIComponent("' OR 1=1 --"))).total,0);
});
test('customers exclude passwords and sessions and display real order history',async()=>{
 const env=fixture();order(env,'customer-order','delivered',100000,6500);
 const data=await call(env,'/customers?q=real@example');assert.equal(data.total,1);assert.equal(data.customers[0].revenue,6500);assert.equal(data.customers[0].orders,1);assert.doesNotMatch(JSON.stringify(data),/private-password|password|session/);
 const detail=await call(env,'/customer?id=u1');assert.equal(detail.orders[0].id,'customer-order');assert.equal(detail.stats.revenue,6500);
});
test('stock movements cannot go negative and record the actor and reason; order notes persist',async()=>{
 const env=fixture();const added=await call(env,'/stock','POST',{id:'p1',delta:5,reason:'Yeni üretim'});assert.equal(added.stock,5);
 await assert.rejects(()=>call(env,'/stock','POST',{id:'p1',delta:-6,reason:'Çıkış'}),e=>e.status===409);
 await assert.rejects(()=>call(env,'/stock','POST',{id:'p1',delta:1,reason:''}),e=>e.status===400);
 const audit=await call(env,'/audit');assert.equal(audit.total,1);assert.equal(audit.events[0].actor,'cloudflare:owner@example.test');assert.match(audit.events[0].target,/Yeni üretim/);
 order(env,'notes','paid',1000);await call(env,'/order-notes','POST',{id:'notes',note:'Baskı kontrol edildi.'});const data=await call(env,'/order?id=notes');assert.equal(data.order.notes[0].body,'Baskı kontrol edildi.');assert.equal(data.order.notes[0].actor,owner.email);
});
test('telemetry aggregates real response counts and duration without storing identifiers or query strings',async()=>{
 const env=fixture(),time=Date.parse('2026-11-28T22:00:00Z');await recordTelemetry(env,'/api/photos/private-photo-id',200,12,time);await recordTelemetry(env,'/api/photos/another-photo',500,35,time);await recordTelemetry(env,'/api/photos/third',403,7,time);await recordTelemetry(env,'/assets/app.js',200,5,time);
 const rows=env.db.prepare('SELECT * FROM telemetry_daily').all();assert.equal(rows.length,1);assert.equal(rows[0].day,'2026-11-29');assert.equal(rows[0].route,'/api/photos/:id');assert.equal(rows[0].requests,3);assert.equal(rows[0].errors,1);assert.equal(rows[0].client_errors,1);assert.equal(rows[0].duration_ms,54);assert.equal(rows[0].max_ms,35);assert.doesNotMatch(JSON.stringify(rows),/private-photo-id|another-photo/);assert.equal(telemetryRoute('/api/health'),null);
 env.BACKUPS={async get(){return {async json(){return {outcome:'unchanged',checkedAt:'2026-11-29T00:00:00Z',rows:150,files:1,newRows:0,newFiles:0};}};}};
 const d=await call(env,'/system?from=2026-11-29&to=2026-11-29');assert.equal(d.routes[0].requests,3);assert.equal(d.backup.outcome,'unchanged');assert.equal(d.backup.newRows,0);assert.equal(d.since,'2026-11-29');
});

test('all management views render against actual API query results without placeholder metrics',async()=>{
 const env=fixture();order(env,'ui-order','paid',Math.floor(Date.now()/1000),10000);
 for(const page of ['admin','admin-products','admin-orders','admin-print','admin-shipping','admin-inventory','admin-categories','admin-customers','admin-marketing','admin-coupons','admin-reports','admin-telemetry','admin-system','admin-audit','admin-pricing']){
  const nodes=new Map(),node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',value:'',setAttribute(){},classList:{add(){},remove(){}}});return nodes.get(selector);};
  const document={body:{dataset:{page},classList:{add(){},remove(){}}},readyState:'loading',addEventListener(){},querySelector:node,querySelectorAll(){return [];}};
  const context=vm.createContext({structuredClone,document,window:{addEventListener(){}},location:{search:'',href:'https://yonetim.aniidefterim.com/'},matchMedia:()=>({matches:false}),URL,URLSearchParams,Blob,FormData,setTimeout,clearTimeout,console,
   fetch:async(path,options={})=>managementApi(new Request('https://yonetim.aniidefterim.com'+path,options),env,owner),
  });
  vm.runInContext(fs.readFileSync('src/product-kind.mjs','utf8').replace(/^export /gm,'')+'\n'+fs.readFileSync('src/product-options.mjs','utf8').replace(/^import .*;\r?\n/gm,'').replace(/^export /gm,'')+'\n'+fs.readFileSync('src/admin-client.mjs','utf8')+'\n'+fs.readFileSync('src/admin-product-editor.js','utf8')+'\n'+fs.readFileSync('src/admin-coupons.js','utf8')+'\n'+fs.readFileSync('src/admin-categories.js','utf8')+'\n'+fs.readFileSync('src/admin-dashboard.mjs','utf8')+'\n'+fs.readFileSync('src/workshop-pricing.mjs','utf8').replace(/^import .*;\r?\n/gm,'').replace(/^export /gm,'')+'\n'+fs.readFileSync('src/admin-pricing.mjs','utf8'),context);
  await vm.runInContext('render()',context);const html=node('#admin-content').innerHTML;
  assert.ok(html.length>100,page);assert.doesNotMatch(html,/NaN|undefined|Apple Watch|Macbook|Super Admin|18%/,page);
 }
});

test('Mail Club launch registrations are searchable in the protected marketing response without merging newsletters',async()=>{
 const env=fixture();env.db.prepare('INSERT INTO mail_club_waitlist VALUES(?,?,?)').run('club@example.test',123,'mail-club-launch-v1');env.db.prepare('INSERT INTO newsletter VALUES(?,?)').run('news@example.test',124);
 const data=await call(env,'/marketing');assert.equal(data.clubTotal,1);assert.equal(data.clubSubscribers[0].email,'club@example.test');assert.equal(data.subscribers[0].email,'news@example.test');
 const filtered=await call(env,'/marketing?q=club');assert.equal(filtered.total,0);assert.equal(filtered.clubTotal,1);assert.equal(filtered.clubSubscribers.length,1);
});
