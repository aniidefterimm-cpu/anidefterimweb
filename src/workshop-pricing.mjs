import {productKind} from './product-kind.mjs';
export const workshopGroups={
 book:{size:'Defter boyutu ek ücretleri',pages:'Sayfa ek ücretleri',paper:'İç kâğıt',foil:'İsim baskısı'},mailClub:{plan:'Mail Kulüp aylık ücret'},
 photo:{size:'Baskı boyutu',finish:'Kâğıt yüzeyi',border:'Baskı stili',filter:'Fotoğraf tonu',extras:'Ek seçenekler'},
 letter:{paper:'Kâğıt',font:'Yazı stili',font_size:'Yazı boyutu',envelope:'Zarf',seal:'Mühür',wax:'Balmumu',extras:'Fotoğraf ve hediyeler'}
};
export const workshopDefaults={
 book:{size:{'20x20 cm':0,'25x25 cm':10000,'30x30 cm':20000},pages:{'40 Sayfa':0,'60 Sayfa':8000,'80 Sayfa':16000},paper:{'Sıcak Krem':0,'Kar Beyaz':0,Kraft:0},foil:{'Altın Yaldız':0,'Gümüş Yaldız':0,'Lazer Kazıma':0}},mailClub:{plan:{monthly:50000}},
 photo:{
  size:{'7x10 cm':1600,'10x15 cm':2800,'15x21 cm':3400,'20x30 cm':6000,A3:42500},
  finish:{Mat:0,Parlak:0},border:{Kenarsız:0,'Klasik Beyaz Çerçeve':0,Polaroid:0},filter:{Orijinal:0,'Siyah Beyaz':0,Sepia:0},extras:{caption:0},
  packages:Object.fromEntries(['7x10 cm','10x15 cm','15x21 cm','20x30 cm','A3'].map(size=>[size,{'15':null,'34':null,'50':null,'100':null}]))
 },
 letter:{
  paper:{Pamuklu:0,Parşömen:0,Botanik:2500},font:{'El Yazısı':0,Daktilo:0,'Zarif Serif':0,Modern:0},font_size:{12:0,13:0,14:0,15:0,16:0,17:0,18:0},
  envelope:{'Gece Yeşili':0,'Bordo Şarap':0,'Bej Kraft':0,'Pudra Pembe':0},seal:{'Zeytin Dalı':0,'Sonsuz Kalp':0,Monogram:0,'Posta İkonu':0},wax:{'Bronz Altın':0,'Bordo Şarap':0,'Orman Yeşili':0,'İnci Sedef':0},extras:{flowers:3500,opener:5500,photo:4000}
 }
};
export const workshopExtraLabels={caption:'Polaroid notu',flowers:'Kuru çiçek demeti',opener:'Mektup açacağı',photo:'Mektuba fotoğraf ekleme'};
export function validateWorkshopScope(scope,value){
 const invalid=()=>{throw Object.assign(Error('Fiyat tablosu eksik veya geçersiz. Tutarları kontrol edin.'),{status:400});};
 const shape=workshopDefaults[scope];if(!shape||!value||typeof value!=='object'||Array.isArray(value))invalid();
 function check(actual,expected,path=''){
  if(actual===null||typeof actual!=='object'||Array.isArray(actual)||Object.keys(actual).sort().join('|')!==Object.keys(expected).sort().join('|'))invalid();
  for(const key of Object.keys(expected)){
   const next=path+'.'+key;
   if(expected[key]!==null&&typeof expected[key]==='object')check(actual[key],expected[key],next);
   else {const v=actual[key];if(expected[key]===null&&v===null)continue;if(!Number.isSafeInteger(v)||v<0||v>100000000)invalid();if((scope==='photo'&&(next.startsWith('.size.')||next.startsWith('.packages.'))||scope==='mailClub')&&v===0)invalid();}
  }
 }
 check(value,shape);return structuredClone(value);
}
export function workshopBreakdown(product,c={},config=workshopDefaults){
 if(productKind(product)==='photo'){
  if(c.print_count==null)return [['Fotoğraf paketi',product.price]];
  const count=c.print_count,size=c.size||'10x15 cm',p=config.photo;
  if(!Number.isInteger(count)||count<1||count>2000||!Object.hasOwn(p.size,size))throw Object.assign(Error('Baskı boyutu veya adedi geçersiz.'),{status:400});
  const override=p.packages[size]?.[String(count)];
  const lines=[[override!=null?count+' fotoğraflık paket':size+' × '+count,override??p.size[size]*count]];
  for(const [group,fallback] of [['finish','Mat'],['border','Kenarsız'],['filter','Orijinal']]){const key=c[group]||fallback;if(!Object.hasOwn(p[group],key))throw Object.assign(Error('Baskı seçimi geçersiz.'),{status:400});if(p[group][key])lines.push([key,p[group][key]*count]);}
  if(c.border==='Polaroid'&&c.caption?.trim()&&p.extras.caption)lines.push(['Polaroid notu',p.extras.caption*count]);return lines;
 }
 if(productKind(product)==='letter'){
  const p=config.letter,lines=[['Mektup seti',product.price]];
  for(const [group,fallback] of [['paper','Pamuklu'],['font','El Yazısı'],['font_size','14'],['envelope','Gece Yeşili'],['seal','Zeytin Dalı'],['wax','Bronz Altın']]){
   const key=String(c[group]??fallback);if(!Object.hasOwn(p[group],key))throw Object.assign(Error('Mektup seçimi geçersiz.'),{status:400});if(p[group][key])lines.push([group==='font_size'?key+' punto':key,p[group][key]]);
  }
  for(const key of ['flowers','opener'])if(c[key]&&p.extras[key])lines.push([workshopExtraLabels[key],p.extras[key]]);
  if(c.photos?.length&&p.extras.photo)lines.push(['Fotoğraf baskısı',p.extras.photo]);return lines;
 }
 return [['Ürün',product.price]];
}
export function workshopPrice(product,c={},config=workshopDefaults){return workshopBreakdown(product,c,config).reduce((sum,line)=>sum+line[1],0);}
