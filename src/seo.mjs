import {designClubContent,designCards} from './design-content.mjs';
import {readMailClubPurchase} from './mail-club-purchase.mjs';
import {readStoreSettings} from './store-settings.mjs';
import {catalogCategories} from './categories.mjs';
import {renderMailClub} from './mail-club.mjs';
import {productKind} from './product-kind.mjs';
import {startingProductPrice,resolveProductOptions,startingOptionSelections} from './product-options.mjs';
import {withProductGalleries} from './product-gallery.mjs';
import {infoRoutes} from './info-routes.mjs';
import {readWorkshopPricing} from './pricing-store.mjs';
import {workshopPrice} from './workshop-pricing.mjs';
export const siteOrigin='https://aniidefterim.com';
export const seoMain={
 '/':{title:'Fotoğraf Baskı, Anı Defteri ve Mektup Gönder | Anı Defterim',description:'Fotoğraflarını bastır, isim baskılı anı defterini kişiselleştir ve sevdiklerine mühürlü mektup hazırla. Fotoğraf baskı ve hatıra atölyesi Anı Defterim.'},
 '/urunler':{title:'Anı Defteri, Fotoğraf Baskı ve Mektup Ürünleri | Anı Defterim',description:'İsim baskılı anı defterleri, fotoğraf baskı paketleri, sticker ve kişisel mektup setlerini incele. Güncel fiyat, seçenek ve stok bilgilerini karşılaştır.'},
 '/urun':{title:'Kişiye Özel Hatıra Ürünleri | Anı Defterim',description:'Ürünün ölçüsünü, kişiselleştirme seçeneklerini, güncel fiyatını ve stok durumunu incele. Anı Defterim ile sana ait bir hatıra hazırla.'},
 '/fotograf-baski':{title:'Fotoğraf Baskı | 10×15, Mini Baskı ve Polaroid | Anı Defterim',description:'7×10, 10×15, 15×21, 20×30 ve A3 fotoğraf baskı seçeneklerini keşfet. Fotoğraflarını yükle; mat, parlak, kenarlı veya Polaroid baskını hazırla.'},
 '/mektup-atolyesi':{title:'Mektup Gönder | Kişiye Özel Mühürlü Mektup | Anı Defterim',description:'Sevdiklerine kişisel bir mektup hazırla. Metnini yaz, kâğıt, zarf ve mühür seç; fotoğraf ve küçük hediyelerle fiziksel mektup setini tamamla.'},
 '/ani-defteri':{title:'Anı Defteri | İsim Baskılı Hatıra Defterleri | Anı Defterim',description:'Kişiye özel anı defteri ve isim baskılı hatıra albümlerini keşfet. Ölçü, sayfa ve kapak yazısını seç; fotoğraflarınla kendi hikâyeni biriktir.'},
 '/mektup-gonder':{title:'Sevdiklerine Mektup Gönder | Fiziksel Mektup Rehberi',description:'Online mektup hazırlama adımlarını öğren. Kişisel metin, kâğıt, zarf, balmumu ve fotoğraf seçimleriyle sevdiklerine özel bir mektup seti hazırla.'},
 '/mail-club':{title:'Mail Kulüp | Aylık Fiziksel Mektup Aboneliği | Anı Defterim',description:'Her ay yeni bir konseptte fiziksel mektup. Mail Kulüp aylık 500 TL, kargo dahil. Her ayın ilk iş günü gönderim. Açılış için ücretsiz ön kayıt ol.'}
};
const privatePaths=new Set(['/giris','/kayit','/sepet','/hesabim','/kariyer','/basinda-biz']);
export const escapeSeo=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jsonLd=value=>JSON.stringify(value).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
export function seoMeta(path,override={}){return {path,title:override.title||seoMain[path]?.title||'Anı Defterim',description:override.description||seoMain[path]?.description||'Fotoğraf baskı, kişisel hatıralar ve mektup atölyesi Anı Defterim.',canonical:siteOrigin+path,noindex:privatePaths.has(path),image:siteOrigin+'/assets/brand-logo.jpg',...override};}
export function seoGraph(meta,product){
 const org={ '@type':'Organization','@id':siteOrigin+'/#organization',name:'Anı Defterim',url:siteOrigin,logo:siteOrigin+'/assets/brand-logo.jpg',email:'aniidefterimm@gmail.com',telephone:'+905409945816'};
 const graph=[org,{'@type':'WebSite','@id':siteOrigin+'/#website',url:siteOrigin,name:'Anı Defterim',inLanguage:'tr-TR',publisher:{'@id':org['@id']}},{'@type':'WebPage','@id':meta.canonical+'#page',url:meta.canonical,name:meta.title,description:meta.description,inLanguage:'tr-TR',isPartOf:{'@id':siteOrigin+'/#website'}}];
 if(meta.path!=='/')graph.push({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Ana sayfa',item:siteOrigin+'/'},{'@type':'ListItem',position:2,name:product?.title||meta.title.split('|')[0].trim(),item:meta.canonical}]});
 if(product)graph.push({'@type':'Product','@id':meta.canonical+'#product',name:product.title,description:product.description||product.title,sku:product.slug||product.id,...(product.image?{image:[...new Set([product.image,...(product.images||[])].filter(Boolean))].map(url=>new URL(url,siteOrigin).href)}:{}),brand:{'@type':'Brand',name:'Anı Defterim'},offers:{'@type':'Offer',url:meta.canonical,priceCurrency:'TRY',price:(product.seoPrice/100).toFixed(2),availability:'https://schema.org/'+(product.stock>0?'InStock':'OutOfStock'),itemCondition:'https://schema.org/NewCondition',seller:{'@id':org['@id']}}});
 if(['/fotograf-baski','/mektup-atolyesi'].includes(meta.path))graph.push({'@type':'Service',name:meta.path==='/fotograf-baski'?'Fotoğraf baskı':'Kişiye özel fiziksel mektup hazırlama',url:meta.canonical,provider:{'@id':org['@id']},serviceType:meta.path==='/fotograf-baski'?'Fotoğraf baskı':'Mektup hazırlama'});
 return {'@context':'https://schema.org','@graph':graph};
}
export function applySeo(html,meta,graph=seoGraph(meta)){
 html=html.replace(/<link\b[^>]*rel=["']icon["'][^>]*>/gi,'').replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi,'').replace(/<meta\b[^>]*(?:name=["'](?:facebook-domain-verification|description|robots|googlebot|theme-color|twitter:[^"']+)["']|property=["']og:[^"']+["'])[^>]*>/gi,'').replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi,'').replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,'');
 const head=`<meta name="facebook-domain-verification" content="06shq6x6apjev2wwnp7rq8a5wwp3hd"><title>${escapeSeo(meta.title)}</title><meta name="description" content="${escapeSeo(meta.description)}"><meta name="robots" content="${meta.noindex?'noindex,follow':'index,follow,max-image-preview:large'}"><link rel="canonical" href="${escapeSeo(meta.canonical)}"><meta property="og:type" content="${meta.product?'product':'website'}"><meta property="og:locale" content="tr_TR"><meta property="og:site_name" content="Anı Defterim"><meta property="og:title" content="${escapeSeo(meta.title)}"><meta property="og:description" content="${escapeSeo(meta.description)}"><meta property="og:url" content="${escapeSeo(meta.canonical)}"><meta property="og:image" content="${escapeSeo(meta.image)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeSeo(meta.title)}"><meta name="twitter:description" content="${escapeSeo(meta.description)}"><meta name="twitter:image" content="${escapeSeo(meta.image)}"><meta name="theme-color" content="#5e1929"><link rel="icon" type="image/jpeg" href="/assets/brand-logo.jpg"><script type="application/ld+json">${jsonLd(graph)}</script>`;
 return html.replace('</head>',head+'</head>');
}
export function seoProductUrl(p){return productKind(p)==='photo'?'/fotograf-baski?id='+encodeURIComponent(p.id):productKind(p)==='letter'?'/mektup-atolyesi?id='+encodeURIComponent(p.id):'/urun?id='+encodeURIComponent(p.id);}
export function seoCards(products,pricing){return products.map(p=>{const photo=productKind(p)==='photo',price=startingProductPrice(p,pricing);return `<article class="sf-product-card"><a class="sf-product-image" href="${escapeSeo(seoProductUrl(p))}">${p.image?`<img src="${escapeSeo(p.image)}" alt="${escapeSeo(p.title)}" loading="lazy" decoding="async" width="500" height="550">`:'<span>Ürün görseli hazırlanıyor</span>'}</a><div><small>${escapeSeo(p.category)}</small><h3><a href="${escapeSeo(seoProductUrl(p))}">${escapeSeo(p.title)}</a></h3><p class="sf-card-price">${(price/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'})}<span>${photo?'34 fotoğraflık paket · ':''}${p.stock?'Stokta':'Stokta yok'}</span></p><a class="sf-card-link" href="${escapeSeo(seoProductUrl(p))}">${photo?'Baskını hazırla':productKind(p)==='letter'?'Mektubunu yaz':'Ürünü incele'}</a></div></article>`;}).join('');}
export async function seoResponse(req,env,response){
 if(!response.headers.get('content-type')?.includes('text/html'))return response;
 const url=new URL(req.url),path=url.pathname.replace(/\/$/,'')||'/';
 const dynamic=['/','/urunler','/urun','/ani-defteri','/mail-club'].includes(path);
 if(!dynamic){const r=new Response(response.body,response);if(privatePaths.has(path)||response.status>=400)r.headers.set('X-Robots-Tag','noindex, follow');return r;}
 let html=await response.text(),meta=seoMeta(path),status=response.status,product;
 const products=(await env.DB.prepare('SELECT id,slug,title,category,price,stock,image,description,options,product_type,category_id FROM products WHERE active=1 ORDER BY rowid LIMIT 1000').all()).results;
 const pricing=(await readWorkshopPricing(env)).config;
 if(path==='/mail-club'){const amount=(pricing.mailClub.plan.monthly/100).toLocaleString('tr-TR',{maximumFractionDigits:2});const purchase=await readMailClubPurchase(env,pricing.mailClub.plan.monthly);html=designClubContent(html,pricing.mailClub.plan.monthly,purchase);html=html.replace(/<main class="mc-page">[\s\S]*?<\/main>/,()=>renderMailClub(pricing.mailClub.plan.monthly,purchase));const headers=new Headers(response.headers);headers.delete('content-length');headers.delete('etag');headers.set('Cache-Control','no-store');return new Response(applySeo(html,seoMeta(path,{description:purchase?'Mail Kulüp: bir aylık fiziksel mektup gönderimi '+amount+' TL, kargo ücretsiz. Her ayın ilk iş günü gönderim. Bir aylık mektubunu satın al.':seoMain[path].description.replace('500',amount)})),{status:200,headers});}
 if(path==='/urun'){
  product=url.searchParams.has('id')?products.find(p=>p.id===url.searchParams.get('id')):products.find(p=>productKind(p)==='book')||products[0];
  if(!product){status=404;meta=seoMeta(path,{title:'Ürün bulunamadı | Anı Defterim',noindex:true});html=html.replace(/(<div\b[^>]*id="sf-product-detail"[^>]*>)[\s\S]*?<\/div>/,'$1<h1>Ürün bulunamadı</h1><p>Bu ürün yayında değil. <a href="/urunler">Diğer ürünleri incele.</a></p></div>');}
  else{
   if(['photo','letter'].includes(productKind(product)))return Response.redirect(siteOrigin+seoProductUrl(product),308);
   [product]=await withProductGalleries(env,[product]);product={...product,seoPrice:startingProductPrice(product,pricing)};meta=seoMeta(path,{title:product.title+' | Anı Defterim',description:(product.description||product.title).replace(/\s+/g,' ').slice(0,170),canonical:siteOrigin+seoProductUrl(product),image:product.image?new URL(product.image,siteOrigin).href:meta.image,product:true});
   html=html.replace(/(<div\b[^>]*id="st-product-details"[^>]*>)[\s\S]*?<\/div>/,(_,start)=>start+'<p class="st-category">'+escapeSeo(product.category)+'</p><h1 class="font-display text-display-lg">'+escapeSeo(product.title)+'</h1><p class="st-detail-price">'+(product.seoPrice/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'})+'</p><p>'+escapeSeo(product.description)+'</p><p>'+(product.stock?'Stokta':'Şu anda stokta yok')+'</p></div>');
   html=html.replace(/(<div\b[^>]*id="sf-product-detail"[^>]*>)[\s\S]*?<\/div>/,()=>`<div id="sf-product-detail"><div class="sf-detail"><section class="sf-detail-image">${product.image?`<img src="${escapeSeo(product.image)}" alt="${escapeSeo(product.title)}" width="800" height="880" decoding="async">`:''}</section><section><p class="sf-eyebrow">${escapeSeo(product.category)}</p><h1>${escapeSeo(product.title)}</h1><p class="sf-description">${escapeSeo(product.description)}</p><p class="sf-card-price">${(product.seoPrice/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'})}</p><p>${product.stock?'Stokta':'Şu anda stokta yok'}</p><a href="/iletisim" class="sf-secondary">Ürün hakkında bilgi al</a></section></div></div>`);
  }
 }else{
  let listed=products;if(path==='/ani-defteri')listed=listed.filter(p=>productKind(p)==='book');
  if(path==='/urunler'){
   const category=url.searchParams.get('category'),q=(url.searchParams.get('q')||'').toLocaleLowerCase('tr');if(category){const tax=await catalogCategories(env),key=Object.hasOwn(tax.categoryAliases,category)?tax.categoryAliases[category]:null;listed=listed.filter(p=>key?p.category_id===key:p.category===category);}if(q)listed=listed.filter(p=>(p.title+' '+p.slug).toLocaleLowerCase('tr').includes(q));
   if([...url.searchParams.keys()].some(k=>['q','category','sort','favorites','stock','min','max'].includes(k)))meta.noindex=true;
  }
  if(html.includes('data-stitch-page'))html=html.replace(/(<div\b[^>]*id="st-product-grid"[^>]*>)[\s\S]*?<\/div>/,(_,start)=>start+designCards(listed,pricing)+'</div>');
  const cards=seoCards(path==='/'?listed.slice(0,8):listed,pricing)||'<p>Bu seçimde yayında ürün bulunamadı.</p>';
  const id=path==='/ani-defteri'?'seo-book-products':'sf-product-grid';html=html.replace(new RegExp('(<div\\b[^>]*id="'+id+'"[^>]*>)[\\s\\S]*?<\\/div>'),()=>`<div id="${id}" class="sf-grid">${cards}</div>`);
  if(path==='/'){
   const hero=products.find(p=>p.image&&productKind(p)==='book')||products.find(p=>p.image);if(hero)html=html.replace(/<img\b[^>]*id="sf-hero-image"[^>]*>/,`<img id="sf-hero-image" src="${escapeSeo(hero.image)}" alt="${escapeSeo(hero.title)}" width="900" height="600" fetchpriority="high" decoding="async">`);
  }
 }
 html=applySeo(html,meta,seoGraph(meta,product));const headers=new Headers(response.headers);headers.delete('content-length');headers.delete('etag');headers.set('Cache-Control','public, max-age=0, must-revalidate');if(meta.noindex||status>=400)headers.set('X-Robots-Tag','noindex, follow');return new Response(html,{status,headers});
}
export function robotsText(){return 'User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /pages/\nDisallow: /cdn-cgi/\n\nSitemap: '+siteOrigin+'/sitemap.xml\n';}
export async function sitemapResponse(env){
 const products=(await env.DB.prepare('SELECT id,category,product_type FROM products WHERE active=1 ORDER BY rowid').all()).results;
 const urls=[...new Set(['/',...Object.keys(infoRoutes),'/urunler','/fotograf-baski','/mektup-atolyesi',...products.filter(p=>!['photo','letter'].includes(productKind(p))).map(seoProductUrl)].filter(p=>!privatePaths.has(p)))];
 const xml='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(p=>'<url><loc>'+escapeSeo(siteOrigin+p)+'</loc></url>').join('')+'</urlset>';
 return new Response(xml,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=300'}});
}
export async function merchantFeedResponse(env){
 const shipping=(await readStoreSettings(env)).config.shipping;
 const products=(await env.DB.prepare('SELECT id,slug,title,category,price,stock,image,description,options,product_type,category_id FROM products WHERE active=1 ORDER BY rowid LIMIT 1000').all()).results;
 const pricing=(await readWorkshopPricing(env)).config;
 const items=products.filter(p=>p.image).map(p=>{
  const photo=productKind(p)==='photo',price=startingProductPrice(p,pricing);
  const fields={id:p.id,title:p.title+(photo?' — 34 adet '+resolveProductOptions(p,{print_count:34,options:startingOptionSelections(p)},pricing).customization.size.replace('x','×'):''),description:p.description||p.title,link:siteOrigin+seoProductUrl(p),image_link:new URL(p.image,siteOrigin).href,availability:p.stock>0?'in_stock':'out_of_stock',price:(price/100).toFixed(2)+' TRY',condition:'new',brand:'Anı Defterim',identifier_exists:'no',product_type:p.category};
  return '<item>'+Object.entries(fields).map(([k,v])=>'<g:'+k+'>'+escapeSeo(v)+'</g:'+k+'>').join('')+'<g:shipping><g:country>TR</g:country><g:service>Standart kargo</g:service><g:price>'+(price>=shipping.freeThreshold?'0.00':(shipping.fee/100).toFixed(2))+' TRY</g:price></g:shipping></item>';
 }).join('');
 return new Response('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>Anı Defterim</title><link>'+siteOrigin+'</link><description>Canlı ürün fiyat ve stok bilgileri</description>'+items+'</channel></rss>',{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=300','X-Robots-Tag':'noindex'}});
}
