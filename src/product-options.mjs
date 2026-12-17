import {productKind,productTypeName} from './product-kind.mjs';
import {workshopDefaults,workshopPrice} from './workshop-pricing.mjs';
const optionFail=message=>{throw Object.assign(Error(message),{status:400});};
export function nativeOptionDefinitions(input){
 const category=productTypeName(input);
 const values=(title,list)=>({title,values:list.map(value=>({value:String(value),price:null}))});
 if(category==='Anı Defteri')return {
  size:values('Boyut',['20x20 cm','25x25 cm','30x30 cm']),
  pages:values('Sayfa sayısı',['40 Sayfa','60 Sayfa','80 Sayfa']),
  paper:values('İç kâğıt',['Sıcak Krem','Kar Beyaz','Kraft']),
  foil:values('İsim baskısı',['Altın Yaldız','Gümüş Yaldız','Lazer Kazıma'])
 };
 if(category==='Fotoğraf Baskısı')return {size:values('Baskı boyutu',['7x10 cm','10x15 cm','15x21 cm','20x30 cm','A3']),finish:values('Kâğıt yüzeyi',['Mat','Parlak']),border:values('Baskı stili',['Kenarsız','Klasik Beyaz Çerçeve','Polaroid']),filter:values('Fotoğraf tonu',['Orijinal','Siyah Beyaz','Sepia']),extras:values('Ek seçenekler',['caption'])};
 if(category==='Mektup Atölyesi')return {paper:values('Kâğıt',['Pamuklu','Parşömen','Botanik']),font:values('Yazı tipi',['El Yazısı','Daktilo','Zarif Serif','Modern']),font_size:values('Yazı boyutu',[12,13,14,15,16,17,18]),envelope:values('Zarf',['Gece Yeşili','Bordo Şarap','Bej Kraft','Pudra Pembe']),seal:values('Mühür',['Zeytin Dalı','Sonsuz Kalp','Monogram','Posta İkonu']),wax:values('Balmumu',['Bronz Altın','Bordo Şarap','Orman Yeşili','İnci Sedef']),extras:values('Fotoğraf ve hediyeler',['flowers','opener','photo'])};
 return {};
}
export function defaultProductOptions(category){return {version:1,native:Object.fromEntries(Object.entries(nativeOptionDefinitions(category)).map(([key,d])=>[key,{enabled:true,values:d.values.map(v=>({...v,enabled:true}))}])),groups:[]};}
export function productOptionConfig(product){let config=product?.options;if(typeof config==='string'){try{config=JSON.parse(config);}catch{optionFail('Ürün seçenekleri okunamadı.');}}return config??defaultProductOptions(product);}
export function validateProductOptions(product,input){
 const category=productTypeName(product);
 if(!input||typeof input!=='object'||Array.isArray(input)||input.version!==1||JSON.stringify(input).length>24000)optionFail('Varyasyon bilgileri geçersiz veya çok büyük.');
 const definitions=nativeOptionDefinitions(category),native={};
 if(!input.native||typeof input.native!=='object'||Array.isArray(input.native)||Object.keys(input.native).some(k=>!Object.hasOwn(definitions,k)))optionFail('Bu kategoriye ait olmayan hazır seçenek grubu var.');
 for(const [key,d] of Object.entries(definitions)){
  const group=input.native[key];if(!group||typeof group.enabled!=='boolean'||!Array.isArray(group.values)||group.values.length!==d.values.length)optionFail('Hazır seçenek grubunu kontrol edin: '+d.title);
  const seen=new Set();const rows=group.values.map(row=>{if(!row||!d.values.some(v=>v.value===row.value)||seen.has(row.value)||typeof row.enabled!=='boolean')optionFail('Hazır seçenek geçersiz.');seen.add(row.value);if(row.price!==null&&(!Number.isSafeInteger(row.price)||row.price<0||row.price>100000000))optionFail('Seçenek fiyatı 0–1.000.000 TL arasında olmalı.');if(category==='Fotoğraf Baskısı'&&key==='size'&&row.enabled&&row.price===0)optionFail('Fotoğraf birim fiyatı sıfır olamaz.');return {value:row.value,enabled:row.enabled,price:row.price};});
  if(group.enabled&&key!=='extras'&&!rows.some(v=>v.enabled))optionFail(d.title+' için en az bir seçenek açık olmalı.');
  if(category==='Fotoğraf Baskısı'&&key==='size'&&!group.enabled)optionFail('Fotoğraf baskısında boyut grubu kapatılamaz.');
  native[key]={enabled:group.enabled,values:rows};
 }
 if(!Array.isArray(input.groups)||input.groups.length>12)optionFail('En fazla 12 özel varyasyon grubu ekleyin.');
 const ids=new Set();let total=0;const name=(v,max)=>{if(typeof v!=='string'||!v.trim()||v.length>max)optionFail('Varyasyon adlarını eksiksiz doldurun.');return v.trim();};
 const identifier=v=>{if(typeof v!=='string'||!/^v_[a-z0-9-]{1,50}$/.test(v))optionFail('Varyasyon kimliği geçersiz.');return v;};
 const groups=input.groups.map(g=>{const id=identifier(g.id);if(ids.has(id))optionFail('Tekrarlanan varyasyon grubu.');ids.add(id);if(!['single','multiple'].includes(g.type)||typeof g.required!=='boolean'||typeof g.enabled!=='boolean'||!Array.isArray(g.options)||!g.options.length||g.options.length>30)optionFail('Varyasyon grubu geçersiz.');const optionIds=new Set();const options=g.options.map(o=>{const oid=identifier(o.id);if(optionIds.has(oid))optionFail('Tekrarlanan seçenek.');optionIds.add(oid);if(typeof o.enabled!=='boolean'||!Number.isSafeInteger(o.price)||o.price<0||o.price>100000000)optionFail('Eklenti fiyatını kontrol edin.');return {id:oid,label:name(o.label,80),price:o.price,enabled:o.enabled};});total+=options.length;if(g.enabled&&!options.some(o=>o.enabled))optionFail('Açık grupta en az bir seçenek bulunmalı.');return {id,title:name(g.title,80),type:g.type,required:g.required,enabled:g.enabled,options};});
 if(total>100)optionFail('Bir ürüne en fazla 100 özel seçenek eklenebilir.');return {version:1,native,groups};
}
export function startingOptionSelections(product){const out={};for(const g of productOptionConfig(product).groups)if(g.enabled&&g.required){const first=g.options.find(o=>o.enabled);if(first)out[g.id]=g.type==='single'?first.id:[first.id];}return out;}
export function resolveProductOptions(product,customization={},pricing=workshopDefaults){
 const config=productOptionConfig(product),c={...customization},labels=[],native=structuredClone(pricing),definitions=nativeOptionDefinitions(product);let extra=0;
 const scope=productKind(product)==='photo'?'photo':productKind(product)==='letter'?'letter':null;
 for(const [key,definition] of Object.entries(definitions)){
  const group=config.native[key];if(!group)optionFail('Ürün seçenekleri değişti. Ürünü yeniden hazırlayın.');
  if(key==='extras'){
   for(const row of group.values){const chosen=row.value==='photo'?!!c.photos?.length:row.value==='caption'?!!c.caption?.trim():c[row.value]===true;if(chosen&&(!group.enabled||!row.enabled))optionFail('Bu eklenti artık sunulmuyor. Ürünü yeniden hazırlayın.');if(scope&&row.price!==null)native[scope].extras[row.value]=row.price;}
   continue;
  }
  if(!group.enabled){
   if(!scope){if(c[key])optionFail('Bu varyasyon kaldırıldı. Ürünü yeniden hazırlayın.');delete c[key];}
   else {const fallback=definition.values.find(v=>v.value===({size:'10x15 cm',font_size:'14'}[key]))||definition.values[0];if(c[key]!=null&&String(c[key])!==fallback.value)optionFail('Bu varyasyon kaldırıldı. Ürünü yeniden hazırlayın.');c[key]=key==='font_size'?Number(fallback.value):fallback.value;for(const k of Object.keys(native[scope][key]))native[scope][key][k]=0;}
   continue;
  }
  const requested=c[key]!=null?String(c[key]):null;const defaultValue=(key==='size'&&scope==='photo'?'10x15 cm':key==='font_size'?'14':null);const row=requested?group.values.find(v=>v.value===requested&&v.enabled):group.values.find(v=>v.enabled&&v.value===defaultValue)||group.values.find(v=>v.enabled);
  if(!row)optionFail('Seçilen '+definition.title.toLocaleLowerCase('tr')+' artık sunulmuyor. Ürünü yeniden hazırlayın.');
  c[key]=key==='font_size'?Number(row.value):row.value;
  if(scope){for(const option of group.values)if(option.price!==null)native[scope][key][option.value]=option.price;if(scope==='photo'&&key==='size'&&row.price!==null)native.photo.packages[row.value]=Object.fromEntries(['15','34','50','100'].map(n=>[n,null]));}
  else extra+=row.price??pricing.book?.[key]?.[row.value]??0;
 }
 const selection=c.options||{};if(!selection||typeof selection!=='object'||Array.isArray(selection))optionFail('Varyasyon seçimi geçersiz.');
 if(Object.keys(selection).some(id=>!config.groups.some(g=>g.id===id&&g.enabled)))optionFail('Seçilen varyasyon kaldırıldı. Ürünü yeniden hazırlayın.');
 const selected={};for(const g of config.groups.filter(g=>g.enabled)){
  let value=selection[g.id];let ids=value==null?[]:g.type==='single'?(typeof value==='string'?[value]:null):Array.isArray(value)?value:null;
  if(!ids||new Set(ids).size!==ids.length||ids.length>30||g.required&&!ids.length)optionFail(g.title+' seçimini tamamlayın.');
  for(const id of ids){const option=g.options.find(o=>o.id===id&&o.enabled);if(!option)optionFail('Seçilen '+g.title+' seçeneği artık sunulmuyor.');extra+=option.price;labels.push({group:g.title,value:option.label,price:option.price});}
  if(ids.length)selected[g.id]=g.type==='single'?ids[0]:ids;
 }
 if(Object.keys(selected).length)c.options=selected;else delete c.options;
 if(labels.length)c.option_labels=labels;else delete c.option_labels;
 return {customization:c,extra,pricing:native,labels};
}

export function startingProductPrice(product,pricing=workshopDefaults){const c={options:startingOptionSelections(product)};if(productKind(product)==='photo')c.print_count=34;const r=resolveProductOptions(product,c,pricing);return (['photo','letter'].includes(productKind(product))?workshopPrice(product,r.customization,r.pricing):product.price)+r.extra;}
