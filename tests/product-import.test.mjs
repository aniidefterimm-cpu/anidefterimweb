import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {importProduct} from '../src/product-import.mjs';
import {deleteProduct} from '../src/product-deletion.mjs';
import management,{managementApi} from '../src/admin-worker.mjs';
import storefront from '../src/worker.mjs';
const owner={email:'owner@example.test'};
function fixture(){const db=new DatabaseSync(':memory:');for(const f of fs.readdirSync('migrations').sort())db.exec(fs.readFileSync('migrations/'+f,'utf8'));const prepare=sql=>({args:[],bind(...args){this.args=args;return this;},async first(){return db.prepare(sql).get(...this.args)||null;},async all(){return {results:db.prepare(sql).all(...this.args)};},async run(){return {meta:db.prepare(sql).run(...this.args)};}});return {db,DB:{prepare,async batch(statements){db.exec('BEGIN');try{const out=[];for(const s of statements)out.push(await s.run());db.exec('COMMIT');return out;}catch(e){db.exec('ROLLBACK');throw e;}}}};}
const row=()=>({import_key:crypto.randomUUID(),product:{slug:'csv-sticker',title:'CSV Sticker',category:'CSV kategori',product_type:'general',price:35050,stock:4,active:false,description:'Satır 1\nSatır 2',images:['https://example.test/cover.jpg','https://example.test/detail.jpg']}});
test('import endpoint saves a new product with multiple images, ordered cover and an audit record',async()=>{
 const env=fixture(),body=row();const response=await managementApi(new Request('https://management.test/api/products/import',{method:'POST',body:JSON.stringify(body)}),env,owner),saved=await response.json();assert.equal(response.status,200);assert.equal(saved.id,body.import_key);assert.deepEqual(saved.product.images,body.product.images);assert.equal(saved.product.image,body.product.images[0]);assert.equal(saved.product.active,0);assert.equal(saved.product.price,35050);
 assert.equal(env.db.prepare('SELECT action FROM audit_log WHERE target=?').get(saved.id).action,'product.import');assert.equal(env.db.prepare('SELECT COUNT(*) n FROM product_imports').get().n,1);
 const data=await (await storefront.fetch(new Request('https://storefront.test/api/products'),env,{waitUntil(){}})).json();assert.ok(!data.products.some(p=>p.id===saved.id));
});
test('retry after a lost response returns the saved product without duplicate products or gallery entries',async()=>{
 const env=fixture(),body=row();await importProduct(env,owner,body);assert.equal((await importProduct(env,owner,body)).alreadyImported,true);assert.equal(env.db.prepare('SELECT COUNT(*) n FROM products WHERE id=?').get(body.import_key).n,1);assert.equal(env.db.prepare('SELECT COUNT(*) n FROM audit_log WHERE target=?').get(body.import_key).n,1);assert.equal(env.db.prepare('SELECT COUNT(*) n FROM product_gallery WHERE product_id=?').get(body.import_key).n,2);
 await assert.rejects(()=>importProduct(env,owner,{...body,product:{...body.product,price:1}}),e=>e.status===409);
});
test('new import never overwrites an existing code or resurrects a deleted product',async()=>{
 const env=fixture(),body=row();await importProduct(env,owner,body);await assert.rejects(()=>importProduct(env,owner,{...body,import_key:crypto.randomUUID()}),e=>e.status===409);
 await deleteProduct(env,owner,{id:body.import_key,title:body.product.title});await assert.rejects(()=>importProduct(env,owner,body),e=>e.status===409);
 const existing=env.db.prepare("SELECT * FROM products WHERE id='p1'").get();await assert.rejects(()=>importProduct(env,owner,{...row(),product:{...row().product,slug:existing.slug}}),e=>e.status===409);assert.equal(env.db.prepare("SELECT price FROM products WHERE id='p1'").get().price,existing.price);
});
test('invalid imports reject explicitly and audit failure rolls back product, category and import record',async()=>{
 const env=fixture();for(const body of [{...row(),import_key:'invalid'},{...row(),product:{...row().product,active:undefined}},{...row(),product:{...row().product,product_type:'invalid'}},{...row(),product:{...row().product,images:[]}}])await assert.rejects(()=>importProduct(env,owner,body),e=>e.status===400);
 const body=row();env.db.exec("CREATE TRIGGER fail_import_audit BEFORE INSERT ON audit_log WHEN NEW.action='product.import' BEGIN SELECT RAISE(ABORT,'audit unavailable'); END;");await assert.rejects(()=>importProduct(env,owner,body),/audit unavailable/);assert.equal(env.db.prepare('SELECT COUNT(*) n FROM products WHERE id=?').get(body.import_key).n,0);assert.equal(env.db.prepare('SELECT COUNT(*) n FROM product_imports').get().n,0);assert.equal(env.db.prepare("SELECT COUNT(*) n FROM categories WHERE name='CSV kategori'").get().n,0);
});
test('import API and CSV downloads stay protected and customer host has no import endpoint',async()=>{
 const env=fixture();for(const path of ['/api/products/import','/assets/product-import-template.csv','/assets/product-import-example.csv']){const response=await management.fetch(new Request('https://management.test'+path,{...(path.startsWith('/api/')?{method:'POST',body:JSON.stringify(row())}:{})}),{...env,ADMIN_HOST:'management.test'});assert.equal(response.status,403);}
 const response=await storefront.fetch(new Request('https://storefront.test/api/products/import',{method:'POST',headers:{Origin:'https://storefront.test'},body:JSON.stringify(row())}),env,{waitUntil(){}});assert.equal(response.status,404);
});
