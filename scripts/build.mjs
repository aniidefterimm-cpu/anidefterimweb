import {renderCartPage} from '../src/cart-page.mjs';
import {applySeo,seoMeta,seoMain} from '../src/seo.mjs';
import {renderStorefront} from '../src/storefront.mjs';
import {renderLetterWorkshop} from '../src/letter-workshop.mjs';
import {renderPhotoStudio} from '../src/photo-studio.mjs';
import fs from 'node:fs/promises';
const bannerSharedCode=(await fs.readFile('src/photo-banner-art.mjs','utf8')).replace(/^export /gm,'')+'\n'+(await fs.readFile('src/store-settings-shared.mjs','utf8')).replace(/^import .*;\r?\n/gm,'').replace(/^export /gm,'');

import path from 'node:path';
import vm from 'node:vm';
import {load} from 'cheerio';
import postcss from 'postcss';
import tailwind from 'tailwindcss';
import {infoPages,informationLink,sharedFooter,renderInformationMain,store} from '../src/info-pages.mjs';
const routes={home:'ana_sayfa_sosyopix_ux_e_ticaret',products:'t_m_r_nler',product:'r_n_detay_klasik_bej_hat_ra_defteri',photos:'foto_raf_bask_st_dyosu_sosyopix_ux',letter:'mektup_at_lyesi_sosyopix_ux_e_ticaret',login:'giri_yap_sosyopix_ux_e_ticaret',register:'kay_t_ol_sosyopix_ux_e_ticaret',cart:'sepet_ve_deme_sosyopix_ux_e_ticaret',account:'hesab_m_ve_sipari_takibi_sosyopix_ux_e_ticaret','admin-login':'y_netim_paneli_giri_i_sosyopix_ux',admin:'admin_genel_bak_sosyopix_ux_e_ticaret','admin-products':'admin_r_n_ve_stok_y_netimi_sosyopix_ux_e_ticaret','admin-print':'admin_bask_merkezi_sosyopix_ux_e_ticaret'};
const targets={home:'/',products:'/urunler',product:'/urun',photos:'/fotograf-baski',letter:'/mektup-atolyesi',login:'/giris',register:'/kayit',cart:'/sepet',account:'/hesabim','admin-login':'/admin/giris',admin:'/admin','admin-products':'/admin/urunler','admin-print':'/admin/baski'};
const buildDirectory=path.resolve('dist');if(path.dirname(buildDirectory)!==process.cwd())throw Error('Unexpected build directory');await fs.rm(buildDirectory,{recursive:true,force:true});
await fs.mkdir('dist/pages',{recursive:true});await fs.mkdir('dist/assets',{recursive:true});
const catalogDoc=load(await fs.readFile('ui/'+routes.products+'/code.html','utf8'));
const catalog=[];
catalogDoc('main h3').each((i,e)=>{const h=catalogDoc(e),card=h.parent().parent().parent();const title=h.text().trim();const priceText=card.text().match(/([\d.]+,\d{2})\s*(?:₺|TL)/g)||[];const vals=priceText.map(x=>Math.round(Number(x.replace(/[^\d,]/g,'').replace(',','.'))*100));const category=h.prev().text().trim();catalog.push({id:'p'+(i+1),slug:'urun-'+(i+1),title,category,price:Math.min(...vals.filter(x=>x>0)),stock:0,image:card.find('img').first().attr('src')||'',description:title});});
for(const p of catalog){if(!Number.isFinite(p.price))throw Error('Missing price: '+p.title);}
// UI prices are retained; stock starts at zero until the owner confirms inventory.
await fs.writeFile('src/catalog.json',JSON.stringify(catalog,null,2));
const quote=s=>"'"+String(s).replaceAll("'","''")+"'";
await fs.writeFile('migrations/0002_catalog.sql',catalog.map(p=>'INSERT OR IGNORE INTO products(id,slug,title,category,price,stock,image,description) VALUES('+[p.id,p.slug,p.title,p.category,p.price,p.stock,p.image,p.description].map(x=>typeof x==='number'?x:quote(x)).join(',')+');').join('\n'));
const storeHeader=await fs.readFile('src/store-header.html','utf8');
const headerFonts=['https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap','https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap'];
function standardizeChrome($){
  const main=$('body > main').first();if(!main.length)throw Error('Page main missing');
  main.prevAll().remove();main.before(storeHeader);main.removeClass('pt-40 pt-32');
  $('footer').replaceWith(sharedFooter());
  for(const href of headerFonts)if(!$('link').toArray().some(e=>$(e).attr('href')===href))$('head').append('<link rel="stylesheet" href="'+href+'">');
  $('head').append('<link rel="stylesheet" href="/assets/store-chrome.css"><link rel="stylesheet" href="/assets/customer-spacing.css"><link rel="stylesheet" href="/assets/store-theme.css">');
}
const documents=[];let config;
function linkFor(label){const information=informationLink(label);if(information)return information;if(/Ana Sayfa|Anı Defterim/.test(label))return '/';if(/Yönetim|Genel Bakış/.test(label))return '/admin';if(/Baskı Merkezi/.test(label))return '/admin/baski';if(/Ürün.*Stok/.test(label))return '/admin/urunler';if(/Sipariş|Hesabım|Profil|Adreslerim|Favorilerim/.test(label))return '/hesabim';if(/Sepet|shopping_bag|shopping_cart/.test(label))return '/sepet';if(/Giriş|Giris|login/.test(label))return '/giris';if(/Kayıt|Üye Ol|Hesap Oluştur/.test(label))return '/kayit';if(/Mektup|Mühür/.test(label))return '/mektup-atolyesi';if(/Fotoğraf|Polaroid|Baskı/.test(label))return '/fotograf-baski';if(/Defter|Albüm|Kişiselleştir/.test(label))return '/urun';if(/Ürün|Koleksiyon|Kategori|Keşfet|Sticker|Hediye|Takvim|Çok Satan|Tümünü|Çerçeve|Aksesuar/.test(label))return '/urunler';return '/bilgi';}
for(const [page,dir] of Object.entries(routes)){
if(page.startsWith('admin'))continue;
const $=load(await fs.readFile('ui/'+dir+'/code.html','utf8'));
const script=$('#tailwind-config').text();if(!config&&script){const context={tailwind:{}};vm.runInNewContext(script,context);config=context.tailwind.config;}
$('script').remove();$('*').each((_,e)=>{for(const key of Object.keys(e.attribs||{}))if(/^on/i.test(key))$(e).removeAttr(key);});
$('head').append('<link rel="stylesheet" href="/assets/site.css"><link rel="stylesheet" href="/assets/app.css"><script src="/assets/app.js" defer></script>');$('body').attr('data-page',page);$('title').text(({home:'Anı Defterim',products:'Tüm Ürünler',product:'Ürün Detayı',photos:'Fotoğraf Baskı Stüdyosu',letter:'Mektup Atölyesi',login:'Giriş Yap',register:'Hesap Oluştur',cart:'Sepetim',account:'Hesabım','admin-login':'Yönetici Girişi',admin:'Atölye Yönetimi','admin-products':'Ürün ve Stok Yönetimi','admin-print':'Baskı Merkezi'}[page])+' — Anı Defterim');
$('a').each((_,e)=>{if(( $(e).attr('href')||'').startsWith('/admin')||/Yönetim|Baskı Merkezi/.test($(e).text())){$(e).remove();return;}const a=$(e),href=a.attr('href')||'#';if(href==='#'||href.startsWith('javascript:'))a.attr('href',linkFor(a.text().trim()||a.attr('title')||''));});
$('footer').find('a').each((_,e)=>{$(e).attr('href',linkFor($(e).text()));});
// Remove fabricated support numbers, historic copyright and demonstration trust claims.
$('a').filter((_,e)=>$(e).text().includes('0850')).attr('href','tel:'+store.phoneHref).text('Destek: '+store.phone);
$('body').html($('body').html().replace(/©\s*2024/g,'© 2026').replace(/Anı Defterim Tic\. Ltd\. Şti\./g,'Anı Defterim').replace(/256-Bit SSL/g,'HTTPS').replace(/%100 Güvenli Alışveriş/g,'Şifreli bağlantı'));
$('form').removeAttr('onsubmit');$('footer form').attr('data-newsletter','');
$('form').filter((_,e)=>$(e).find('input[type=email]').length&&!$(e).find('input[type=password]').length&&!['cart'].includes(page)).attr('data-newsletter','');
$('header form').removeAttr('data-newsletter').attr('data-search','');
$('header input[type=text]').attr('data-search-input','');
$('header button').filter((_,e)=>/^(Bul|Ara|search)$/.test($(e).text().trim())).attr('data-search-button','');
$('header a').filter((_,e)=>/shopping_bag|shopping_cart|Sepetim/.test($(e).text())).attr('data-cart-link','');
$('header a').filter((_,e)=>/Giriş Yap|Hesabım/.test($(e).text())).attr('data-account-link','');
$('header button').filter((_,e)=>/Hesabım/.test($(e).text())).attr('data-account-link','').text('Hesabım');
$('a').filter((_,e)=>$(e).attr('title')==='Favorilerim').attr('href','/urunler?favorites=1');
if(page==='home'||page==='products'){
const nodes=page==='products'?$('main h3'):$('#cok-satanlar h3');
nodes.each((i,e)=>{const h=$(e);let card=h.parents().filter((_,x)=>$(x).find('button').length>=2).first();if(!card.length)return;const p=catalog[page==='products'?i:Math.min(i,3)];if(!p)return;card.attr('data-product-card',p.id);h.wrap('<a href="/urun?id='+p.id+'"></a>');let shown=false;card.find('*').filter((_,x)=>$(x).children().length===0&&/\d[\d.,]*\s*₺/.test($(x).text())).each((_,x)=>{if(!shown){$(x).attr('data-live-price',p.id).text((p.price/100).toFixed(2).replace('.',',')+' ₺');shown=true;}else $(x).remove();});card.find('button').each((_,b)=>{const t=$(b).text();if(/Sepete|Kişiselleştir|Yükle/.test(t))$(b).attr('data-add',p.id);else if(/favorite/.test(t))$(b).attr('data-favorite',p.id);});});
const categories={'Tümü':'','Anı Defteri':'Anı Defteri','Baskı Paketleri':'Fotoğraf Baskısı','Polaroid & Baskı':'Fotoğraf Baskısı','Mektup Setleri':'Mektup Atölyesi','Mektup Seti':'Mektup Atölyesi','Sticker & Washi Tape':'Sticker & Washi'};
$('button').each((_,e)=>{const key=$(e).text().trim();if(key in categories)$(e).attr('data-filter-category',categories[key]);});
if(page==='products')$('select').first().attr('data-sort-products','');
if(page==='products')$('h1').next().attr('data-product-count','');
}
if(page==='login'||page==='admin-login'){
const form=$('input[type=password]').first().closest('form').attr('data-auth','login');form.find('input[type=password]').attr('minlength','10');form.find('input[type=tel]').closest('div').remove();$('#twoFaContainer').remove();$('button').filter((_,e)=>/Google|Apple|SMS ile/.test($(e).text())).remove();
}
if(page==='register'){$('#registerForm').attr('data-auth','register');$('#password').attr('minlength','10').attr('placeholder','En az 10 karakterli şifre');$('button').filter((_,e)=>/Google ile|Apple ile/.test($(e).text())).remove();$('#promoConsent').removeAttr('checked');}
if(['login','register','admin-login'].includes(page)){
  $('[data-auth]').after('<section class="mt-5 flex flex-col items-center gap-3" aria-label="Google ile giriş"><p class="text-sm text-on-surface-variant">veya Google hesabınızla devam edin</p><div id="google-signin-button" style="min-height:44px"></div><p id="google-signin-status" role="status" class="text-sm text-center"></p></section>');
}
if(page==='cart'){$('main').first().html(renderCartPage());$('main').slice(1).remove();$('head').append('<link rel="stylesheet" href="/assets/cart.css">');}
if(page==='account'){$('main').first().html('<div class="max-w-7xl mx-auto px-4 py-10"><div class="flex justify-between items-center mb-8"><div><h1 id="account-name" class="text-3xl font-bold">Hesabım</h1><p id="account-email" class="mt-2"></p></div><button data-logout class="ad-secondary">Çıkış Yap</button></div><h2 class="text-2xl font-bold mb-5">Siparişlerim</h2><div id="order-list" class="space-y-5"></div><h2 class="text-2xl font-bold mt-10 mb-5">Atölye Taslaklarım</h2><div id="draft-list"></div></div>');$('main').slice(1).remove();}
if(page.startsWith('admin')&&page!=='admin-login'){
$('main').first().html('<div class="max-w-7xl mx-auto px-4 py-10"><div class="flex justify-between flex-wrap gap-4 mb-7"><h1 class="text-3xl font-bold">'+({'admin':'Atölye Yönetimi','admin-products':'Ürün ve Stok Yönetimi','admin-print':'Baskı Merkezi'}[page])+'</h1><button class="ad-secondary" data-logout>Çıkış Yap</button></div><nav class="flex flex-wrap gap-3 mb-7"><a class="ad-secondary" href="/admin">Genel Bakış</a><a class="ad-secondary" href="/admin/urunler">Ürün ve Stok</a><a class="ad-secondary" href="/admin/baski">Baskı Merkezi</a></nav><div id="admin-content"></div></div>');$('main').slice(1).remove();
}
if(page==='photos'){$('main').first().attr('class','ps-page-main').html(renderPhotoStudio());$('main').slice(1).remove();$('head').append('<link rel="stylesheet" href="/assets/photo-studio.css"><script type="module" src="/assets/photo-crop.mjs"></script>');}
if(page==='product'){$('h1').first().attr('data-product-title','');$('button').filter((_,e)=>/Kişiselleştir.*Sepete/.test($(e).text())).attr('data-add-detail','');$('button').filter((_,e)=>/^(20x20|25x25|30x30)/.test($(e).text().trim())).attr('data-option','size');$('button').filter((_,e)=>/^(40|60|80) Sayfa/.test($(e).text().trim())).attr('data-option','pages');$('button').filter((_,e)=>/^(Sıcak Krem|Kar Beyaz|Kraft)$/.test($(e).text().trim())).attr('data-option','paper');$('button').filter((_,e)=>/^(Altın Yaldız|Gümüş Yaldız|Lazer Kazıma)$/.test($(e).text().trim())).attr('data-option','foil');$('h1').first().after('<div id="live-product-price" class="text-2xl font-bold text-primary my-3"></div>');}
if(page==='letter'){$('main').first().attr('class','lw-main').html(renderLetterWorkshop());$('main').slice(1).remove();$('head').append('<link rel="stylesheet" href="/assets/letter-workshop.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@400;600&display=swap"><script src="/assets/letter-workshop.js" defer></script>');}
if(page==='products'){
const aside=$('aside').first();if(aside.length)aside.html('<div class="ad-panel"><h2 class="font-bold mb-4">Filtreler</h2><label>En Az Fiyat (TL)<input id="min-price" type="number" min="0" value="0"></label><label class="block mt-4">En Çok Fiyat (TL)<input id="max-price" type="number" min="0" placeholder="Sınır yok"></label><label class="flex gap-2 mt-4"><input id="in-stock" type="checkbox">Yalnızca Stoktakiler</label><button class="ad-button mt-4" id="apply-price">Uygula</button><button class="ad-secondary mt-3" id="clear-filters">Temizle</button></div>');
$('button').filter((_,e)=>/^(chevron_left|chevron_right|1|2|3|4|12)$/.test($(e).text().trim())).parent().filter((_,e)=>$(e).find('button').length>3).remove();
$('*').filter((_,e)=>$(e).children().length===0&&/148 sonuç/.test($(e).text())).attr('data-result-count','').text('8 ürün listeleniyor');
}

if(['home','products','product','login','register'].includes(page)){$('main').first().attr('class','w-full').html(renderStorefront(page));$('main').slice(1).remove();$('head').append('<link rel="stylesheet" href="/assets/storefront.css">');if(['home','products','product'].includes(page))$('head').append('<script src="/assets/storefront-client.js" defer></script>');}
// All shared search, newsletter and logout controls have real handlers.
$('button').filter((_,e)=>/Çıkış Yap/.test($(e).text())).attr('data-logout','');
if(['login','register','admin-login'].includes(page))$('head').append('<script src="/assets/google-client.js" defer></script>');
$('footer').replaceWith(sharedFooter());$('head').append('<link rel="stylesheet" href="/assets/info.css">');standardizeChrome($);$('body').html($('body').html().replace(/0850 300 00 00|0850 305 45 45/g,store.phone));
$('body').append('<div id="ad-toast" role="status" aria-live="polite" hidden></div>');
$('head').append('<link rel="stylesheet" href="/assets/store-content.css"><link rel="stylesheet" href="/assets/photo-banner.css"><link rel="stylesheet" href="/assets/editorial-banners.css"><link rel="stylesheet" href="/assets/lotus-widget.css"><script src="/assets/lotus-widget.js" defer></script>');
$('head').append('<link rel="stylesheet" href="/assets/analytics.css"><script src="/assets/meta-pixel.js" defer></script><script src="/assets/analytics.js" defer></script>');const html=applySeo($.html(),seoMeta(targets[page]));documents.push(html);await fs.writeFile('dist/pages/'+page+'.html',html);
}
const base=load(documents[0]);const sharedHead=base('head').html();
for(const page of infoPages){const html='<!doctype html><html lang="tr"><head>'+sharedHead+'</head><body class="font-body text-on-surface antialiased" style="background:#fafbf6" data-page="information">'+storeHeader+renderInformationMain(page)+sharedFooter()+'<div id="ad-toast" role="status" aria-live="polite" hidden></div></body></html>';const $=load(html);if(page.kind==='mail-club')$('head').append('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@600;700&amp;family=Work+Sans:wght@400;500;600;700&amp;display=swap"><link rel="stylesheet" href="/assets/mail-club.css">');$('title').text(page.label+' — Anı Defterim');$('head').append('<meta name="description" content="'+page.intro.replaceAll('"','&quot;')+'"><link rel="canonical" href="https://aniidefterim.com'+page.path+'">');const output=applySeo($.html(),seoMeta(page.path,seoMain[page.path]||{title:page.label+' | Anı Defterim',description:page.intro}));documents.push(output);await fs.writeFile('dist/pages/'+page.path.slice(1)+'.html',output);}
Object.assign(config.theme.extend.colors,{
 primary:'#5e1929','primary-container':'#7b2d40','primary-fixed':'#f0dde2','on-primary':'#ffffff',secondary:'#676e32','secondary-container':'#ecefdc','on-secondary':'#ffffff','on-secondary-container':'#454b20',surface:'#fafbf6','surface-dim':'#e5e7d9','surface-bright':'#fafbf6','surface-container-lowest':'#ffffff','surface-container-low':'#f2f3e9','surface-container':'#eceee1','surface-container-high':'#e5e8d7','surface-container-highest':'#dde1ce','on-surface':'#272b23','on-surface-variant':'#5d6452',outline:'#80876f','outline-variant':'#cbd0b9','discount-tag':'#5e1929','free-shipping-bg':'#f0f2e4','free-shipping-text':'#676e32','border-warm':'#dedfd3',background:'#fafbf6','on-background':'#272b23'
});
const css=await postcss([tailwind({...config,content:documents.map(raw=>({raw,extension:'html'})).concat([{raw:await fs.readFile('src/client.mjs','utf8'),extension:'html'}]),corePlugins:{preflight:true}})]).process('@tailwind base;@tailwind components;@tailwind utilities;',{from:undefined});
await fs.writeFile('dist/assets/site.css',css.css);await fs.copyFile('src/store-content.css','dist/assets/store-content.css');
await fs.writeFile('dist/assets/app.js',bannerSharedCode+'\n'+await fs.readFile('src/banner-carousel.js','utf8')+'\n'+await fs.readFile('src/store-content-client.js','utf8')+'\n'+(await fs.readFile('src/workshop-pricing.mjs','utf8')).replace(/^import .*;\r?\n/gm,'').replace(/^export /gm,'')+'\n'+(await fs.readFile('src/product-kind.mjs','utf8')).replace(/^export /gm,'')+'\n'+(await fs.readFile('src/product-options.mjs','utf8')).replace(/^import .*;\r?\n/gm,'').replace(/^export /gm,'')+'\n'+await fs.readFile('src/client-telemetry.js','utf8')+'\n'+await fs.readFile('src/product-options-client.js','utf8')+'\n'+await fs.readFile('src/client.mjs','utf8'));await fs.copyFile('src/app.css','dist/assets/app.css');await fs.copyFile('src/google-client.js','dist/assets/google-client.js');await fs.copyFile('src/info.css','dist/assets/info.css');await fs.copyFile('src/photo-studio.css','dist/assets/photo-studio.css');await fs.copyFile('src/store-chrome.css','dist/assets/store-chrome.css');await fs.copyFile('src/letter-workshop.css','dist/assets/letter-workshop.css');await fs.copyFile('src/letter-workshop.js','dist/assets/letter-workshop.js');await fs.copyFile('src/storefront.css','dist/assets/storefront.css');await fs.copyFile('src/storefront-client.js','dist/assets/storefront-client.js');
await fs.copyFile('src/photo-crop.mjs','dist/assets/photo-crop.mjs');await fs.copyFile('src/photo-crop-geometry.mjs','dist/assets/photo-crop-geometry.mjs');
await fs.copyFile('src/customer-spacing.css','dist/assets/customer-spacing.css');await fs.copyFile('src/store-theme.css','dist/assets/store-theme.css');
console.log('Built '+documents.length+' UI pages and '+catalog.length+' catalog products.');

for(const name of ['brand-mark.svg','social-card.png','brand-logo.jpg'])await fs.copyFile('src/'+name,'dist/assets/'+name);

for(const name of ['analytics.js','analytics.css','meta-pixel.js','lotus-widget.js','lotus-widget.css','mail-club.css'])await fs.copyFile('src/'+name,'dist/assets/'+name);

await fs.copyFile('src/cart.css','dist/assets/cart.css');

await fs.copyFile('src/photo-banner.css','dist/assets/photo-banner.css');await fs.cp('src/photo-banner-fonts','dist/assets/photo-banner-fonts',{recursive:true});

await fs.copyFile('src/editorial-banners.css','dist/assets/editorial-banners.css');await fs.cp('src/banner-images','dist/assets/banner-images',{recursive:true});
await import('./build-design.mjs');
