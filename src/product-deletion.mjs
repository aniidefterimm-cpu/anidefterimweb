import {fail,text} from './domain.mjs';

// Retain order references, gallery assets and product IDs for historical orders.
export async function deleteProduct(env,user,body){
 const id=text(body.id,60),title=text(body.title,200);
 const product=await env.DB.prepare('SELECT id,title,deleted_at FROM products WHERE id=?').bind(id).first();
 if(!product)fail('Ürün bulunamadı.',404);
 if(product.deleted_at!==null&&product.deleted_at!==undefined)return {ok:true,id,alreadyDeleted:true};
 if(product.title!==title)fail('Ürün bilgileri değişti. Listeyi yenileyip silme işlemini tekrar onaylayın.',409);
 const deletedAt=Math.floor(Date.now()/1000);
 let result;try{result=await env.DB.batch([
  env.DB.prepare('UPDATE products SET active=0,deleted_at=? WHERE id=? AND deleted_at IS NULL AND title=?').bind(deletedAt,id,title),
  env.DB.prepare('INSERT INTO audit_log(id,actor,action,target,created_at) SELECT ?,?,?,?,? WHERE changes()=1').bind(crypto.randomUUID(),'cloudflare:'+user.email,'product.delete',id,deletedAt)
 ]);}catch(e){if(String(e).includes('last_workshop_product'))fail('Atölyenin son aktif ürünü silinemez. Önce aynı türde yeni bir ürünü yayına açın.',409);throw e;}
 if(result[0].meta.changes!==1){
  const current=await env.DB.prepare('SELECT deleted_at FROM products WHERE id=?').bind(id).first();
  if(current?.deleted_at!=null)return {ok:true,id,alreadyDeleted:true};
  fail('Ürün bilgileri değişti. Yenileyip tekrar deneyin.',409);
 }
 return {ok:true,id};
}
