import {fail,text} from './domain.mjs';
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
export async function storePhoto(env,owner,form){
 const file=form.get('file');if(!(file instanceof File)||file.size<8||file.size>10*1024*1024)fail('Fotoğraf en fazla 10 MB olabilir.');
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))fail('JPEG, PNG veya WebP fotoğraf seçin.');
 const bytes=new Uint8Array(await file.arrayBuffer()),valid=file.type==='image/jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:file.type==='image/png'?Array.from(bytes.slice(0,8)).join(',')==='137,80,78,71,13,10,26,10':new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP';if(!valid)fail('Fotoğraf dosyası geçersiz.');
 let original=null,crop=null;if(form.get('original_id')){
  const parent=await env.DB.prepare('SELECT * FROM photos WHERE id=? AND owner_id=?').bind(text(form.get('original_id'),60),owner).first();if(!parent)fail('Orijinal fotoğraf bulunamadı.',404);
  original=parent.original_id||parent.id;
  try{crop=JSON.parse(text(form.get('crop'),1000));}catch{fail('Kadraj bilgisi geçersiz.');}
  for(const k of ['x','y','width','height'])if(typeof crop[k]!=='number'||!Number.isFinite(crop[k])||crop[k]<0||crop[k]>1)fail('Kadraj bilgisi geçersiz.');
  if(!crop.width||!crop.height||crop.x+crop.width>1.000001||crop.y+crop.height>1.000001||!Number.isInteger(crop.sourceWidth)||!Number.isInteger(crop.sourceHeight)||crop.sourceWidth<1||crop.sourceHeight<1||crop.sourceWidth*crop.sourceHeight>80000000)fail('Kadraj sınırları geçersiz.');
  crop={x:crop.x,y:crop.y,width:crop.width,height:crop.height,sourceWidth:crop.sourceWidth,sourceHeight:crop.sourceHeight,coordinateSpace:'exif-oriented'};
 }
 const id=crypto.randomUUID(),key='private/'+owner+'/'+id,hash=await sha(bytes);
 await env.PHOTOS.put(key,bytes,{httpMetadata:{contentType:file.type},customMetadata:{sha256:hash,role:original?'crop-preview':'original'}});
 try{await env.DB.prepare('INSERT INTO photos(id,owner_id,object_key,name,content_type,size,created_at,sha256,original_id,crop_json) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(id,owner,key,text(file.name,200),file.type,file.size,Math.floor(Date.now()/1000),hash,original,crop?JSON.stringify(crop):null).run();}catch(e){await env.PHOTOS.delete(key);throw e;}
 return {id,name:file.name,url:'/api/photos/'+id,original_url:'/api/photos/'+(original||id),original_id:original||id,crop,sha256:hash,size:file.size};
}
