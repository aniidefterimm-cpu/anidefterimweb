import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {load} from 'cheerio';

function browser(fetcher,values=new Map()){
 const dom=load('<body data-page="admin-products"><div id="admin-content"></div><div id="modal-root"></div><div id="ad-toast"></div><div id="updated-at"></div></body>'),listeners=new Map();let document;
 function wrap(el){if(!el)return null;return {
  get tagName(){return el.tagName?.toUpperCase();},get files(){return el._files||[];},set files(value){el._files=value;},get id(){const control=el.tagName==='form'?dom(el).find('[name=id]').get(0):null;return control?wrap(control):dom(el).attr('id')||'';},get name(){return dom(el).attr('name')||'';},
  get value(){return el.tagName==='textarea'?dom(el).text():el.tagName==='select'?(dom(el).find('option[selected]').first().attr('value')??dom(el).find('option').first().attr('value')??''):dom(el).attr('value')||'';},set value(v){if(el.tagName==='textarea')dom(el).text(String(v));else if(el.tagName==='select'){dom(el).find('option').removeAttr('selected');dom(el).find('option').filter((_,o)=>dom(o).attr('value')===String(v)).attr('selected','');}else dom(el).attr('value',String(v));},get options(){return dom(el).find('option').toArray().map(wrap);},
  get checked(){return dom(el).attr('checked')!==undefined;},set checked(v){if(v)dom(el).attr('checked','');else dom(el).removeAttr('checked');},
  get disabled(){return dom(el).attr('disabled')!==undefined;},set disabled(v){if(v)dom(el).attr('disabled','');else dom(el).removeAttr('disabled');},
  get hidden(){return dom(el).attr('hidden')!==undefined;},set hidden(v){if(v)dom(el).attr('hidden','');else dom(el).removeAttr('hidden');},
  get innerHTML(){return dom(el).html();},set innerHTML(v){dom(el).html(v);},get textContent(){return dom(el).text();},set textContent(v){dom(el).text(v);},
  get dataset(){return new Proxy({},{get(_,key){return dom(el).attr('data-'+String(key).replace(/[A-Z]/g,c=>'-'+c.toLowerCase()));},set(_,key,value){dom(el).attr('data-'+String(key).replace(/[A-Z]/g,c=>'-'+c.toLowerCase()),String(value));return true;}});},
  get elements(){return new Proxy({},{get(_,name){return wrap(dom(el).find('[name="'+name+'"]').get(0));}});},
  querySelector(selector){return wrap(dom(el).find(selector).get(0));},querySelectorAll(selector){return dom(el).find(selector).toArray().map(wrap);},
  getAttribute(name){return dom(el).attr(name)??null;},setAttribute(name,value){dom(el).attr(name,String(value));},hasAttribute(name){return dom(el).attr(name)!==undefined;},
  matches(selector){return dom(el).is(selector);},closest(selector){return wrap(dom(el).closest(selector).get(0));},focus(){document.activeElement=this;},scrollIntoView(){},
  reportValidity(){for(const input of dom(el).find('[required],input[pattern]').toArray()){const n=wrap(input);if(n.disabled)continue;if(n.hasAttribute('required')&&(dom(input).attr('type')==='checkbox'?!n.checked:!n.value))return false;const pattern=n.getAttribute('pattern');if(pattern&&n.value&&!new RegExp('^(?:'+pattern+')$','v').test(n.value))return false;}return true;},
  classList:{add(){},remove(){},contains(){return false;}}
 };}
 document={body:wrap(dom('body').get(0)),readyState:'loading',activeElement:null,querySelector:s=>wrap(dom(s).get(0)),querySelectorAll:s=>dom(s).toArray().map(wrap),addEventListener(type,fn){if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push(fn);}};
 class FormData{
  constructor(form){this.rows=[];for(const input of form.querySelectorAll('[name]')){if(input.disabled||input.getAttribute('type')==='checkbox'&&!input.checked)continue;this.rows.push([input.name,input.value|| (input.getAttribute('type')==='checkbox'?'on':'')]);}}
  [Symbol.iterator](){return this.rows[Symbol.iterator]();}has(name){return this.rows.some(([key])=>key===name);}get(name){return this.rows.find(([key])=>key===name)?.[1]??null;}
 }
 const ctx=vm.createContext({document,window:{addEventListener(){}},location:{search:''},URL,URLSearchParams,Blob,File,FormData,crypto,structuredClone,console,setTimeout:()=>0,clearTimeout(){},confirm:()=>true,fetch:fetcher,localStorage:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)}});
 vm.runInContext(fs.readFileSync('src/product-csv.mjs','utf8').replace(/^export /gm,'')+'\n'+fs.readFileSync('src/product-kind.mjs','utf8').replace(/^export /gm,'')+'\n'+fs.readFileSync('src/product-options.mjs','utf8').replace(/^import .*;\r?\n/gm,'').replace(/^export /gm,'')+'\n'+fs.readFileSync('src/admin-client.mjs','utf8')+'\n'+fs.readFileSync('src/admin-product-options.js','utf8')+'\n'+fs.readFileSync('src/admin-product-editor.js','utf8')+'\n'+fs.readFileSync('src/admin-product-import.js','utf8'),ctx);
 vm.runInContext('adminData={products:[]};productEditor();',ctx);
 const form=()=>document.querySelector('#product-edit-form'),field=name=>form().elements[name];
 return {ctx,document,values,form,field,run:code=>vm.runInContext(code,ctx),async dispatch(type,target){for(const fn of listeners.get(type)||[])await fn({target,preventDefault(){}});},fill(){field('title').value='Türkçe Ürün';field('price').value='350,50';field('stock').value='4';},addImage(url='https://example.test/one.jpg'){document.querySelector('#image-url').value=url;vm.runInContext('applyProductImageURL()',ctx);},submit:()=>vm.runInContext('submitProductForm(document.querySelector("#product-edit-form"))',ctx)};
}

