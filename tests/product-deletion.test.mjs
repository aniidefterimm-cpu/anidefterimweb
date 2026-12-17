import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {deleteProduct} from '../src/product-deletion.mjs';
import {saveProduct} from '../src/product-gallery.mjs';
import management,{managementApi} from '../src/admin-worker.mjs';
import storefront from '../src/worker.mjs';
const owner={email:'owner@example.test'},body={id:'p1',title:'Klasik Bej Keten Hatıra Defteri (İsim Baskılı)'};
function fixture(){
 const db=new DatabaseSync(':memory:');for(const file of fs.readdirSync('migrations').sort())db.exec(fs.readFileSync('migrations/'+file,'utf8'));
 const prepare=sql=>({args:[],bind(...args){this.args=args;return this;},async first(){return db.prepare(sql).get(...this.args)||null;},async all(){return {results:db.prepare(sql).all(...this.args)};},async run(){return {meta:db.prepare(sql).run(...this.args)};}});
 return {db,DB:{prepare,async batch(statements){db.exec('BEGIN');try{const results=[];for(const s of statements)results.push(await s.run());db.exec('COMMIT');return results;}catch(e){db.exec('ROLLBACK');throw e;}}}};
}
test('deletion removes catalog and management listings and metrics, preserving historical orders',async()=>{
 const env=fixture();env.db.exec("UPDATE products SET stock=4 WHERE id='p1';INSERT INTO carts VALUES('test-cart',NULL,0);INSERT INTO orders(id,cart_id,status,subtotal,discount,shipping,total,customer,idempotency_key,created_at,expires_at) VALUES('history','test-cart','paid',36000,0,0,36000,'{}','local-history',1,2);INSERT INTO order_items VALUES('old-item','history','p1','Historical title',1,36000,'{}');");
 const before=env.db.prepare("SELECT * FROM order_items WHERE id='old-item'").get();
 const response=await managementApi(new Request('https://management.test/api/products',{method:'DELETE',body:JSON.stringify(body)}),env,owner);assert.equal(response.status,200);assert.equal((await response.json()).id,'p1');
 assert.equal(env.db.prepare("SELECT active FROM products WHERE id='p1'").get().active,0);
 assert.deepEqual(env.db.prepare("SELECT * FROM order_items WHERE id='old-item'").get(),before);
 assert.ok(env.db.prepare("SELECT count(*) n FROM product_gallery WHERE product_id='p1'").get().n>0);
 const publicData=await (await storefront.fetch(new Request('https://storefront.test/api/products'),env,{waitUntil(){}})).json();assert.ok(!publicData.products.some(p=>p.id==='p1'));
 const overview=await (await managementApi(new Request('https://management.test/api/overview'),env,owner)).json();assert.ok(!overview.products.some(p=>p.id==='p1'));
 const dashboard=await (await managementApi(new Request('https://management.test/api/dashboard'),env,owner)).json();assert.equal(dashboard.stock.products,7);
 assert.equal(env.db.prepare("SELECT actor FROM audit_log WHERE action='product.delete'").get().actor,'cloudflare:owner@example.test');
});
test('deletion is idempotent and stale confirmation does not delete a renamed product',async()=>{
 const env=fixture();await assert.rejects(()=>deleteProduct(env,owner,{...body,title:'Old title'}),e=>e.status===409);
 assert.equal(env.db.prepare("SELECT deleted_at FROM products WHERE id='p1'").get().deleted_at,null);
 await deleteProduct(env,owner,body);assert.equal((await deleteProduct(env,owner,body)).alreadyDeleted,true);
 assert.equal(env.db.prepare("SELECT COUNT(*) n FROM audit_log WHERE action='product.delete'").get().n,1);
 await assert.rejects(()=>deleteProduct(env,owner,{id:'missing',title:'Missing'}),e=>e.status===404);
});
test('audit failure rolls back deletion and the old editor cannot republish deleted products',async()=>{
 const env=fixture();const p=env.db.prepare("SELECT * FROM products WHERE id='p1'").get();
 env.db.exec("CREATE TRIGGER reject_delete_audit BEFORE INSERT ON audit_log WHEN NEW.action='product.delete' BEGIN SELECT RAISE(ABORT,'audit failure'); END;");
 await assert.rejects(()=>deleteProduct(env,owner,body),/audit failure/);assert.equal(env.db.prepare("SELECT active FROM products WHERE id='p1'").get().active,1);
 env.db.exec('DROP TRIGGER reject_delete_audit');await deleteProduct(env,owner,body);
 await assert.rejects(()=>saveProduct(env,owner,{...p,active:true}),e=>e.status===409);
 assert.throws(()=>env.db.exec("UPDATE products SET active=1 WHERE id='p1'"),/product_deleted/);
 assert.throws(()=>env.db.exec("UPDATE products SET deleted_at=NULL WHERE id='p1'"),/product_deleted/);
});
test('last live photo or letter workshop cannot be deleted, disabled or retyped, including atomic multiple updates',async()=>{
 const env=fixture();
 await assert.rejects(()=>env.DB.batch([env.DB.prepare("UPDATE products SET active=0 WHERE id='p2'"),env.DB.prepare("UPDATE products SET active=0 WHERE id='p7'")]),/last_workshop_product/);
 assert.equal(env.db.prepare("SELECT count(*) n FROM products WHERE product_type='photo' AND active=1").get().n,2);
 const p2=env.db.prepare("SELECT * FROM products WHERE id='p2'").get();await deleteProduct(env,owner,{id:p2.id,title:p2.title});
 const p7=env.db.prepare("SELECT * FROM products WHERE id='p7'").get(),letter=env.db.prepare("SELECT * FROM products WHERE id='p3'").get();
 for(const p of [p7,letter]){
  await assert.rejects(()=>deleteProduct(env,owner,{id:p.id,title:p.title}),e=>e.status===409&&/son aktif/.test(e.message));
  await assert.rejects(()=>saveProduct(env,owner,{...p,options:undefined,active:false}),e=>e.status===409&&/son aktif/.test(e.message));
  await assert.rejects(()=>saveProduct(env,owner,{...p,options:undefined,product_type:'general'}),e=>e.status===409&&/son aktif/.test(e.message));
 }
 assert.equal(env.db.prepare("SELECT count(*) n FROM audit_log WHERE action='product.delete'").get().n,1);
});

test('deletion stays behind Cloudflare Access and cannot be invoked on the customer host',async()=>{
 const env=fixture();const denied=await management.fetch(new Request('https://management.test/api/products',{method:'DELETE',body:JSON.stringify(body)}),{...env,ADMIN_HOST:'management.test'});assert.equal(denied.status,403);
 const customer=await storefront.fetch(new Request('https://storefront.test/api/products',{method:'DELETE',headers:{Origin:'https://storefront.test'},body:JSON.stringify(body)}),env,{waitUntil(){}});assert.equal(customer.status,404);
 assert.equal(env.db.prepare("SELECT active FROM products WHERE id='p1'").get().active,1);
});
