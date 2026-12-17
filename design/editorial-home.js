// Uses the existing storefront API/client: catalog, pricing, cart, newsletter and auth.
function editorialProductPrice(p){return productKind(p)==='photo'?price(p,{size:defaultNativeProductChoice(p,'size','10x15 cm'),print_count:34,options:startingOptionSelections(p)}):price(p,{options:startingOptionSelections(p)});}
function editorialProductLink(p){return productKind(p)==='photo'?'/fotograf-baski?id='+encodeURIComponent(p.id):productKind(p)==='letter'?'/mektup-atolyesi?id='+encodeURIComponent(p.id):'/urun?id='+encodeURIComponent(p.id);}
function editorialCard(p){
 const link=editorialProductLink(p),kind=productKind(p),cost=editorialProductPrice(p);
 return `<article class="flex flex-col gap-gutter-sm" data-editorial-product="${escape(p.id)}"><a href="${link}" class="block aspect-square rounded bg-surface-container-low overflow-hidden" aria-label="${escape(p.title)}">${p.image?`<img src="${escape(p.image)}" alt="${escape(p.title)}" class="w-full h-full object-cover" loading="lazy" decoding="async">`:'<span class="editorial-image-empty">Ürün görseli hazırlanıyor</span>'}</a><div class="flex flex-col gap-gutter-xs"><h3 class="font-title text-title-md text-on-surface"><a href="${link}">${escape(p.title)}</a></h3><p class="font-body text-body-sm text-on-surface-variant">${escape(p.category)}${kind==='photo'?' · 34 fotoğraf':''}</p><span class="font-title text-title-md text-on-surface tabular-nums" data-editorial-price="${escape(p.id)}">${money(cost)}</span><span class="font-body text-body-sm text-on-surface-variant">${p.stock?'Stokta':'Stokta yok'}</span><a class="editorial-card-link" href="${link}">${kind==='photo'?'Baskını hazırla':kind==='letter'?'Mektubunu yaz':'Ürünü incele'} →</a></div></article>`;
}
async function initEditorialHome(){
 const data=await api('/products');applyWorkshopPricing(data);
 const list=data.products,first=list.filter(p=>productKind(p)!=='photo').slice(0,5);
 const second=list.filter(p=>productKind(p)==='photo'||/Hediye|Sticker|Washi/i.test(p.category)).slice(0,4);
 $('#editorial-collection').innerHTML=first.length?first.map(editorialCard).join(''):'<p>Henüz yayında ürün yok.</p>';
 const a3=data.pricing?.photo?.size?.A3;
 $('#editorial-print-products').innerHTML=second.map(editorialCard).join('')+(a3?`<article class="flex flex-col gap-gutter-sm"><a href="/fotograf-baski?size=A3" class="block aspect-square rounded bg-surface-container-low overflow-hidden"><img src="/assets/editorial-embedded-6.png" alt="A3 poster baskı" class="w-full h-full object-cover" loading="lazy"></a><div class="flex flex-col gap-gutter-xs"><h3 class="font-title text-title-md"><a href="/fotograf-baski?size=A3">A3 Poster Fotoğraf Baskı</a></h3><p class="font-body text-body-sm text-on-surface-variant">29,7 × 42 cm</p><span class="font-title text-title-md">${money(a3)} / fotoğraf</span><a class="editorial-card-link" href="/fotograf-baski?size=A3">Baskını hazırla →</a></div></article>`:'');
 document.body.dataset.editorialReady='true';
}
initEditorialHome().catch(e=>{for(const id of ['editorial-collection','editorial-print-products'])$('#'+id).innerHTML='<p role="alert">Ürünler yüklenemedi. <button type="button" data-editorial-retry>Yeniden dene</button></p>';toast(e.message);});
document.addEventListener('click',e=>{if(e.target.closest('[data-editorial-retry]'))location.reload();});
