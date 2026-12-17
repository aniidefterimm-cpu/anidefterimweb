import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
function browser(consent,sessionValues=new Map()){
 const fields=new Map();const values=new Map(consent?[['ad_measurement_consent',JSON.stringify(consent)]]:[]),scripts=[],panel={setAttribute(){},querySelector(s){if(!fields.has(s))fields.set(s,{focus(){}});return fields.get(s)},addEventListener(_,fn){this.click=fn}};
 const listeners=new Map();const document={cookie:'',createElement(name){return name==='section'?panel:{}},head:{append(s){scripts.push(s)}},body:{append(){}},addEventListener(type,fn){const previous=listeners.get(type);listeners.set(type,e=>{previous?.(e);fn(e);})}};
 const window={dataLayer:[]},localStorage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)},location={origin:'https://aniidefterim.com',pathname:'/urun',search:'?email=private@example.test'};
 vm.runInNewContext(fs.readFileSync('src/analytics.js','utf8'),{window,document,localStorage,location,URL,sessionStorage:{getItem:k=>sessionValues.get(k)||null,setItem:(k,v)=>sessionValues.set(k,v),removeItem:k=>sessionValues.delete(k)}});
 return {window,scripts,panel,values,listeners,events:()=>window.dataLayer.filter(x=>x[0]==='event').map(x=>({name:x[1],data:x[2]}))};
}
test('no Google script or event is sent before consent or after rejection',()=>{
 const b=browser();assert.equal(b.scripts.length,0);b.window.adMeasure.item({id:'p1',title:'Defter'},10000);assert.equal(b.events().length,0);
 b.panel.click({target:{closest(){return {dataset:{consent:'no'}}}}});assert.equal(b.scripts.length,0);assert.equal(b.panel.hidden,true);
});
test('direct Mail Club purchase measures checkout only with consent and never records an add-to-cart or purchase',()=>{
 const off=browser();off.window.adMeasure.clubBuy(50000);assert.equal(off.events().length,0);
 const on=browser('yes');on.window.adMeasure.clubBuy(50000);const events=on.events();assert.equal(events.filter(e=>e.name==='begin_checkout').length,1);assert.equal(events.find(e=>e.name==='begin_checkout').data.value,500);assert.ok(!events.some(e=>['add_to_cart','purchase'].includes(e.name)));
});
test('previous Analytics permission never enables Meta; the two preferences can be selected independently',()=>{
 const metaChoices=[],metaActions=[],fields=new Map(),scripts=[],values=new Map([['ad_measurement_consent','"yes"']]);
 const panel={setAttribute(){},querySelector(s){if(!fields.has(s))fields.set(s,{focus(){}});return fields.get(s)},addEventListener(_,fn){this.click=fn}};
 const document={cookie:'',createElement(name){return name==='section'?panel:{}},head:{append(s){scripts.push(s)}},body:{append(){}},addEventListener(){}},window={dataLayer:[],adMeta:{consent:v=>metaChoices.push(v),item:()=>metaActions.push('item')}};
 const localStorage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)},location={origin:'https://aniidefterim.com',pathname:'/urun',hostname:'aniidefterim.com'};
 vm.runInNewContext(fs.readFileSync('src/analytics.js','utf8'),{window,document,localStorage,location});
 assert.equal(metaChoices.at(-1),false);assert.equal(panel.hidden,false);
 fields.get('[data-privacy="analytics"]').checked=false;fields.get('[data-privacy="marketing"]').checked=true;
 panel.click({target:{closest(){return {dataset:{consent:'save'}}}}});assert.equal(metaChoices.at(-1),true);assert.deepEqual(JSON.parse(values.get('ad_privacy_choices')),{analytics:false,marketing:true});
 const before=window.dataLayer.filter(x=>x[0]==='event').length;window.adMeasure.item({id:'p1'},10000);assert.equal(metaActions.length,1);assert.equal(window.dataLayer.filter(x=>x[0]==='event').length,before);
});

test('successful auth survives redirect, is consumed once, and distinguishes registration from login',()=>{
 const state=new Map(),before=browser('yes',state);before.window.adMeasure.auth(true,'google');assert.equal(before.events().filter(e=>e.name==='sign_up').length,0);
 const after=browser('yes',state);assert.equal(after.events().filter(e=>e.name==='sign_up').length,1);assert.equal(after.events().find(e=>e.name==='sign_up').data.method,'google');assert.equal(browser('yes',state).events().filter(e=>e.name==='sign_up').length,0);
 after.window.adMeasure.auth(false,'password');assert.equal(browser('yes',state).events().filter(e=>e.name==='login').length,1);
 const denied=browser(undefined,state);denied.window.adMeasure.auth(true,'password');assert.equal(state.size,0);
});

test('commerce interactions preserve quantity and price without exposing customizations',()=>{
 const b=browser('yes'),p={id:'p1',price:2800,title:'Print',customization:{letter:'PRIVATE'}};
 b.window.adMeasure.select(p,2800);b.window.adMeasure.wishlist(p,2800);b.window.adMeasure.remove(p,2800,3);b.window.adMeasure.list([p]);b.window.adMeasure.search();b.window.adMeasure.customize();b.window.adMeasure.newsletter();
 for(const name of ['select_item','add_to_wishlist','remove_from_cart','view_item_list','search','customize_product','generate_lead'])assert.ok(b.events().some(e=>e.name===name),name);
 const removal=b.events().find(e=>e.name==='remove_from_cart');assert.equal(removal.data.value,84);assert.equal(removal.data.items[0].quantity,3);assert.doesNotMatch(JSON.stringify(b.events()),/PRIVATE|customization|private@example/);
});

test('click tracking strips link queries, free text, IDs and form values',()=>{
 const b=browser('yes');const target={tagName:'A',id:'private@example.test',disabled:false,closest:()=>null,matches:()=>false,hasAttribute:()=>false,getAttribute:()=>'/urun?id=p1&email=PRIVATE'};
 b.listeners.get('click')({isTrusted:true,target:{closest:()=>target}});const e=b.events().find(e=>e.name==='ui_click');assert.equal(e.data.destination,'/urun');assert.doesNotMatch(JSON.stringify(e),/PRIVATE|private@example|p1|email/);
 const count=b.events().length;b.listeners.get('click')({isTrusted:false,target:{closest:()=>target}});assert.equal(b.events().length,count);
});