test('bulk import validates selected image files, reuses uploads, retains failures and retries only failed rows',async()=>{
 let uploads=0,imports=0,failFirst=true;const keys=[];
 const b=browser(async(url,options)=>{
  if(url==='/api/product-images'){uploads++;return Response.json({url:'https://example.test/uploaded.jpg'});}
  if(url==='/api/products/import'){imports++;const body=JSON.parse(options.body);keys.push(body.import_key);if(failFirst){failFirst=false;return new Response('<html>Access</html>',{headers:{'Content-Type':'text/html'}});}return Response.json({ok:true,id:body.import_key,product:{...body.product,id:body.import_key}});}
  throw Error('Unexpected '+url);
 });
 b.run(`document.querySelector('#modal-root').innerHTML='';startingProductPrice=p=>p.price;adminData={products:[]};renderProducts();`);
 await b.dispatch('click',b.document.querySelector('#bulk-import-products'));assert.ok(b.document.querySelector('#product-import-form'));assert.equal(b.document.querySelector('a[download="urun-yukleme-sablonu.csv"]').getAttribute('href'),'/assets/product-import-template.csv');
 b.ctx.csvFile=new File(['urun_kodu;urun_adi;kategori;urun_turu;fiyat_tl;stok;yayinda;aciklama;gorseller\nfirst;İlk ürün;Kategori;general;350,50;2;0;;kapak.jpg\nsecond;İkinci ürün;Kategori;general;90;2;0;;kapak.jpg'],'products.csv',{type:'text/csv'});
 await b.run('readProductImportCSV(csvFile)');assert.equal(b.document.querySelector('#product-import-start').disabled,true);assert.match(b.document.querySelector('#product-import-preview').textContent,/Fotoğrafı seçin/);
 const picker=b.document.querySelector('#product-import-images');picker.files=[new File(['valid-image-bytes'],'kapak.jpg',{type:'image/jpeg'})];await b.dispatch('change',picker);assert.equal(b.document.querySelector('#product-import-start').disabled,false);
 await b.run('submitProductImport()');assert.equal(uploads,1);assert.equal(imports,2);assert.equal(b.run('bulkProductImport.rows.filter(r=>r.status==="success").length'),1);assert.equal(b.run('adminData.products.length'),1);assert.match(b.document.querySelector('#product-import-preview').textContent,/oturumu/);
 await b.run('submitProductImport()');assert.equal(uploads,1);assert.equal(imports,3);assert.equal(keys[2],keys[0]);assert.equal(b.run('adminData.products.length'),2);assert.equal(b.document.querySelector('#product-import-start').disabled,true);assert.equal(b.run('dirty'),false);
});
test('bulk stop completes the current product, preserves success and leaves remaining products ready',async()=>{
 let b,imports=0;b=browser(async(url,options)=>{imports++;const body=JSON.parse(options.body);b.run('bulkImportStop=true');return Response.json({ok:true,id:body.import_key,product:{...body.product,id:body.import_key}});});
 b.run(`document.querySelector('#modal-root').innerHTML='';startingProductPrice=p=>p.price;adminData={products:[]};productImportDialog();`);
 b.ctx.csvFile=new File(['urun_kodu;urun_adi;kategori;urun_turu;fiyat_tl;stok;yayinda;aciklama;gorseller\nfirst;İlk ürün;Kategori;general;1;1;0;;https://example.test/a.jpg\nsecond;İkinci ürün;Kategori;general;1;1;0;;https://example.test/b.jpg'],'products.csv');await b.run('readProductImportCSV(csvFile)');await b.run('submitProductImport()');assert.equal(imports,1);assert.equal(b.run('bulkProductImport.rows[0].status'),'success');assert.equal(b.run('bulkProductImport.rows[1].status'),'ready');assert.equal(b.document.querySelector('#product-import-start').disabled,false);assert.match(b.document.querySelector('#product-import-error').textContent,/durduruldu/);
});
test('delete buttons open an explicit confirmation and cancel sends no request',async()=>{
 let requests=0;const b=browser(async()=>{requests++;return Response.json({});});
 b.run(`document.querySelector('#modal-root').innerHTML='';startingProductPrice=p=>p.price;adminData={products:[{id:'saved',title:'Kalıcı ürün',slug:'kalici-urun',category:'Test',product_type:'general',price:10000,stock:2,active:1}]};renderProducts();`);
 await b.dispatch('click',b.document.querySelector('[data-delete-product="saved"]'));
 assert.ok(b.document.querySelector('#product-delete-form'));assert.match(b.document.querySelector('#product-delete-form').textContent,/Eski siparişler/);assert.equal(requests,0);
 await b.dispatch('click',b.document.querySelector('#product-delete-form [data-close]'));assert.equal(b.document.querySelector('#product-delete-form'),null);assert.equal(requests,0);
});
test('delete failure preserves confirmation and only verified success clears the matching product and draft',async()=>{
 let mode='html',request;const b=browser(async(url,options)=>{request={url,...options};if(mode==='html')return new Response('<html>Access</html>',{headers:{'Content-Type':'text/html'}});if(mode==='wrong')return Response.json({ok:true,id:'wrong'});return Response.json({ok:true,id:'saved'});});
 b.run(`document.querySelector('#modal-root').innerHTML='';startingProductPrice=p=>p.price;adminData={products:[{id:'saved',title:'Kalıcı ürün',slug:'kalici-urun',category:'Test',product_type:'general',price:10000,stock:2,active:1}]};productDeleteDialog('saved');`);
 b.values.set('ad_product_drafts_v1',JSON.stringify({saved:{id:'saved'},other:{id:'other'}}));
 const form=()=>b.document.querySelector('#product-delete-form');assert.equal(typeof form().id,'object');await b.dispatch('submit',form());assert.ok(form());assert.match(b.document.querySelector('#form-error').textContent,/oturumu/);
 mode='wrong';await b.dispatch('submit',form());assert.ok(form());assert.equal(b.run('adminData.products.length'),1);
 mode='ok';await b.dispatch('submit',form());assert.equal(form(),null);assert.equal(request.method,'DELETE');assert.equal(JSON.parse(request.body).id,'saved');assert.equal(b.run('adminData.products.length'),0);assert.equal(b.run('!!productDrafts().saved'),false);assert.equal(b.run('!!productDrafts().other'),true);
});
test('HTTP 200 Access HTML never counts as a save and the draft survives reloading',async()=>{
 const values=new Map(),b=browser(async()=>new Response('<html>Cloudflare Access login</html>',{status:200,headers:{'Content-Type':'text/html'}}),values);b.fill();b.addImage();const id=b.field('id').value;
 await b.submit();assert.ok(b.form());assert.equal(b.field('title').value,'Türkçe Ürün');assert.equal(b.document.querySelector('#save-product').disabled,false);assert.match(b.document.querySelector('#form-error').textContent,/oturumu/);
 const reloaded=browser(async()=>Response.json({}),values);reloaded.run('productEditor(productDrafts()['+JSON.stringify(id)+'],true)');assert.equal(reloaded.field('title').value,'Türkçe Ürün');assert.equal(reloaded.field('price').value,'350,50');assert.equal(reloaded.document.querySelectorAll('.product-image-card').length,1);
});
test('conflicting code and unverified success preserve the form; confirmed saves clear only their own draft',async()=>{
 let mode='conflict',request;const b=browser(async(_,options)=>{request=JSON.parse(options.body);if(mode==='conflict')return Response.json({error:'Bu ürün kodu kullanılıyor.'},{status:409});if(mode==='unverified')return Response.json({ok:true,id:'wrong-id'});return Response.json({ok:true,id:request.id,product:{...request,images:request.images}});});b.fill();b.addImage();const id=b.field('id').value;
 await b.submit();assert.ok(b.form());assert.match(b.document.querySelector('#form-error').textContent,/ürün kodu/);mode='unverified';await b.submit();assert.ok(b.form());mode='ok';await b.submit();assert.equal(b.form(),null);assert.equal(request.price,35050);assert.equal(request.stock,4);assert.equal(request.id,id);assert.match(request.slug,/turkce-urun-/);assert.equal(b.run('Object.keys(productDrafts()).length'),0);
});
test('multi-file upload keeps successful images when another upload fails and supports cover selection',async()=>{
 let index=0;const b=browser(async(_,options)=>{if(options.body.name==='bad.png')return Response.json({error:'Yükleme tamamlanamadı.'},{status:503});return Response.json({url:'https://aniidefterim.com/media/products/00000000-0000-0000-0000-'+String(++index).padStart(12,'0')});});b.fill();b.ctx.files=['one.png','bad.png','three.png'].map(name=>new File(['png-test'],name,{type:'image/png'}));await b.run('upload(files)');assert.equal(b.document.querySelectorAll('.product-image-card').length,2);assert.match(b.document.querySelector('#image-error').textContent,/bad.png/);
 const button=b.document.querySelector('[data-gallery-cover="1"]');await b.dispatch('click',button);assert.match(b.field('image').value,/000000000002$/);assert.equal(b.run('Object.values(productDrafts())[0].images.length'),2);
});
test('new product code is automatically generated and currency accepts Turkish decimal input',async()=>{
 const b=browser(async()=>Response.json({}));b.field('title').value='Şık Çiçekli Anı Defteri';await b.dispatch('input',b.field('title'));assert.match(b.field('slug').value,/^sik-cicekli-ani-defteri-[a-f0-9]+$/);assert.equal(b.run('priceInKurus("1.250,50")'),125050);assert.equal(b.run('priceInKurus("1.250")'),125000);assert.equal(b.run('priceInKurus("350.50")'),35050);assert.throws(()=>b.run('priceInKurus("3,5,0")'));
});

