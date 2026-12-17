(()=>{
 'use strict';
 const measurement='G-Y1WM712QZK',key='ad_measurement_consent';let consent=false,loaded=false;
 const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}};
 window.dataLayer=window.dataLayer||[];
 function tag(){window.dataLayer.push(arguments);}
 tag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
 function start(){
  if(!consent)return;
  tag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  if(loaded)return;loaded=true;
  const publicPath=['/giris','/kayit','/hesabim','/sepet'].includes(location.pathname)?'/':location.pathname;
  tag('set',{page_location:location.origin+publicPath,page_referrer:'',page_title:'Anı Defterim'});
  tag('js',new Date());tag('config',measurement,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
  const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+measurement;document.head.append(script);
  // Queries, referrers and customer page titles can contain personal information.
  tag('event','page_view',{page_location:location.origin+publicPath,page_referrer:'',page_title:'Anı Defterim',send_to:measurement});
 }
 const item=i=>({item_id:String(i.product_id||i.id),item_name:String(i.title||''),item_category:String(i.category||''),price:Number(i.unit_price??i.price)/100,quantity:Number(i.quantity||1)});
 function event(name,data){if(!consent)return;start();tag('event',name,{...data,page_location:location.origin+location.pathname,page_referrer:'',page_title:'Anı Defterim',send_to:measurement,transport_type:'beacon'});}
 const interaction=(kind,name,data={},metaData={})=>{window.adMeta?.interaction(kind,metaData);event(name,data);};
 const productData=(p,unit,quantity=1)=>({currency:'TRY',value:unit*quantity/100,items:[item({...p,price:unit,quantity})]});
 const metaProduct=(p,unit,quantity=1)=>({content_ids:[String(p.id)],content_type:'product',contents:[{id:String(p.id),quantity,item_price:unit/100}],currency:'TRY',value:unit*quantity/100});
 window.adMeasure={
  auth(register,method){if(!consent&&!marketing)return;try{sessionStorage.setItem('ad_auth_event',JSON.stringify({register:register===true,method:method==='google'?'google':'password',at:Date.now()}));}catch{}},
  list(products){event('view_item_list',{items:products.slice(0,200).map(item)});},
  select(p,unit){interaction('select','select_item',productData(p,unit),metaProduct(p,unit));},
  wishlist(p,unit){interaction('wishlist','add_to_wishlist',productData(p,unit),metaProduct(p,unit));},
  remove(p,unit,quantity){interaction('remove','remove_from_cart',productData(p,unit,quantity),metaProduct(p,unit,quantity));},
  cart(cart){interaction('cart','view_cart',{currency:'TRY',value:cart.totals.total/100,items:cart.items.map(item)},{currency:'TRY',value:cart.totals.total/100,contents:cart.items.map(i=>({id:String(i.product_id),quantity:i.quantity,item_price:i.unit_price/100}))});},
  search(){interaction('search','search',{},{});},
  clubBuy(price){interaction('checkout','begin_checkout',{currency:'TRY',value:price/100,items:[{item_id:'mail-club',item_name:'Mail Kulüp',price:price/100,quantity:1}]},{content_ids:['mail-club'],content_type:'product',currency:'TRY',value:price/100,num_items:1});},
  club(){interaction('newsletter','generate_lead',{method:'mail_club_waitlist'},{content_name:'Mail Kulüp ön kayıt',content_category:'Fiziksel mektup kulübü'});},
  newsletter(){interaction('newsletter','generate_lead',{method:'newsletter'},{content_name:'Newsletter'});},
  customize(){interaction('customize','customize_product',{},{});},
  item(p,unit,quantity=1){window.adMeta?.item(p,unit,quantity);event('add_to_cart',{currency:'TRY',value:unit*quantity/100,items:[item({...p,price:unit,quantity})]});},
  view(p,unit){window.adMeta?.view(p,unit);event('view_item',{currency:'TRY',value:unit/100,items:[item({...p,price:unit})]});},
 };
 // Only structural click metadata: never text, URL parameters, form values or dynamic element IDs.
 document.addEventListener('click',e=>{
  if(e.isTrusted===false)return;
  const target=e.target.closest('button,a,summary');if(!target||target.disabled||target.closest('.ad-consent')||target.matches('[data-cookie-preferences]'))return;
  const region=target.closest('header,[data-store-header]')?'header':target.closest('footer')?'footer':'content';
  const tag=target.tagName.toLowerCase();
  const attrs=['data-add','data-add-detail','data-favorite','data-delete','data-qty','data-search-button','data-toggle-search','data-account-link','data-logout','data-pick-photos','data-photo-crop','data-remove-photo','data-sf-category','data-sf-quantity','data-copy-coupon'];
  const ids=['photo-add','save-photo-draft','letter-add','letter-save','sf-zoom','sf-close-zoom','remove-coupon'];
  let action=attrs.find(a=>target.hasAttribute(a))?.replace('data-','')|| (ids.includes(target.id)?target.id:tag==='summary'?'expand':'activate');
  const data={element_type:tag,region,action};
  if(tag==='a'){try{const u=new URL(target.getAttribute('href'),location.origin);if(u.origin===location.origin&&['/','/urun','/urunler','/fotograf-baski','/mektup-atolyesi','/sepet','/giris','/kayit','/hesabim','/iletisim'].includes(u.pathname))data.destination=u.pathname;}catch{}}
  interaction(tag==='a'?'link':'click','ui_click',data,data);
  if(location.pathname.replace(/\/$/,'')==='/mail-club'&&tag==='a'&&target.getAttribute('href')==='#kulube-katil')interaction('club_interest','mail_club_interest',{method:'waitlist_cta'},{content_name:'Mail Kulüp',action:'waitlist_cta'});
  if(tag==='a'){const href=target.getAttribute('href')||'';if(/^(tel:|mailto:|https:\/\/(wa.me|api.whatsapp.com)\/)/.test(href))interaction('contact','contact',{},{});}
 });
 document.addEventListener('change',e=>{if(e.isTrusted===false)return;const el=e.target;if(el.matches('input[type=radio][name^="photo-"],input[type=radio][name^="sf-"],.letter-workshop select,.letter-workshop input[type=radio]'))window.adMeasure.customize();});
 const prefs=read('ad_privacy_choices',null);let marketing=prefs?.marketing===true;
 const panel=document.createElement('section');panel.className='ad-consent';panel.setAttribute('aria-label','Çerez tercihleri');
 panel.innerHTML='<div><strong>Çerez tercihlerin</strong><p>Google Analytics ile ziyaret ve alışveriş ölçümü, Meta Pixel ile reklam ölçümü yapabiliriz. Mektup metinleri ve fotoğraflar gönderilmez. <a href="/cerez-politikasi">Ayrıntılar</a></p><div class="ad-consent-options"><label><input type="checkbox" data-privacy="analytics"> Google Analytics</label><label><input type="checkbox" data-privacy="marketing"> Meta reklam ölçümü</label></div></div><button type="button" data-consent="all">Tümüne izin ver</button><button type="button" data-consent="save">Seçimlerimi kaydet</button><button type="button" data-consent="no">Yalnız gerekli</button>';
 document.body.append(panel);const stored=read(key,null);consent=prefs?prefs.analytics===true:stored==='yes';panel.hidden=prefs!==null;
 panel.querySelector('[data-privacy="analytics"]').checked=consent;panel.querySelector('[data-privacy="marketing"]').checked=marketing;
 if(consent)start();window.adMeta?.consent(marketing);
 // Carry successful authentication across the immediate redirect, then consume once.
 try{const pending=JSON.parse(sessionStorage.getItem('ad_auth_event')||'null');sessionStorage.removeItem('ad_auth_event');if(pending&&Date.now()-pending.at>=0&&Date.now()-pending.at<60000&&['google','password'].includes(pending.method))interaction(pending.register?'register':'login',pending.register?'sign_up':'login',{method:pending.method},pending.register?{status:true}:{});}catch{}
 panel.addEventListener('click',e=>{const value=e.target.closest('[data-consent]')?.dataset.consent;if(!value)return;
 consent=value==='all'||value==='yes'||(value==='save'&&panel.querySelector('[data-privacy="analytics"]').checked);
 marketing=value==='all'||(value==='save'&&panel.querySelector('[data-privacy="marketing"]').checked);
 localStorage.setItem(key,JSON.stringify(consent?'yes':'no'));localStorage.setItem('ad_privacy_choices',JSON.stringify({analytics:consent,marketing}));
 panel.querySelector('[data-privacy="analytics"]').checked=consent;panel.querySelector('[data-privacy="marketing"]').checked=marketing;panel.hidden=true;window.adMeta?.consent(marketing);
 if(consent)start();else{tag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});for(const cookie of document.cookie.split(';')){const name=cookie.split('=')[0].trim();if(/^_ga(?:_|$)/.test(name))for(const domain of ['',location.hostname,'.'+location.hostname])document.cookie=name+'=; Max-Age=0; Path=/'+(domain?'; Domain='+domain:'');}}});
 document.addEventListener('click',e=>{if(e.target.closest('[data-cookie-preferences]')){panel.hidden=false;panel.querySelector('button').focus();}});
})();
