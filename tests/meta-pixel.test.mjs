import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
function browser(url='https://aniidefterim.com/urun?id=p1',referrer=''){
 const values=new Map(),scripts=[],window={},document={cookie:'',referrer,createElement(){return {setAttribute(){}}},head:{append(s){scripts.push(s)}}},location=new URL(url);
 const localStorage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};
 vm.runInNewContext(fs.readFileSync('src/meta-pixel.js','utf8'),{window,document,location,localStorage,URL});
 return {window,scripts,values,api:window.adMeta,events:()=>window.fbq?.queue.filter(x=>['track','trackCustom','trackSingle'].includes(x[0])).map(x=>x[0]!=='trackSingle'?['event',x[1],x[2],x[3]]:['event',x[2],x[3],x[4]])||[]};
}
test('Meta is absent before marketing consent, uses manual events and revokes without further events',()=>{
 const b=browser();b.api.view({id:'p1'},10000);assert.equal(b.scripts.length,0);assert.equal(b.window.fbq,undefined);
 b.api.consent(true);assert.equal(b.scripts.length,1);assert.match(b.scripts[0].src,/connect.facebook.net/);const queue=b.window.fbq.queue;
 assert.ok(queue.some(x=>x[0]==='set'&&x[1]==='autoConfig'&&x[2]===false));assert.equal(queue.find(x=>x[0]==='init').length,2);
 const count=b.events().length;b.api.consent(false);b.api.item({id:'p1'},10000,1);assert.equal(b.events().length,count);assert.ok(queue.some(x=>x[0]==='consent'&&x[1]==='revoke'));
});
test('unsafe URLs and referring queries never load Meta',()=>{
 for(const [url,ref] of [['https://aniidefterim.com/urunler?q=private',''],['https://aniidefterim.com/hesabim?email=private@example.test',''],['https://aniidefterim.com/','https://example.test/?token=secret'],['https://yonetim.aniidefterim.com/','']]){const b=browser(url,ref);b.api.consent(true);assert.equal(b.scripts.length,0);}
});
test('interaction events use correct standard/custom names and require marketing consent',()=>{
 const b=browser();for(const kind of ['register','wishlist','search','contact','customize','newsletter','click','link','select','login','cart','remove'])b.api.interaction(kind,{});assert.equal(b.scripts.length,0);
 b.api.consent(true);for(const kind of ['register','wishlist','search','contact','customize','newsletter','click','link','select','login','cart','remove'])b.api.interaction(kind,{});
 const names=b.events().map(e=>e[1]);for(const name of ['CompleteRegistration','AddToWishlist','Search','Contact','CustomizeProduct','Lead','ButtonClick','LinkClick','ProductClick','Login','ViewCart','RemoveFromCart'])assert.ok(names.includes(name),name);
 assert.ok(b.window.fbq.queue.some(x=>x[0]==='trackCustom'&&x[1]==='ProductClick'));
 const count=b.events().length;b.api.interaction('unrecognized',{});b.api.consent(false);b.api.interaction('register',{});assert.equal(b.events().length,count);
});

test('Mail Club page views and leads work on known section anchors without weakening URL privacy',()=>{
 for(const hash of ['','#kulupte-neler-var','#nasil-isler','#aylik-abonelik','#sik-sorulanlar','#kulube-katil']){
  const b=browser('https://aniidefterim.com/mail-club'+hash);b.api.consent(true);b.api.consent(true);
  const pageViews=b.events().filter(e=>e[1]==='PageView'),views=b.events().filter(e=>e[1]==='ViewContent');assert.equal(pageViews.length,1);assert.equal(views.length,1);assert.equal(views[0][2].content_name,'Mail Kulüp');assert.equal(views[0][2].value,undefined);
  b.api.interaction('club_interest',{content_name:'Mail Kulüp'});b.api.interaction('newsletter',{content_name:'Mail Kulüp ön kayıt'});assert.equal(b.events().filter(e=>e[1]==='MailClubInterest').length,1);assert.equal(b.events().filter(e=>e[1]==='Lead').length,1);assert.equal(b.events().filter(e=>e[1]==='Subscribe').length,0);
  const count=b.events().length;b.api.consent(false);b.api.interaction('newsletter',{});assert.equal(b.events().length,count);
 }
 for(const url of ['https://aniidefterim.com/mail-club#private-text','https://aniidefterim.com/mail-club?email=private@example.test#kulube-katil','https://aniidefterim.com/hesabim#kulube-katil']){const b=browser(url);b.api.consent(true);assert.equal(b.scripts.length,0);}
});

test('ad UTM parameters permit tracking and checkout context still requires explicit marketing consent',()=>{const b=browser('https://aniidefterim.com/fotograf-baski?utm_source=ig&utm_medium=paid_social&utm_campaign=500%20tl%20indirim');assert.equal(b.api.checkoutContext().consent,false);b.api.consent(true);assert.equal(b.scripts.length,1);const c=b.api.checkoutContext();assert.equal(c.consent,true);assert.equal(c.version,'meta-purchase-v1');b.api.consent(false);assert.equal(b.api.checkoutContext().consent,false);});
