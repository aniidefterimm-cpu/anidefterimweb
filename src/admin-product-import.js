let bulkProductImport=null,bulkImportRunning=false,bulkImportReading=false,bulkImportStop=false;
function productImportDialog(){
 if(uploading||savingProduct||deletingProduct||bulkImportRunning)return;
 if($('#product-edit-form'))persistProductDraft();
 showModal(`<form id="product-import-form"><div class="drawer-head"><div><h2 id="dialog-title">Toplu ürün yükle</h2><p>CSV dosyanızı ve ürün fotoğraflarınızı seçin, ardından satırları kontrol edin.</p></div><button class="close" type="button" data-close aria-label="Kapat">×</button></div><div class="drawer-body"><div class="import-template-links"><a class="secondary" href="/assets/product-import-template.csv" download="urun-yukleme-sablonu.csv">CSV şablonunu indir</a><a href="/assets/product-import-example.csv" download="ornek-urunler.csv">Doldurulmuş örneği indir</a></div><div class="notice">Her satır yeni bir ürün ekler. Mevcut ürün kodları değiştirilmez. Görselleri <strong>|</strong> ile ayırın; ilk görsel kapaktır. HTTPS görsel bağlantısı veya seçtiğiniz fotoğrafın dosya adını yazın.</div><div class="fields"><label class="dropzone"><strong>1. CSV dosyasını seç</strong><small>UTF-8 · En fazla 200 ürün · 1 MB · Noktalı virgül, virgül veya sekme ayracı</small><span class="import-pick">CSV dosyası seç</span><input class="import-file-input" id="product-import-csv" type="file" accept=".csv,text/csv"></label><label class="dropzone"><strong>2. Ürün fotoğraflarını seç</strong><small>CSV'deki dosya adlarıyla aynı olmalı · JPG, PNG, WebP · Fotoğraf başına 8 MB · Ürün başına en fazla 12</small><span class="import-pick">Fotoğrafları seç</span><input class="import-file-input" id="product-import-images" type="file" accept="image/jpeg,image/png,image/webp" multiple></label></div><p id="product-import-file-status" class="counts" role="status"></p><button type="button" class="secondary" id="product-import-clear-images">Seçilen fotoğrafları temizle</button><div class="notice">Fiyat TL olarak yazılır (ör. 350,50). Yayında: <strong>0</strong> pasif, <strong>1</strong> yayında. Tür: <strong>book</strong> anı defteri, <strong>photo</strong> fotoğraf baskısı, <strong>letter</strong> mektup, <strong>general</strong> diğer ürünler. Fotoğraf ürünlerinin satış tutarı atölye fiyat yönetimindeki tarifelerle hesaplanır.</div><p id="product-import-error" class="error" role="alert"></p><p id="product-import-progress" class="counts" role="status" aria-live="polite"></p><div id="product-import-preview" class="table-wrap"></div></div><div class="drawer-foot"><button type="button" class="secondary" data-close>Kapat</button><button type="button" class="secondary" id="product-import-stop" hidden>Durdur</button><button type="submit" class="primary" id="product-import-start" disabled>Ürünleri yükle</button></div></form>`);
 renderProductImport();dirty=!!bulkProductImport?.rows.some(r=>r.status!=='success');
}
function recheckProductImport(){
 if(!bulkProductImport)return;
 const previous=bulkProductImport.rows||[],own=new Set(previous.filter(r=>r.status==='success').map(r=>r.key));
 bulkProductImport.rows=validateProductCSV(bulkProductImport.records,{existingCodes:adminData.products.filter(p=>!own.has(p.id)).map(p=>p.slug),imageFiles:bulkProductImport.files}).map((row,i)=>({...row,key:previous[i]?.key||crypto.randomUUID(),status:previous[i]?.status==='success'?'success':'ready',serverError:''}));
 renderProductImport();
}
function renderProductImport(){
 if(!$('#product-import-preview'))return;
 const state=bulkProductImport,rows=state?.rows||[],completed=rows.filter(r=>r.status==='success').length,invalid=rows.filter(r=>r.errors.length).length;
 $('#product-import-file-status').textContent=state?state.name+' · '+state.files.length+' fotoğraf seçildi':'Henüz CSV dosyası seçilmedi.';
 $('#product-import-progress').textContent=rows.length?completed+' / '+rows.length+' ürün eklendi'+(invalid?' · '+invalid+' hatalı satır. CSV veya fotoğraf seçimini düzeltin.':'')+(bulkImportRunning?' · Yükleme devam ediyor.':''):'';
 $('#product-import-preview').innerHTML=rows.length?`<table class="product-import-table"><thead><tr><th>CSV satırı</th><th>Ürün</th><th>Fiyat / stok</th><th>Görseller</th><th>Durum</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r.line}</td><td><strong>${escape(r.product.title)}</strong><small>${escape(r.product.slug)} · ${escape(r.product.category)}</small><small>${r.product.active?'Yayında':'Pasif'}</small></td><td>${money(r.product.price)}<small>${r.product.stock} adet</small></td><td><strong>${r.imageRefs.length} fotoğraf</strong><small>Kapak: ${escape(r.imageRefs[0]||'—')}</small></td><td>${r.errors.length?`<p class="error">${r.errors.map(escape).join('<br>')}</p>`:r.status==='success'?'<span class="badge">Eklendi</span>':r.status==='loading'?'<span class="badge warn">Yükleniyor</span>':r.serverError?`<p class="error">${escape(r.serverError)}</p>`:'<span class="badge gray">Hazır</span>'}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">CSV dosyasını seçtiğinizde ürünler burada kontrol edilir.</div>';
 $('#product-import-start').disabled=bulkImportRunning||bulkImportReading||!rows.length||!!invalid||completed===rows.length;
 $('#product-import-start').textContent=bulkImportRunning?'Yükleniyor…':rows.some(r=>r.serverError)?'Başarısız ürünleri yeniden dene':'Ürünleri yükle';
 $('#product-import-stop').hidden=!bulkImportRunning;$('#product-import-stop').disabled=bulkImportStop;
 for(const id of ['product-import-csv','product-import-images','product-import-clear-images'])$('#'+id).disabled=bulkImportRunning||bulkImportReading;
}
async function readProductImportCSV(file){
 if(!file||bulkImportRunning||bulkImportReading)return;
 bulkImportReading=true;$('#product-import-error').textContent='';renderProductImport();
 try{
  if(file.size>1048576)throw Error('CSV dosyası en fazla 1 MB olabilir.');
  const source=await file.text();if(source.includes('\uFFFD'))throw Error('Dosyayı UTF-8 CSV olarak kaydedip yeniden seçin.');
  const records=parseProductCSV(source),files=bulkProductImport?.files||[];
  bulkProductImport={name:file.name,records,files,rows:[],uploaded:new Map()};recheckProductImport();dirty=true;
 }catch(e){$('#product-import-error').textContent=e.message;}
 finally{bulkImportReading=false;renderProductImport();}
}
async function importProductImage(ref){
 if(/^https:\/\//i.test(ref))return ref;
 const file=bulkProductImport.files.find(f=>csvImageKey(f.name)===csvImageKey(ref));if(!file)throw Error('Fotoğraf bulunamadı: '+ref);
 const key=csvImageKey(file.name)+':'+file.size+':'+file.lastModified;
 if(bulkProductImport.uploaded.has(key))return bulkProductImport.uploaded.get(key);
 const type=file.type||(/\.png$/i.test(file.name)?'image/png':/\.webp$/i.test(file.name)?'image/webp':'image/jpeg');
 const result=await api('/product-images',{method:'POST',body:file,headers:{'Content-Type':type}});
 if(typeof result.url!=='string'||!/^https:\/\//i.test(result.url))throw Error('Fotoğraf yüklemesi doğrulanamadı: '+ref);
 bulkProductImport.uploaded.set(key,result.url);return result.url;
}
async function submitProductImport(){
 if(bulkImportRunning||bulkImportReading||!bulkProductImport)return;
 const state=bulkProductImport;if(!state.rows.length||state.rows.some(r=>r.errors.length))return;
 bulkImportRunning=true;bulkImportStop=false;$('#product-import-error').textContent='';dirty=true;renderProductImport();
 try{
  for(const row of state.rows){
   if(bulkImportStop)break;if(row.status==='success')continue;
   row.status='loading';row.serverError='';renderProductImport();
   try{
    const images=[];for(const ref of row.imageRefs)images.push(await importProductImage(ref));
    const result=await api('/products/import',{method:'POST',body:{import_key:row.key,product:{...row.product,images}}});
    if(result.ok!==true||result.id!==row.key||result.product?.id!==row.key)throw Error('Ürün kaydı doğrulanamadı. Tekrar deneyebilirsiniz.');
    const index=adminData.products.findIndex(p=>p.id===row.key);if(index<0)adminData.products.push(result.product);else adminData.products[index]=result.product;
    row.status='success';
   }catch(e){row.status='error';row.serverError=e.message;}
   renderProductImport();
  }
 }finally{
  bulkImportRunning=false;dirty=state.rows.some(r=>r.status!=='success');renderProductImport();
  const count=state.rows.filter(r=>r.status==='success').length;
  if(bulkImportStop)$('#product-import-error').textContent='Yükleme durduruldu. Tamamlanan ürünler korundu; kalanları yüklemeye devam edebilirsiniz.';
  else if(count===state.rows.length)toast(count+' ürün ve görselleri eklendi.');
 }
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return;
 if(button.id==='bulk-import-products')productImportDialog();
 if(button.id==='product-import-stop'){bulkImportStop=true;renderProductImport();}
 if(button.id==='product-import-clear-images'&&!bulkImportRunning&&bulkProductImport){bulkProductImport.files=[];recheckProductImport();dirty=true;}
});
document.addEventListener('change',act(async e=>{
 if(e.target.id==='product-import-csv')await readProductImportCSV(e.target.files[0]);
 if(e.target.id==='product-import-images'&&!bulkImportRunning){
  if(!bulkProductImport){$('#product-import-error').textContent='Önce CSV dosyasını seçin.';e.target.value='';return;}
  for(const file of e.target.files){if(!bulkProductImport.files.some(f=>f.name===file.name&&f.size===file.size&&f.lastModified===file.lastModified))bulkProductImport.files.push(file);}
  recheckProductImport();dirty=true;e.target.value='';
 }
}));
document.addEventListener('submit',e=>{if(e.target.getAttribute('id')!=='product-import-form')return;e.preventDefault();submitProductImport();});
