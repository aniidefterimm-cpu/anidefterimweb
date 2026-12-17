import {fail} from './domain.mjs';
export const catalogOrigin='https://aniidefterim.com';
const max=8*1024*1024;
export async function uploadProductImage(req,env){
  const type=(req.headers.get('content-type')||'').split(';')[0];
  if(!['image/jpeg','image/png','image/webp'].includes(type))fail('JPG, PNG veya WebP dosyası seçin.',415);
  if(Number(req.headers.get('content-length'))>max)fail('Görsel en fazla 8 MB olabilir.',413);
  const reader=req.body?.getReader();if(!reader)fail('Görsel dosyası gerekli.');
  const chunks=[];let size=0;
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();fail('Görsel en fazla 8 MB olabilir.',413);}chunks.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  const starts=(...v)=>v.every((b,i)=>bytes[i]===b);
  const valid=type==='image/jpeg'?starts(255,216,255):type==='image/png'?starts(137,80,78,71,13,10,26,10):starts(82,73,70,70)&&[87,69,66,80].every((b,i)=>bytes[i+8]===b);
  if(size<12||!valid)fail('Dosya içeriği görsel türüyle eşleşmiyor.');
  const id=crypto.randomUUID(),key='catalog/'+id;
  await env.PHOTOS.put(key,bytes,{httpMetadata:{contentType:type}});
  try{await env.DB.prepare('INSERT INTO product_images VALUES(?,?,?,?,?)').bind(id,key,type,size,Math.floor(Date.now()/1000)).run();}catch(e){await env.PHOTOS.delete(key);throw e;}
  return {id,url:catalogOrigin+'/media/products/'+id};
}
export async function productImage(req,env,privateRead=false){
  const id=new URL(req.url).pathname.split('/').pop();
  if(!/^[a-f0-9-]{36}$/.test(id))return new Response('Not found',{status:404});
  const image=await env.DB.prepare('SELECT * FROM product_images WHERE id=?').bind(id).first();
  const banner=!privateRead?await env.DB.prepare("SELECT 1 FROM settings WHERE key='storefront' AND ((json_extract(value,'$.config.banner.enabled')=1 AND json_extract(value,'$.config.banner.image')=?) OR EXISTS(SELECT 1 FROM json_each(settings.value,'$.config.extraBanners') b WHERE json_extract(b.value,'$.enabled')=1 AND json_extract(b.value,'$.image')=?))").bind(catalogOrigin+'/media/products/'+id,catalogOrigin+'/media/products/'+id).first():null;
  if(!image||(!privateRead&&!banner&&!await env.DB.prepare('SELECT p.id FROM products p WHERE p.active=1 AND (p.image=? OR EXISTS (SELECT 1 FROM product_gallery g WHERE g.product_id=p.id AND g.url=?)) LIMIT 1').bind(catalogOrigin+'/media/products/'+id,catalogOrigin+'/media/products/'+id).first()))return new Response('Not found',{status:404});
  const file=await env.PHOTOS.get(image.object_key);if(!file)return new Response('Not found',{status:404});
  return new Response(req.method==='HEAD'?null:file.body,{headers:{'Content-Type':image.content_type,'Content-Length':String(image.size),'X-Content-Type-Options':'nosniff','Cache-Control':privateRead?'private, no-store':'public, max-age=3600','Content-Disposition':'inline'}});
}
