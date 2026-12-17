import {fail,text} from './domain.mjs';
import {saveProduct,withProductGalleries} from './product-gallery.mjs';

export async function importProduct(env,user,body){
 const key=text(body.import_key,36);if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(key))fail('İçe aktarma kimliği geçersiz.');
 const input=body.product;if(!input||typeof input!=='object'||Array.isArray(input))fail('Ürün bilgileri geçersiz.');
 if(typeof input.active!=='boolean')fail('Yayın durumu açıkça seçilmeli.');
 const product={id:key,slug:input.slug,title:input.title,category:input.category,product_type:input.product_type,price:input.price,stock:input.stock,active:input.active,description:input.description||'',images:input.images};
 if(!['book','photo','letter','general'].includes(product.product_type)||!product.slug||!Array.isArray(product.images))fail('Ürün kodu, türü ve görselleri gerekli.');
 const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(product)))),x=>x.toString(16).padStart(2,'0')).join('');
 async function replay(){const imported=await env.DB.prepare('SELECT * FROM product_imports WHERE import_key=?').bind(key).first();if(!imported)return null;if(imported.fingerprint!==fingerprint)fail('Bu içe aktarma kimliği farklı bir ürün için kullanılmış.',409);const saved=await env.DB.prepare('SELECT * FROM products WHERE id=? AND deleted_at IS NULL').bind(imported.product_id).first();if(!saved)fail('İçe aktarılan ürün silinmiş. Yeni CSV yüklemesi başlatın.',409);return {ok:true,id:saved.id,alreadyImported:true,product:(await withProductGalleries(env,[saved]))[0]};}
 const existing=await replay();if(existing)return existing;
 try{return await saveProduct(env,user,product,{createOnly:true,importRecord:{key,fingerprint}});}catch(e){const completed=await replay();if(completed)return completed;throw e;}
}
