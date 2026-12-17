import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {managementApi} from '../src/admin-worker.mjs';
import {saveProduct} from '../src/product-gallery.mjs';
import {uploadProductImage,productImage} from '../src/product-images.mjs';
import storefront from '../src/worker.mjs';

const owner={email:'owner@example.test'},png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWZ0AAAAASUVORK5CYII=','base64');
function fixture(){
 const db=new DatabaseSync(':memory:');for(const file of fs.readdirSync('migrations').sort())db.exec(fs.readFileSync('migrations/'+file,'utf8'));
 const prepare=sql=>({args:[],bind(...args){this.args=args;return this;},async first(){return db.prepare(sql).get(...this.args)||null;},async all(){return {results:db.prepare(sql).all(...this.args)};},async run(){return {meta:db.prepare(sql).run(...this.args)};}});
 const objects=new Map();return {db,DB:{prepare,async batch(statements){db.exec('BEGIN');try{const result=[];for(const statement of statements)result.push(await statement.run());db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}},PHOTOS:{async put(k,b){objects.set(k,b);},async get(k){return objects.has(k)?{body:objects.get(k)}:null;},async delete(k){objects.delete(k);}}};
}
const upload=env=>uploadProductImage(new Request('https://yonetim.aniidefterim.com/api/product-images',{method:'POST',headers:{'Content-Type':'image/png'},body:png}),env);
const fields={id:'new-product',slug:'yeni-urun',title:'Özel Anı Defteri',category:'Anı Defteri',description:'Türkçe ürün açıklaması',price:35050,stock:4,active:true};

test('multiple photos save atomically with a cover and appear in the actual public product response',async()=>{
 const env=fixture(),a=await upload(env),b=await upload(env);
 const response=await managementApi(new Request('https://yonetim.aniidefterim.com/api/products',{method:'POST',body:JSON.stringify({...fields,images:[a.url,b.url]})}),env,owner);const saved=await response.json();
 assert.equal(saved.ok,true);assert.equal(saved.product.image,a.url);assert.deepEqual(saved.product.images,[a.url,b.url]);
 const published=await storefront.fetch(new Request('https://aniidefterim.com/api/products'),env,{waitUntil(){}}),data=await published.json();assert.deepEqual(data.products.find(p=>p.id===fields.id).images,[a.url,b.url]);
 assert.equal((await productImage(new Request(b.url),env)).status,200);
 const retry=await saveProduct(env,owner,{...fields,images:[b.url,a.url]});assert.equal(retry.product.image,b.url);assert.deepEqual(retry.product.images,[b.url,a.url]);assert.equal(env.db.prepare('SELECT count(*) n FROM products WHERE id=?').get(fields.id).n,1);
 await saveProduct(env,owner,{...fields,images:[b.url]});assert.equal((await productImage(new Request(a.url),env)).status,404);assert.equal((await productImage(new Request(b.url),env)).status,200);
 await saveProduct(env,owner,{...fields,images:[b.url],active:false});assert.equal((await productImage(new Request(b.url),env)).status,404);
});
test('duplicate codes and invalid galleries return actionable errors without changing the saved product',async()=>{
 const env=fixture(),image=await upload(env);await saveProduct(env,owner,{...fields,images:[image.url]});
 await assert.rejects(()=>saveProduct(env,owner,{...fields,id:'another-product',images:[image.url]}),e=>e.status===409&&e.message.includes('ürün kodu'));
 for(const images of [[],Array(13).fill(image.url),['javascript:alert(1)'],['https://aniidefterim.com/media/products/00000000-0000-0000-0000-000000000000']])await assert.rejects(()=>saveProduct(env,owner,{...fields,images}),e=>e.status===400);
 assert.equal(env.db.prepare('SELECT count(*) n FROM product_gallery WHERE product_id=?').get(fields.id).n,1);assert.equal(env.db.prepare('SELECT image FROM products WHERE id=?').get(fields.id).image,image.url);
});
test('audit or gallery persistence failure rolls back both product fields and photos',async()=>{
 const env=fixture(),a=await upload(env),b=await upload(env);await saveProduct(env,owner,{...fields,images:[a.url]});
 env.db.exec("CREATE TRIGGER reject_product_audit BEFORE INSERT ON audit_log WHEN NEW.action='product.update' BEGIN SELECT RAISE(ABORT,'audit unavailable'); END;");
 await assert.rejects(()=>saveProduct(env,owner,{...fields,title:'Kaybolmaması gereken değişiklik',images:[b.url,a.url]}));
 assert.equal(env.db.prepare('SELECT title FROM products WHERE id=?').get(fields.id).title,fields.title);assert.deepEqual(env.db.prepare('SELECT url FROM product_gallery WHERE product_id=? ORDER BY position').all(fields.id).map(r=>r.url),[a.url]);
});
test('legacy single-image edits preserve the gallery when the cover was not changed',async()=>{
 const env=fixture(),a=await upload(env),b=await upload(env);await saveProduct(env,owner,{...fields,images:[a.url,b.url]});const saved=await saveProduct(env,owner,{...fields,image:a.url});assert.deepEqual(saved.product.images,[a.url,b.url]);
});
