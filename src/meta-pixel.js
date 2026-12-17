(()=>{
 'use strict';
 const pixel='1831786084724845';let allowed=false,started=false;
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))||[];}catch{return [];}};
 // Pixel itself reads the page URL/referrer. Do not load it on free-text,
 // authentication or unknown query URLs, including their referring pages.
 function safeUrl(raw){try{const u=new URL(raw,location.origin);if(u.hash&&!(u.origin===location.origin&&u.pathname.replace(/\/$/,'')==='/mail-club'&&['#kulupte-neler-var','#nasil-isler','#aylik-abonelik','#sik-sorulanlar','#kulube-katil'].includes(u.hash)))return false;for(const [key,value] of u.searchParams){if(key==='id'&&/^(?:p\d+|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.test(value))continue;if(/^utm_(source|medium|campaign|content|term)$/.test(key)&&/^[\p{L}\p{N} _.,:()/-]{0,200}$/u.test(value))continue;if(key==='fbclid'&&/^[a-zA-Z0-9_-]{1,512}$/.test(value))continue;return false;}return true;}catch{return false;}}
 function permitted(){return location.hostname==='aniidefterim.com'&&!location.pathname.startsWith('/api/')&&safeUrl(location.href)&&(!document.referrer||safeUrl(document.referrer));}
 function start(){
  if(!allowed||!permitted())return false;if(started)return true;started=true;
  const fbq=window.fbq=function(){fbq.callMethod?fbq.callMethod.apply(fbq,arguments):fbq.queue.push(arguments);};
  window._fbq=fbq;fbq.push=fbq;fbq.loaded=true;fbq.version='2.0';fbq.queue=[];
  fbq('consent','grant');fbq('set','autoConfig',false,pixel);fbq('init',pixel);
  const script=document.createElement('script');script.async=true;script.src='https://connect.facebook.net/en_US/fbevents.js';script.setAttribute('data-meta-load','loading');script.onload=()=>script.setAttribute('data-meta-load','loaded');script.onerror=()=>script.setAttribute('data-meta-load','failed');document.head.append(script);
  fbq('track','PageView',{});if(location.pathname.replace(/\/$/,'')==='/mail-club')fbq('track','ViewContent',{content_name:'Mail Kulüp',content_category:'Fiziksel mektup kulübü'});return true;
 }
 function custom(name,data){if(!allowed||!start())return;window.fbq('trackCustom',name,data);}
 function send(name,data,eventID){if(!allowed||!start())return false;window.fbq('track',name,data,...(eventID?[{eventID}]:[]));return true;}
 const items=list=>list.map(i=>({id:String(i.product_id||i.id),quantity:Number(i.quantity||1),item_price:Number(i.unit_price??i.price)/100}));
 function productEvent(name,p,unit,quantity=1){send(name,{content_ids:[String(p.id)],content_type:'product',contents:[{id:String(p.id),quantity,item_price:unit/100}],currency:'TRY',value:unit*quantity/100});}
 window.adMeta={
  checkoutContext(){if(!allowed)return {consent:false};const context={consent:true,version:"meta-purchase-v1"};for(const key of ["fbp","fbc"]){const pair=document.cookie.split(";").map(v=>v.trim()).find(v=>v.startsWith("_"+key+"="));if(pair)context[key]=pair.slice(key.length+2);}return context;},
  consent(value){allowed=value===true;if(allowed){if(started)window.fbq('consent','grant');start();}else{if(typeof fetch==='function')fetch('/api/privacy/marketing',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).catch(()=>{});if(started){window.fbq('consent','revoke');for(const name of ['_fbp','_fbc'])for(const domain of ['',location.hostname,'.'+location.hostname])document.cookie=name+'=; Max-Age=0; Path=/'+(domain?'; Domain='+domain:'');}}},
  interaction(kind,data={}){const standard={checkout:'InitiateCheckout',register:'CompleteRegistration',wishlist:'AddToWishlist',search:'Search',contact:'Contact',customize:'CustomizeProduct',newsletter:'Lead'};const extra={click:'ButtonClick',link:'LinkClick',select:'ProductClick',login:'Login',cart:'ViewCart',remove:'RemoveFromCart',club_interest:'MailClubInterest'};if(standard[kind])send(standard[kind],data);else if(extra[kind])custom(extra[kind],data);},
  view(p,unit){productEvent('ViewContent',p,unit);},
  item(p,unit,quantity){productEvent('AddToCart',p,unit,quantity);},
 };
})();


