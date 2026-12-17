import {storeEscape as esc} from './store-settings-shared.mjs';
import {productKind} from './product-kind.mjs';
import {startingProductPrice} from './product-options.mjs';
export function designClubContent(html,monthly,purchase){
 const amount=(monthly/100).toLocaleString('tr-TR',{maximumFractionDigits:2})+' TL';
 html=html.replace(/(<[^>]*\bdata-st-monthly[^>]*>)([^<]*)(<\/)/g,(_,a,text,b)=>a+text.replace(/₺500(?:,00)?/g,amount)+b);
 if(purchase)html=html.replace(/<section\b(?=[^>]*id="st-club-waitlist")[^>]*>[\s\S]*?<\/section>/,`<section id="st-club-waitlist" class="max-w-7xl mx-auto px-page-margin py-section"><h2 class="font-headline text-headline-lg">Sana da bir zarf ayıralım.</h2><p>${amount} · Kargo ücretsiz · Bir aylık fiziksel mektup.</p><a data-design-club-buy href="#">Satın al</a></section>`);
 return html.replace(/<a\b(?=[^>]*\bdata-design-club-buy\b)[^>]*>[\s\S]*?<\/a>/g,()=>purchase?`<a class="st-primary" data-club-buy data-club-price="${monthly}" href="${esc(purchase.url)}" rel="external">Satın al →</a>`:'<a class="st-primary" href="#st-club-waitlist">Haber al →</a>');
}
export function designCards(products,pricing){return products.map(p=>{
 const kind=productKind(p),href=kind==='photo'?'/fotograf-baski?id='+encodeURIComponent(p.id):kind==='letter'?'/mektup-atolyesi?id='+encodeURIComponent(p.id):'/urun?id='+encodeURIComponent(p.id);
 return `<article class="st-product-card"><a class="st-product-image" href="${href}">${p.image?`<img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy" decoding="async">`:''}</a><div class="st-card-content"><span class="st-category">${esc(p.category)}</span><h2><a href="${href}">${esc(p.title)}</a></h2><p class="st-muted">${p.stock?'Stokta':'Stokta yok'}</p><strong>${(startingProductPrice(p,pricing)/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'})}</strong><a class="st-product-link" href="${href}">Ürünü incele →</a></div></article>`;
}).join('')||'<p>Bu seçimde yayında ürün bulunamadı.</p>';}
export function designBanners(template,config){
 const banners=[config.banner,...(config.extraBanners||[])].filter(b=>b.enabled);if(!banners.length)return '';
 // Use one frame for the whole carousel so switching slides never shifts the page.
 const frame=banners[0];
 const slides=banners.map((b,i)=>{
  let html=template;
  const text=(key,value)=>{html=html.replace(new RegExp('(<[^>]*\\bdata-design-hero-'+key+'[^>]*>)[\\s\\S]*?(<\\/(?:h1|h2|p|a|span)>)'),(_,a,z)=>a+esc(value)+z);};
  text('title',b.title);text('eyebrow',b.eyebrow);text('text',b.text);text('button',b.buttonText||'İncele →');
  html=html.replace(/(<a\b(?=[^>]*\bdata-design-hero-button\b)[^>]*\bhref=")[^"]*"/,(_,a)=>a+esc(b.buttonUrl)+'"');
  if(b.image)html=html.replace(/<img\b(?=[^>]*\bdata-design-hero-image\b)[^>]*>/,`<img data-design-hero-image src="${esc(b.image)}" alt="${esc(b.imageAlt)}" class="absolute inset-0 w-full h-full object-cover" decoding="async">`);
  html=html.replace(/data-design-hero=""/,'data-design-hero style="--design-hero-height:'+frame.desktopHeight+'px;--design-hero-mobile-height:'+frame.mobileHeight+'px;background:'+esc(b.background)+';color:'+esc(b.color)+'"');
  if(i)html=html.replace(/<(\/?)h1\b/g,'<$1h2');
  return `<div class="design-banner-slide" data-banner-slide ${i?'hidden':''}>${html}</div>`;
 });
 if(slides.length===1)return slides[0];
 return `<section class="design-banner-carousel" data-banner-carousel data-autoplay="${config.carousel?.autoplay?'1':'0'}" data-interval="${config.carousel?.interval||8}" aria-label="Mağaza duyuruları">${slides.join('')}<div class="store-carousel-controls"><button type="button" data-banner-prev aria-label="Önceki banner">←</button><div class="store-carousel-dots">${banners.map((b,i)=>`<button type="button" data-banner-go="${i}" aria-label="${esc(b.title||'Duyuru')}" aria-current="${i===0}">${i+1}</button>`).join('')}</div><button type="button" data-banner-next aria-label="Sonraki banner">→</button><span class="store-carousel-status" role="status" aria-live="polite"></span></div></section>`;
}
