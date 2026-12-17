export const productCSVHeaders=['urun_kodu','urun_adi','kategori','urun_turu','fiyat_tl','stok','yayinda','aciklama','gorseller'];
export const productCSVLimit=200;
export const productCSVExamples=[
 ['keten-defter-bej','Bej Keten Anı Defteri','Anı Defteri','book','350,50','10','0','İsim baskılı keten kapak.','bej-kapak.jpg|bej-detay.jpg'],
 ['botanik-sticker','Botanik Sticker Seti','Sticker & Washi','general','90,00','20','0','Mat yüzeyli sticker seti.','sticker-kapak.png|sticker-detay.png']
];
export function productCSVText(examples=false){const quote=v=>'"'+String(v).replaceAll('"','""')+'"';return '\uFEFF'+[productCSVHeaders,...(examples?productCSVExamples:[])].map(row=>row.map(quote).join(';')).join('\r\n')+'\r\n';}
export function parseProductCSV(source){
 if(typeof source!=='string'||source.length>1048576)throw Error('CSV en fazla 1 MB olabilir.');
 source=source.replace(/^\uFEFF/,'');if(source.includes('\0'))throw Error('CSV dosyası metin biçiminde olmalı.');
 let quoted=false,first='';for(let i=0;i<source.length;i++){const c=source[i];if(c==='"'){if(quoted&&source[i+1]==='"'){i++;continue;}quoted=!quoted;}if(!quoted&&(c==='\r'||c==='\n'))break;first+=c;}
 const counts=[';',',','\t'].map(d=>[d,first.split(d).length]);const delimiter=counts.sort((a,b)=>b[1]-a[1])[0][0];
 const records=[];let row=[],cell='',inside=false,closed=false,started=false,line=1,rowLine=1;
 const finishCell=()=>{row.push(cell);cell='';closed=false;started=false;};
 const finishRow=()=>{finishCell();if(row.some(c=>c.trim()!==''))records.push({cells:row,line:rowLine});row=[];};
 for(let i=0;i<source.length;i++){
  const c=source[i];
  if(inside){if(c==='"'){if(source[i+1]==='"'){cell+='"';i++;}else{inside=false;closed=true;}}else{cell+=c;if(c==='\n')line++;}continue;}
  if(c===delimiter){finishCell();continue;}
  if(c==='\r'||c==='\n'){finishRow();if(c==='\r'&&source[i+1]==='\n')i++;line++;rowLine=line;continue;}
  if(c==='"'){if(started||closed)throw Error(line+'. satır: geçersiz tırnak işareti.');inside=true;started=true;continue;}
  if(closed){if(c===' '||c==='\t')continue;throw Error(line+'. satır: kapanan tırnaktan sonra ayraç bekleniyor.');}
  cell+=c;started=true;
 }
 if(inside)throw Error(rowLine+'. satır: kapanmamış tırnak işareti.');
 if(cell||row.length||started||closed)finishRow();
 if(!records.length)throw Error('CSV dosyası boş.');
 const headers=records.shift().cells.map(v=>v.trim());
 if(headers.length!==productCSVHeaders.length||new Set(headers).size!==headers.length||productCSVHeaders.some(h=>!headers.includes(h)))throw Error('CSV başlıkları şablonla aynı olmalı: '+productCSVHeaders.join(', '));
 if(!records.length)throw Error('Başlık satırının altına en az bir ürün ekleyin.');
 if(records.length>productCSVLimit)throw Error('Bir seferde en fazla '+productCSVLimit+' ürün yükleyebilirsiniz.');
 return records.map(({cells,line})=>{if(cells.length!==headers.length)throw Error(line+'. satır: sütun sayısı başlıklarla eşleşmiyor.');return {line,values:Object.fromEntries(headers.map((h,i)=>[h,cells[i].trim()]))};});
}
export function csvPriceInKurus(value){
 let v=String(value).trim();if(v.includes(',')){if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+),\d{1,2}$/.test(v))throw Error('Fiyatı 350,50 veya 350.50 biçiminde girin.');v=v.replace(/\./g,'').replace(',','.');}else if(/^\d{1,3}(?:\.\d{3})+$/.test(v))v=v.replace(/\./g,'');
 if(!/^\d+(?:\.\d{1,2})?$/.test(v))throw Error('Fiyatı 350,50 veya 350.50 biçiminde girin.');
 const n=Math.round(Number(v)*100);if(!Number.isSafeInteger(n)||n<1||n>100000000)throw Error('Fiyat 0,01–1.000.000 TL arasında olmalı.');return n;
}
export function csvImageKey(value){return String(value).normalize('NFC').toLowerCase();}
export function validateProductCSV(records,{existingCodes=[],imageFiles=[]}={}){
 const existing=new Set(existingCodes),counts=new Map(),files=new Map();for(const r of records)counts.set(r.values.urun_kodu,(counts.get(r.values.urun_kodu)||0)+1);
 for(const file of imageFiles){const key=csvImageKey(file.name);if(!files.has(key))files.set(key,[]);files.get(key).push(file);}
 return records.map(({line,values:v})=>{
  const errors=[];const check=(ok,error)=>{if(!ok)errors.push(error);};let price=0;
  check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v.urun_kodu)&&v.urun_kodu.length<=150,'Ürün kodu: küçük harf, rakam ve tire kullanın.');
  check(counts.get(v.urun_kodu)===1,'Ürün kodu CSV içinde birden fazla kez yazılmış.');check(!existing.has(v.urun_kodu),'Bu ürün kodu zaten kayıtlı; mevcut ürün değiştirilmez.');
  check(v.urun_adi.length>0&&v.urun_adi.length<=200,'Ürün adı 1–200 karakter olmalı.');check(v.kategori.length>0&&v.kategori.length<=60,'Kategori 1–60 karakter olmalı.');
  check(['book','photo','letter','general'].includes(v.urun_turu),'Ürün türü book, photo, letter veya general olmalı.');
  try{price=csvPriceInKurus(v.fiyat_tl);}catch(e){errors.push(e.message);}
  check(/^\d+$/.test(v.stok)&&Number(v.stok)<=100000,'Stok 0–100.000 arasında tam sayı olmalı.');check(['0','1'].includes(v.yayinda),'Yayında alanı 0 veya 1 olmalı.');check(v.aciklama.length<=5000,'Açıklama en fazla 5.000 karakter olabilir.');
  const images=v.gorseller.split('|').map(s=>s.trim()).filter(Boolean);check(images.length>0&&images.length<=12,'Ürün başına 1–12 görsel belirtin.');check(new Set(images).size===images.length,'Aynı görsel bir üründe tekrar yazılmış.');
  for(const ref of images){if(/^https:\/\//i.test(ref)){try{const url=new URL(ref);check(url.protocol==='https:'&&!url.username&&!url.password&&ref.length<=2048,'Geçerli bir HTTPS görsel bağlantısı girin.');}catch{errors.push('Geçerli bir HTTPS görsel bağlantısı girin.');}}
   else if(/^[^/\\:]+\.(?:jpe?g|png|webp)$/i.test(ref)){const matching=files.get(csvImageKey(ref))||[];check(matching.length===1,matching.length?'Aynı adlı birden fazla dosya seçilmiş: '+ref:'Fotoğrafı seçin: '+ref);if(matching.length===1){const file=matching[0];check(file.size>=12&&file.size<=8*1024*1024,'Fotoğraf en fazla 8 MB olmalı: '+ref);check(!file.type||['image/jpeg','image/png','image/webp'].includes(file.type),'JPG, PNG veya WebP seçin: '+ref);}}
   else errors.push('Görsel için HTTPS bağlantısı veya yalnız fotoğraf dosya adı kullanın: '+ref);}
  return {line,errors,imageRefs:images,product:{slug:v.urun_kodu,title:v.urun_adi,category:v.kategori,product_type:v.urun_turu,price,stock:Number(v.stok),active:v.yayinda==='1',description:v.aciklama}};
 });
}
