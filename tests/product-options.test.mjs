import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultProductOptions,validateProductOptions,resolveProductOptions,startingProductPrice} from '../src/product-options.mjs';
import {unitPrice,customize} from '../src/domain.mjs';
import {workshopDefaults} from '../src/workshop-pricing.mjs';
const group={id:'v_wrap',title:'Hediye paketi',type:'single',required:true,enabled:true,options:[{id:'v_plain',label:'Standart',price:0,enabled:true},{id:'v_box',label:'Özel kutu',price:4500,enabled:true}]};
test('native book prices and custom single/multiple add-ons use the same server calculation; client prices are ignored',()=>{
 const options=defaultProductOptions('Anı Defteri');options.native.size.values[1].price=7500;options.groups=[structuredClone(group),{...structuredClone(group),id:'v_extras',title:'Ek hediyeler',type:'multiple',required:false}];
 const p={price:36000,category:'Anı Defteri',options:validateProductOptions('Anı Defteri',options)};
 const c=customize({size:'25x25 cm',options:{v_wrap:'v_box',v_extras:['v_box']},option_labels:[{price:-900000}],price:1});
 assert.equal(unitPrice(p,c),52500);assert.equal(startingProductPrice(p),36000);
 assert.deepEqual(resolveProductOptions(p,c).labels.map(x=>[x.group,x.value,x.price]),[['Hediye paketi','Özel kutu',4500],['Ek hediyeler','Özel kutu',4500]]);
 assert.throws(()=>unitPrice(p,{options:{v_wrap:'v_nonexistent'}}),/artık sunulmuyor/);
 assert.throws(()=>unitPrice(p,{options:{v_wrap:['v_box']}}));assert.throws(()=>unitPrice(p,{options:{v_wrap:'v_plain',v_extras:['v_box','v_box']}}));
 assert.throws(()=>unitPrice(p,{}),/seçimini tamamlayın/);assert.throws(()=>unitPrice(p,{options:{v_wrap:'v_plain',v_unknown:'v_box'}}));
});
test('removing native choices and disabling groups prevents stale cart options from being purchased',()=>{
 const options=defaultProductOptions('Anı Defteri');options.native.size.values[1].enabled=false;options.native.pages.enabled=false;
 const p={price:36000,category:'Anı Defteri',options};assert.equal(unitPrice(p,{}),36000);
 assert.throws(()=>unitPrice(p,{size:'25x25 cm'}),/artık sunulmuyor/);assert.throws(()=>unitPrice(p,{pages:'40 Sayfa'}),/kaldırıldı/);
 options.groups=[structuredClone(group)];options.groups[0].options[1].enabled=false;assert.throws(()=>unitPrice(p,{options:{v_wrap:'v_box'}}));
});
test('photo overrides are per photo and custom extras per package; letter overrides replace global fees',()=>{
 const pricing=structuredClone(workshopDefaults);pricing.photo.packages['10x15 cm']['34']=10000;
 const options=defaultProductOptions('Fotoğraf Baskısı');options.native.size.values.find(v=>v.value==='10x15 cm').price=700;options.native.finish.values.find(v=>v.value==='Parlak').price=100;options.groups=[structuredClone(group)];
 const photo={price:16500,category:'Fotoğraf Baskısı',options};assert.equal(unitPrice(photo,{size:'10x15 cm',finish:'Parlak',print_count:34,options:{v_wrap:'v_box'}},pricing),31700);
 const letterOptions=defaultProductOptions('Mektup Atölyesi');letterOptions.native.paper.values.find(v=>v.value==='Botanik').price=1200;letterOptions.native.extras.values.find(v=>v.value==='flowers').enabled=false;letterOptions.groups=[structuredClone(group)];
 const letter={price:34000,category:'Mektup Atölyesi',options:letterOptions};assert.equal(unitPrice(letter,{paper:'Botanik',options:{v_wrap:'v_box'}}),39700);assert.throws(()=>unitPrice(letter,{flowers:true,options:{v_wrap:'v_plain'}}),/eklenti artık/);
 letterOptions.native.paper.enabled=false;assert.equal(unitPrice(letter,{paper:'Pamuklu',options:{v_wrap:'v_plain'}}),34000);
});
test('option validation rejects bad shapes, foreign native values, negative fees and empty active groups',()=>{
 const cfg=defaultProductOptions('Anı Defteri');assert.deepEqual(validateProductOptions('Anı Defteri',cfg),cfg);
 for(const mutate of [c=>c.native.size.values[0].price=-1,c=>c.native.size.values[0].value='forged',c=>c.native.size.values.forEach(v=>v.enabled=false),c=>c.groups=[{...group,options:[]}],c=>c.groups=[{...group,id:'__proto__'}],c=>c.groups=[{...group,options:[{...group.options[0],price:1.5}]}]]){const next=structuredClone(cfg);mutate(next);assert.throws(()=>validateProductOptions('Anı Defteri',next));}
 const photo=defaultProductOptions('Fotoğraf Baskısı');photo.native.size.enabled=false;assert.throws(()=>validateProductOptions('Fotoğraf Baskısı',photo));
 assert.throws(()=>customize({options:{v_wrap:{price:1}}}));assert.throws(()=>customize({options:{bad:'v_box'}}));
});