test('native product form submission is intercepted even when its hidden id control shadows form.id',async()=>{
 let saves=0;const b=browser(async(_,options)=>{saves++;const p=JSON.parse(options.body);return Response.json({ok:true,id:p.id,product:p});});b.fill();b.addImage();assert.equal(typeof b.form().id,'object');await b.dispatch('submit',b.form());assert.equal(saves,1);assert.equal(b.form(),null);
});

test('product category is a real selector and newly added categories survive in the draft',async()=>{
 const b=browser(async()=>Response.json({}));assert.equal(b.field('category').tagName,'SELECT');b.document.querySelector('#new-product-category').value='Yeni Koleksiyon';await b.dispatch('click',b.document.querySelector('#add-product-category'));assert.equal(b.field('category').value,'Yeni Koleksiyon');assert.equal(b.run('Object.values(productDrafts())[0].category'),'Yeni Koleksiyon');
});

test('variation editor preserves draft IDs, fees and disabled choices and sends validated options on native save',async()=>{
 let body;const b=browser(async(url,opts)=>{body=JSON.parse(opts.body);return Response.json({ok:true,id:body.id,product:{...body,images:body.images}});});b.fill();b.addImage();
 await b.dispatch('click',b.document.querySelector('#add-option-group'));
 const title=b.document.querySelector('[data-group-field=title]');title.value='Hediye kutusu';await b.dispatch('input',title);
 const label=b.document.querySelector('[data-value-field=label]');label.value='Özel kutu';await b.dispatch('input',label);
 const fee=b.document.querySelector('[data-value-field=price]');fee.value='45,50';await b.dispatch('input',fee);
 const native=b.document.querySelector('[data-native-key=size][data-native-index="1"][data-native-field=enabled]');native.checked=false;await b.dispatch('change',native);
 const id=b.field('id').value,draft=JSON.parse(b.values.get('ad_product_drafts_v1'))[id];assert.equal(draft.options.groups[0].options[0]._price,'45,50');
 b.run('productEditor(productDrafts()["'+id+'"],true)');assert.equal(b.document.querySelector('[data-value-field=price]').value,'45,50');assert.equal(b.document.querySelector('[data-native-key=size][data-native-index="1"][data-native-field=enabled]').checked,false);
 await b.submit();assert.equal(body.options.groups[0].options[0].price,4550);assert.equal(body.options.groups[0].options[0].id,draft.options.groups[0].options[0].id);assert.equal(body.options.native.size.values[1].enabled,false);assert.equal(b.document.querySelector('#product-edit-form'),null);
});
