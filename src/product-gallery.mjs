import {productKind} from './product-kind.mjs';
import {validateProductOptions,productOptionConfig} from './product-options.mjs';
import {fail,text} from './domain.mjs';
import {catalogOrigin} from './product-images.mjs';
export const maxProductImages=12;

export async function withProductGalleries(env,products){
  if(!products.length)return [];
  const rows=(await env.DB.prepare('SELECT product_id,url FROM product_gallery ORDER BY product_id,position').all()).results;
  const groups=new Map();for(const row of rows){if(!groups.has(row.product_id))groups.set(row.product_id,[]);groups.get(row.product_id).push(row.url);}
  return products.map(p=>{const gallery=groups.get(p.id)||[];return {...p,options:productOptionConfig(p),images:[...new Set([p.image,...gallery].filter(Boolean))]};});
}

function imageURL(value){
  const url=text(value,2048);if(url.startsWith('/assets/')&&!url.includes('..')&&!url.includes('\\'))return url;
  let parsed;try{parsed=new URL(url);}catch{fail('Ürün görseli için geçerli bir HTTPS adresi kullanın.');}
  if(parsed.protocol!=='https:'||parsed.username||parsed.password)fail('Ürün görseli için geçerli bir HTTPS adresi kullanın.');
  return url;
}
export async function saveProduct(env,user,b,mode={}){
  const id=text(b.id||crypto.randomUUID(),60),title=text(b.title,200),category=text(b.category,60),description=text(b.description||'',5000,false),price=Number(b.price),stock=Number(b.stock);
  if(!Number.isInteger(price)||price<1||price>100000000)fail('Satış fiyatı 0,01–1.000.000 TL arasında olmalı.');
  if(!Number.isInteger(stock)||stock<0||stock>100000)fail('Stok adedi 0–100.000 arasında tam sayı olmalı.');
  const previous=await env.DB.prepare('SELECT * FROM products WHERE id=?').bind(id).first();
  if(mode.createOnly&&previous)fail('Bu içe aktarma kimliği zaten bir üründe kullanılıyor.',409);
  if(previous?.deleted_at!=null)fail('Bu ürün silinmiş. Düzenlemeleri yeni bir ürün olarak kaydedin.',409);
  const slug=text(b.slug||id,150);if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))fail('Ürün kodunda yalnız küçük harf, rakam ve aralarda tire kullanın.');
  const conflict=await env.DB.prepare('SELECT id FROM products WHERE slug=? AND id<>?').bind(slug,id).first();
  if(conflict)fail('Bu ürün kodu başka bir üründe kullanılıyor. Ürün kodunu değiştirin; yazdığınız bilgiler korunuyor.',409);
  let images;
  if(b.images!==undefined){if(!Array.isArray(b.images)||b.images.length>maxProductImages)fail('Bir ürüne en fazla 12 görsel ekleyebilirsiniz.');images=[...new Set(b.images.map(imageURL))];}
  else if(b.image!==undefined){images=b.image?[imageURL(b.image)]:[];if(previous&&b.image===previous.image){const [p]=await withProductGalleries(env,[previous]);images=p.images;}}
  else images=previous?(await withProductGalleries(env,[previous]))[0].images:[];
  if(!images.length)fail('En az bir ürün fotoğrafı ekleyin.');
  for(const image of images){if(image.startsWith(catalogOrigin+'/media/products/')){const imageId=image.slice((catalogOrigin+'/media/products/').length);if(!/^[a-f0-9-]{36}$/.test(imageId)||!await env.DB.prepare('SELECT id FROM product_images WHERE id=?').bind(imageId).first())fail('Yüklenen görsellerden biri bulunamadı. Görseli yeniden yükleyin.');}}
  let newCategory=false;let categoryRow=await env.DB.prepare('SELECT * FROM categories WHERE name=? AND deleted_at IS NULL').bind(category).first();if(!categoryRow){if(await env.DB.prepare('SELECT category_id FROM category_aliases WHERE alias=? COLLATE NOCASE').bind(category).first())fail('Kategori değişti veya kaldırıldı. Listeyi yenileyip kategori seçin.',409);const categoryId='c_'+crypto.randomUUID();newCategory=true;categoryRow={id:categoryId,original_name:category};}
  const product_type=b.product_type??previous?.product_type??productKind(previous||{category:categoryRow.original_name});if(!['book','photo','letter','general'].includes(product_type))fail('Ürün türü geçersiz.');const typed={category,product_type};
  const options=b.options===undefined?(previous&&productKind(previous)===product_type?productOptionConfig(previous):productOptionConfig(typed)):validateProductOptions(typed,b.options);
  const statements=[...(newCategory?[env.DB.prepare('INSERT INTO categories(id,name,original_name,position) SELECT ?,?,?,COALESCE(MAX(position),-1)+1 FROM categories').bind(categoryRow.id,category,category)]:[]),env.DB.prepare('INSERT INTO category_change_guards(id,revision) VALUES(?,?)').bind(categoryRow.id,categoryRow.revision||1),env.DB.prepare('INSERT INTO products(id,slug,title,category,price,stock,image,active,description,options,category_id,product_type) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)'+(mode.createOnly?'':' ON CONFLICT(id) DO UPDATE SET slug=excluded.slug,title=excluded.title,category=excluded.category,price=excluded.price,stock=excluded.stock,image=excluded.image,active=excluded.active,description=excluded.description,options=excluded.options,category_id=excluded.category_id,product_type=excluded.product_type')).bind(id,slug,title,category,price,stock,images[0],b.active===false?0:1,description,JSON.stringify(options),categoryRow.id,product_type),env.DB.prepare('DELETE FROM product_gallery WHERE product_id=?').bind(id),...images.map((url,position)=>env.DB.prepare('INSERT INTO product_gallery(product_id,position,url) VALUES(?,?,?)').bind(id,position,url)),...(mode.importRecord?[env.DB.prepare('INSERT INTO product_imports(import_key,product_id,fingerprint,created_at) VALUES(?,?,?,?)').bind(mode.importRecord.key,id,mode.importRecord.fingerprint,Math.floor(Date.now()/1000))]:[]),env.DB.prepare('INSERT INTO audit_log VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),'cloudflare:'+user.email,mode.createOnly?'product.import':'product.update',id,Math.floor(Date.now()/1000))];
  try{await env.DB.batch(statements);}catch(e){if(String(e).includes('last_workshop_product'))fail('Atölyenin son aktif ürünü kapatılamaz veya türü değiştirilemez. Önce aynı türde yeni bir ürünü yayına açın.',409);if(/category_changed|UNIQUE.*categories/i.test(String(e)))fail('Kategori değişti veya bu ad kullanılıyor. Yenileyip tekrar deneyin.',409);if(/UNIQUE.*products\.slug/i.test(String(e)))fail('Bu ürün kodu başka bir üründe kullanılıyor. Farklı bir kod girin.',409);throw e;}
  return {ok:true,id,product:{id,slug,title,category,price,stock,image:images[0],images,active:b.active===false?0:1,description,options,category_id:categoryRow.id,product_type}};
}
