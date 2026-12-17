import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../src/worker.mjs';
import {managementApi} from '../src/admin-worker.mjs';
import {workshopDefaults,workshopPrice,validateWorkshopScope} from '../src/workshop-pricing.mjs';
import {unitPrice} from '../src/domain.mjs';
import {readWorkshopPricing,writeWorkshopPricing} from '../src/pricing-store.mjs';
const user={email:'owner@example.test'};
function fixture(){
 const db=new DatabaseSync(':memory:');for(const f of fs.readdirSync('migrations').sort())db.exec(fs.readFileSync('migrations/'+f,'utf8'));
 const prepare=sql=>({args:[],bind(...args){this.args=args;return this;},async first(){return db.prepare(sql).get(...this.args)||null;},async all(){return {results:db.prepare(sql).all(...this.args)};},async run(){return {meta:db.prepare(sql).run(...this.args)};}});
 return {db,DB:{prepare,async batch(statements){db.exec('BEGIN');try{const results=[];for(const s of statements)results.push(await s.run());db.exec('COMMIT');return results;}catch(e){db.exec('ROLLBACK');throw e;}}},APP_ORIGIN:'https://example.test'};
}
function browser(env){const jar=new Map();return {jar,async request(path,method='GET',body){const response=await worker.fetch(new Request('https://example.test'+path,{method,headers:{Origin:'https://example.test',Cookie:[...jar].map(([k,v])=>k+'='+v).join('; '),'CF-Connecting-IP':'127.0.0.250',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined}),env,{waitUntil(){}});for(const cookie of response.headers.getSetCookie()){const [k,v]=cookie.split(';')[0].split('=');jar.set(k,v);}return {status:response.status,data:await response.json()};}};}

test('stored workshop rates persist, audit changes and reject stale updates without overwriting another scope',async()=>{
 const env=fixture(),initial=await readWorkshopPricing(env);assert.equal(initial.revision,0);assert.deepEqual(initial.config,workshopDefaults);
 const photo=structuredClone(initial.config.photo);photo.size['10x15 cm']=1000;photo.packages['10x15 cm']['15']=12000;
 const saved=await writeWorkshopPricing(env,user,{scope:'photo',revision:0,prices:photo});assert.equal(saved.revision,1);
 assert.equal((await readWorkshopPricing(env)).config.photo.size['10x15 cm'],1000);
 await assert.rejects(()=>writeWorkshopPricing(env,user,{scope:'letter',revision:0,prices:initial.config.letter}),e=>e.status===409);
 const letter=structuredClone(initial.config.letter);letter.extras.photo=900;
 await writeWorkshopPricing(env,user,{scope:'letter',revision:1,prices:letter});const current=await readWorkshopPricing(env);
 assert.equal(current.revision,2);assert.equal(current.config.photo.size['10x15 cm'],1000);assert.equal(current.config.letter.extras.photo,900);
 assert.equal(env.db.prepare('SELECT COUNT(*) count FROM audit_log').get().count,2);
});
test('photo package overrides, all photo choices and all letter choices use the same calculation as the server',()=>{
 const config=structuredClone(workshopDefaults),photo=config.photo;
 photo.size['10x15 cm']=1000;photo.packages['10x15 cm']['15']=12000;photo.finish.Parlak=200;photo.border.Polaroid=300;photo.filter.Sepia=50;photo.extras.caption=100;
 const p={price:16500,category:'Fotoğraf Baskısı'},c={size:'10x15 cm',print_count:15,finish:'Parlak',border:'Polaroid',filter:'Sepia',caption:'Anı'};
 assert.equal(workshopPrice(p,c,config),21750);assert.equal(unitPrice(p,c,config),21750);assert.equal(workshopPrice(p,{...c,print_count:16},config),26400);
 const l=config.letter;l.paper.Botanik=900;l.font.Daktilo=1200;l.font_size[16]=250;l.envelope['Bordo Şarap']=300;l.seal.Monogram=500;l.wax['İnci Sedef']=600;l.extras={flowers:800,opener:400,photo:700};
 const product={price:34000,category:'Mektup Atölyesi'},choices={paper:'Botanik',font:'Daktilo',font_size:16,envelope:'Bordo Şarap',seal:'Monogram',monogram:'AB',wax:'İnci Sedef',flowers:true,opener:true,photos:['p']};
 assert.equal(unitPrice(product,choices,config),39650);assert.equal(workshopPrice(product,choices,config),39650);
 assert.equal(workshopPrice(p,{size:'13x18 cm'},config),16500);
});
test('pricing validation rejects missing, extra, fractional, negative and invalid zero amounts',()=>{
 for(const change of [p=>delete p.finish.Mat,p=>p.extras.bad=10,p=>p.size.A3=-1,p=>p.size.A3=0,p=>p.size.A3=1.5,p=>p.packages.A3[15]=0,p=>p.filter.Sepia='50']){const photo=structuredClone(workshopDefaults.photo);change(photo);assert.throws(()=>validateWorkshopScope('photo',photo),e=>e.status===400);}
 assert.doesNotThrow(()=>validateWorkshopScope('photo',workshopDefaults.photo));
});
test('public pricing matches saved admin rates and existing carts reprice without changing placed order totals',async()=>{
 const env=fixture(),b=browser(env);env.db.exec("UPDATE products SET stock=10 WHERE id='p3'");
 const c={letter:'Mektubum',recipient:'Deniz',paper:'Botanik',font:'Daktilo',flowers:true};
 assert.equal((await b.request('/api/cart/items','POST',{product_id:'p3',quantity:2,customization:c,price:1})).status,200);
 assert.equal((await b.request('/api/cart')).data.totals.subtotal,80000);
 env.db.exec("INSERT INTO orders(id,cart_id,status,subtotal,discount,shipping,total,customer,idempotency_key,created_at,expires_at) VALUES('placed','cart','paid',40000,0,0,40000,'{}','placed',1,9999999999)");
 const letter=structuredClone(workshopDefaults.letter);letter.paper.Botanik=5000;letter.font.Daktilo=2000;letter.extras.flowers=10000;
 const admin=await managementApi(new Request('https://yonetim.aniidefterim.com/api/pricing',{method:'POST',body:JSON.stringify({scope:'letter',revision:0,prices:letter})}),env,user);assert.equal(admin.status,200);
 const catalog=(await b.request('/api/products')).data;assert.equal(catalog.pricing.letter.extras.flowers,10000);assert.equal(catalog.pricingRevision,1);assert.ok(!('updatedBy' in catalog));
 const cart=(await b.request('/api/cart')).data;assert.equal(cart.items[0].unit_price,51000);assert.equal(cart.totals.subtotal,102000);assert.equal(cart.items[0].unit_price,workshopPrice(cart.items[0],cart.items[0].customization,catalog.pricing));
 assert.equal(env.db.prepare("SELECT total FROM orders WHERE id='placed'").get().total,40000);
});
