import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {load} from 'cheerio';
import postcss from 'postcss';
import tailwind from 'tailwindcss';
import {infoRoutes} from '../src/info-routes.mjs';
import {editorialChrome} from './editorial-chrome.generated.mjs';
const sourceRoot='design/stitch-source/stitch_website_page_structure_analysis';
const originals={};for(const name of ['photos','letter','cart','account',...new Set(Object.values(infoRoutes))])originals[name]=load(await fs.readFile('dist/pages/'+name+'.html','utf8'));
const catalog=JSON.parse(await fs.readFile('src/catalog.json','utf8'));
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const templates={photos:'foto_raf_bask_st_dyosu',letter:'mektup_at_lyesi',product:'r_n_detay',products:'t_m_r_nler',notebooks:'an_defterleri',cart:'sepetim',account:'hesab_m_sipari_takibi',auth:'giri_yap_ye_ol',club:'mail_kul_p_anadolu_mektuplar',gift:'hediye_rehberi',about:'hakk_m_zda_kurumsal_sipari',information:'yard_m_kargo_yasal_ko_ullar'};
const routePages={'/':'editorial-home','/urunler':'stitch-products','/urun':'stitch-product','/fotograf-baski':'stitch-photos','/mektup-atolyesi':'stitch-letter','/sepet':'stitch-cart','/hesabim':'stitch-account','/giris':'stitch-login','/kayit':'stitch-register'};
const routes={products:'/urunler',product:'/urun',photos:'/fotograf-baski',letter:'/mektup-atolyesi',cart:'/sepet',account:'/hesabim',login:'/giris',register:'/kayit'};
for(const [url,name] of Object.entries(infoRoutes))routePages[url]='stitch-'+name;
let cssConfig;const documents=[];
const commonHeader=editorialChrome.header.replaceAll('/urunler?category=An%C4%B1%20Defteri','/ani-defteri').replaceAll('/urunler?category=Anı%20Defteri','/ani-defteri');
const commonFooter=editorialChrome.footer.replaceAll('/urunler?category=Anı%20Defteri','/ani-defteri');
function link(href){
 if(!href)return '/';if(/^(mailto:|tel:|\/)/.test(href))return href;
 const h=href.toLocaleLowerCase('tr');
 const mappings=[['home-editorial','/'],['fotograf-baski','/fotograf-baski'],['ani-defteri','/ani-defteri'],['urun-detay','/urun'],['urundetay','/urun'],['urunler','/urunler'],['mektup-atolyesi','/mektup-atolyesi'],['mail-club','/mail-club'],['hediye-rehberi','/hediye-rehberi'],['giris-kayit','/giris'],['hesabim','/hesabim'],['yardim-yasal','/bilgi'],['kurumsal-hakkimizda','/hakkimizda'],['sepet','/sepet']];
 for(const [match,target]of mappings)if(h.includes(match))return target;
 return {'#gizlilik':'/gizlilik','#kvkk':'/kvkk','#cerez':'/cerez-politikasi','#mesafeli-satis':'/mesafeli-satis-sozlesmesi','#on-bilgilendirme':'/on-bilgilendirme','#iade':'/iade-ve-degisim','#sifremi-unuttum':'/iletisim'}[href]||href;
}
function radioCards(html){const $=load('<div>'+html+'</div>');$('.ps-mini-frame,.ps-surface-sample,.ps-tone-sample,.ps-option-art').remove();return $('body>div').html();}
function keepChildren($old,selector,remove){const box=$old(selector).first().clone();box.find(remove).remove();return box.html();}
function wirePhotos($){
 const old=originals.photos,section=$('main>section').first(),left=section.children('div').first(),steps=left.children('div');
 steps.eq(0).attr('id','st-print-sizes').html(steps.eq(0).children().first().toString()+keepChildren(old,'.ps-sizes','.ps-section-heading'));
 steps.eq(1).attr('id','st-print-upload').html(steps.eq(1).children().first().toString()+keepChildren(old,'[aria-labelledby=upload-title]','.ps-section-heading'));
 steps.eq(1).children().first().find('span').last().attr('id','photo-count');
 steps.eq(2).attr('id','st-print-options').html(steps.eq(2).children().first().toString()+keepChildren(old,'[aria-labelledby=personalize-title]','.ps-section-heading'));
 for(const [index,id]of ['size-title','upload-title','personalize-title'].entries())steps.eq(index).find('h2').first().attr('id',id);
 steps.eq(2).find('.ps-fieldset').wrapAll('<div class="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg st-print-finishes"></div>');
 section.find('aside').attr('class',section.find('aside').attr('class')+' ps-summary').html(old('.ps-summary').html());
 $('main').append(old('#photo-crop-dialog').toString());
 $('main').addClass('st-print-page');
}
function wireLetter($){
 const old=originals.letter,section=$('main>section').first(),left=section.children('div').first(),steps=left.children('div');
 const third=steps.eq(2).children('div');
 for(const [target,id] of [[steps.eq(0),'letter-writing'],[steps.eq(1),'letter-paper'],[third.eq(0),'letter-seal'],[third.eq(1),'letter-extras']]){
  const heading=target.children().first().toString();target.attr('id',id).html(heading+keepChildren(old,'#'+id,'.lw-card-heading,h2'));
 }
 $('#letter-writing').prepend('<p id="letter-local-status" role="status" class="st-muted"></p>');
 section.find('aside').addClass('lw-sidebar st-letter-aside').html(old('.lw-sidebar').html());
 $('main').append(old('#letter-preview-dialog').toString()).addClass('letter-workshop st-letter-page');
 $('main').attr('data-letter-workshop','');
}
function wireCatalog($,books){
 $('main').attr('data-st-catalog',books?'notebooks':'all');
 const grid=$('#'+(books?'notebook-grid':'all-grid'));if(!grid.length)throw Error('Catalog grid missing');grid.attr('id','st-product-grid').html('<p role="status">Ürünler yükleniyor…</p>');
 $('#'+(books?'nb-count':'all-count')).attr('id','st-result-count');
 $('aside').attr('id','st-filters').prepend('<button type="button" data-st-filter-toggle aria-expanded="false" class="st-mobile-filter">Filtrele <span>⌄</span></button>');
 $('aside').children().not('[data-st-filter-toggle]').wrapAll('<div id="st-filter-content"></div>');
 $('#st-filter-content').prepend('<label class="st-field">Ürün ara<input type="search" id="st-search" placeholder="Ürün adı veya kodu"></label>');
 $('aside input[type=checkbox]').attr('data-st-filter','');
 $('aside').append('<label class="st-check"><input type="checkbox" id="st-only-stock"> Yalnız stoktakiler</label>');
 const sort=$('main select').first().attr('id','st-sort');sort.append('<option value="name">Ürün adı: A–Z</option>');
 $('aside button').not('[data-st-filter-toggle]').attr('data-st-reset','');
}
function wireProduct($){
 const section=$('main>section').first();section.children('div').first().attr('id','st-product-gallery').html('<p>Ürün görselleri yükleniyor…</p>');
 section.children('div').eq(1).attr('id','st-product-details').html('<p>Ürün yükleniyor…</p>');
 $('main article').first().parent().attr('id','st-related').empty();
}
function wireCart($){
 const old=originals.cart,left=$('main .lg\\:col-span-8').first(),aside=$('main aside');
 left.html('<div id="cart-items" aria-live="polite"></div>'+old('#checkout-form').toString()).addClass('st-cart-items');
 const title=$('main h1').parent();title.children('span').attr('id','st-cart-count').text('');
 title.after('<p id="cart-minimum-notice" role="status" hidden></p>');
 aside.html('<h2 class="font-headline text-headline-lg">Sipariş Özeti</h2><p id="st-shipping-progress" class="st-notice"></p>'+old('#coupon-form').toString()+'<div id="cart-totals" aria-live="polite"></div><a class="st-primary" href="#checkout-form">Teslimat bilgilerine geç →</a><p class="st-muted">Teslimat bilgilerini kontrol ederek güvenli ödeme adımına geçebilirsin.</p>');
 $('main').addClass('st-cart-page');
}
function wireAccount($){
 const order=$('#order-list'),draft=$('#draft-list');order.html('<h1 class="font-display text-display-lg-mobile lg:text-display-lg">Siparişlerim &amp; Takip</h1><h2 id="account-name" class="font-title text-title-lg"></h2><p id="account-email" class="st-muted"></p><div id="order-list" aria-live="polite"></div>').removeAttr('id');
 draft.html('<h2 class="font-headline text-headline-lg">Atölye Taslaklarım</h2><div id="draft-list"></div>').removeAttr('id');
 $('main aside a').filter((_,a)=>$(a).text().includes('Çıkış')).replaceWith('<button type="button" data-logout class="st-text-button">Çıkış Yap</button>');
 $('main aside a').filter((_,a)=>$(a).text().includes('Favori')).attr('href','/urunler?favorites=1');
}
function wireAuth($,register){
 const login=$('#panel-login form').attr('data-auth','login');$('#auth-email').attr('id','login-email');$('label[for=auth-email]').attr('for','login-email');$('#auth-password').attr('id','login-password');$('label[for=auth-password]').attr('for','login-password');
 login.find('input[type=checkbox]').closest('label').remove();login.find('a[href="/hesabim"]').replaceWith('<button type="submit" class="st-primary">Giriş yap</button>');
 const reg=$('#panel-register form').attr('data-auth','register');for(const [old,id]of [['reg-name','fullName'],['reg-email','email'],['reg-password','password']]){$('#'+old).attr('id',id);$('label[for="'+old+'"]').attr('for',id);}
 reg.find('input[type=checkbox]').attr('id','termsConsent').attr('required','');reg.find('label').last().find('span').html('<a href="/uyelik-kosullari">Üyelik koşullarını</a> ve <a href="/kvkk">KVKK aydınlatma metnini</a> okudum, kabul ediyorum.');
 reg.append('<input id="phone" type="hidden" value="">');reg.find('a[href="/hesabim"]').replaceWith('<button type="submit" class="st-primary">Hesap oluştur</button>');
 $('main input:not([type=checkbox]):not([type=hidden])').attr('required','');$('main input[type=password]').attr('minlength','10').attr('maxlength','128');$('#password').attr('placeholder','En az 10 karakter');
 $('main form').append('<p class="st-auth-error" role="alert"></p>');
 $('#panel-'+(register?'register':'login')+' .st-auth-error').attr('id','sf-auth-error');
 $('#panel-register').removeClass('hidden').attr('hidden',register?null:'');$('#panel-login').attr('hidden',register?'':null);
 $('#tab-login').attr('aria-selected',String(!register));$('#tab-register').attr('aria-selected',String(register));
 $('#panel-register').after('<section aria-label="Google ile giriş" class="st-google-auth"><p class="st-muted">veya Google hesabınla devam et</p><div id="google-signin-button"></div><p id="google-signin-status" role="status"></p></section>');
 $('head').append('<script src="/assets/google-client.js" defer></script>');
 $('main a[href="/iletisim"]').text('Hesabıma erişemiyorum');
}
function wireClub($){
 $('button').filter((_,b)=>/ABONELİĞİ BAŞLAT/.test($(b).text())).replaceWith('<a class="st-primary" data-design-club-buy href="#st-club-waitlist">Satın al →</a>');
 // No recurring card charge is offered by this backend. Keep the real one-month terms.
 $('main p').filter((_,p)=>/otomatik|yenile/.test($(p).text().toLocaleLowerCase('tr'))).each((_,p)=>{if(/otomatik ödeme|otomatik yenile|kartınızdan/.test($(p).text()))$(p).text('Bu ürün bir aylık fiziksel mektup içindir. Otomatik yenileme veya düzenli kart çekimi yapılmaz.');});
 $('main').append('<section id="st-club-waitlist" class="max-w-7xl mx-auto px-page-margin py-section"><h2 class="font-headline text-headline-lg">Mail Kulüp haber listesi</h2><form data-mail-club class="st-inline-form"><label>E-posta adresin<input type="email" name="email" required maxlength="254" autocomplete="email"></label><label class="st-check"><input type="checkbox" name="consent" required> Mail Kulüp duyurularını e-posta ile almak istiyorum.</label><input type="text" name="website" tabindex="-1" autocomplete="off" hidden><button class="st-primary" type="submit">Kaydol</button><p role="status" data-club-status></p></form></section><dialog id="st-club-preview" class="st-preview-dialog"><h2>Mail Kulüp · Bir aylık fiziksel mektup</h2><p data-st-club-price></p><p>Kargo dahil · Her ayın ilk iş günü kargoya verilir.</p><p>Otomatik yenileme veya düzenli kart çekimi yoktur.</p><p class="st-notice">Staging önizlemesi: gerçek ödeme başlatılmaz.</p><button type="button" data-st-club-close class="st-secondary">Kapat</button></dialog>');
 $('a[href="/mail-club-on-kayit"]').attr('href','#st-club-waitlist');
 $('main').attr('data-st-club-page','');
 $('main *').filter((_,el)=>!$(el).children().length&&/₺500(?:,00)?/.test($(el).text())).attr('data-st-monthly','');
}
function wireGift($){
 $('main').attr('data-st-gift','');$('#wiz-title').text('Seçimlerine uygun ürünler yükleniyor…');$('#wiz-img').attr('src',catalog[0].image);$('#wiz-price,#wiz-desc').text('');
 $('#blog-list article').each((i,a)=>{$(a).find('a').attr('href',['/ani-defteri','/mektup-gonder','/fotograf-kalite-kilavuzu','/kargo-ve-teslimat','/mail-club','/fotograf-baski'][i%6]);});
}
function wireInfo($,name){
 const old=originals[name],hero=old('.info-hero'),article=old('.info-article');
 const title=hero.find('h1').text()||old('h1').first().text();
 const body=article.length?article.html():old('.info-hub-grid').toString();
 $('main').html('<section class="max-w-7xl mx-auto px-page-margin py-section"><nav class="st-breadcrumb"><a href="/">Ana sayfa</a> / <a href="/bilgi">Yardım &amp; Bilgi</a></nav><div class="st-info-heading"><h1 class="font-display text-display-lg-mobile lg:text-display-lg">'+e(title)+'</h1><p class="st-muted">'+e(hero.find('.info-lead').text())+'</p></div><div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start"><aside class="lg:col-span-3 st-info-nav">'+old('.info-sidebar').html()+'</aside><article class="lg:col-span-9 st-info-article">'+body+'</article></div></section>');
}
const pages=[['photos','photos'],['letter','letter'],['product','product'],['products','products'],['cart','cart'],['account','account'],['login','auth'],['register','auth'],...Object.entries(infoRoutes).map(([url,name])=>[name,name==='ani-defteri'?'notebooks':name==='mail-club'?'club':name==='hediye-rehberi'?'gift':['hakkimizda','kurumsal-siparis'].includes(name)?'about':'information'])];
for(const [name,template]of pages){
 const $=load(await fs.readFile(path.join(sourceRoot,templates[template],'code.html'),'utf8'));
 if(!cssConfig){const script=$('#tailwind-config').text();const context={};vm.createContext(context);vm.runInContext(script,context,{timeout:1000});cssConfig=JSON.parse(JSON.stringify(context.tailwind.config));}
 $('script,iframe,object,embed,meta[http-equiv=refresh]').remove();$('*').each((_,el)=>{for(const key of Object.keys(el.attribs||{}))if(/^on/i.test(key))$(el).removeAttr(key);});
 $('body').removeAttr('data-stitch-vh').removeClass('min-h-[1024px]').attr('data-page',name==='login'?'login':name==='register'?'register':routes[name]?name:'information').attr('data-stitch-page',name).addClass('stitch-page');
 $('body>div.bg-secondary').replaceWith(editorialChrome.announcement);$('header').replaceWith(commonHeader);$('footer').replaceWith(commonFooter);
 $('a').each((_,a)=>$(a).attr('href',link($(a).attr('href'))));
 for(const image of $('img').toArray()){
  const img=$(image),src=img.attr('src')||'',alt=img.attr('alt')||'';
  if(src.startsWith('data:image/')){const m=src.match(/^data:image\/(png|jpeg|webp);base64,(.+)$/s);if(!m)throw Error('Unsupported image');const filename='stitch-'+crypto.createHash('sha256').update(m[2]).digest('hex').slice(0,16)+'.'+m[1];await fs.writeFile('dist/assets/'+filename,Buffer.from(m[2],'base64'));img.attr('src','/assets/'+filename);}
  else if(src.startsWith('https:')){const p=catalog.find(p=>alt.includes(p.title.split(' ').slice(0,2).join(' ')))||catalog.find(p=>/fotoğraf|baskı|polaroid/i.test(alt)?p.id==='p2':/mektup|zarf/i.test(alt)?p.id==='p3':/sticker|washi/i.test(alt)?p.id==='p4':p.id==='p1');img.attr('src',/anadolu|iznik|mail kul/i.test(alt)?'/assets/banner-images/mailclub-anatolia.png':p.image);}
  img.attr('decoding','async').attr('loading','lazy');
 }
 // Demo ratings are not real customer reviews.
 $('.material-symbols-outlined').filter((_,el)=>$(el).text().trim()==='star').parent().remove();
 if(template==='photos')wirePhotos($);if(template==='letter')wireLetter($);if(template==='products'||template==='notebooks')wireCatalog($,template==='notebooks');if(template==='product')wireProduct($);if(template==='cart')wireCart($);if(template==='account')wireAccount($);if(template==='auth')wireAuth($,name==='register');if(template==='club')wireClub($);if(template==='gift')wireGift($);if(template==='information'&&name!=='bilgi')wireInfo($,name);
 if(!$('main h1').length&&template!=='product')$('main').prepend('<div class="max-w-7xl mx-auto px-page-margin pt-gutter-xl"><nav class="st-breadcrumb"><a href="/">Ana sayfa</a> / '+e({photos:'Fotoğraf Baskı Stüdyosu',letter:'Mektup Atölyesi',products:'Tüm Ürünler','ani-defteri':'Anı Defterleri',hakkimizda:'Hakkımızda','kurumsal-siparis':'Kurumsal Sipariş',bilgi:'Yardım ve Koşullar'}[name]||name)+'</nav><h1 class="font-display text-display-lg-mobile lg:text-display-lg mt-gutter-sm">'+e({photos:'Fotoğraf Baskı Stüdyosu',letter:'Mektup Atölyesi',products:'Tüm Ürünler','ani-defteri':'Anı Defterleri',hakkimizda:'Hakkımızda','kurumsal-siparis':'Kurumsal Sipariş',bilgi:'Yardım ve Koşullar'}[name]||name)+'</h1></div>');
 // Remove the breadcrumb strip itself and its heading offset on every template.
 $('main .st-breadcrumb').each((_,el)=>{const next=$(el).next();next.removeClass('mt-gutter-sm');if(next.hasClass('st-info-heading'))next.css('margin-top','0');$(el).remove();});
 if(template==='photos')$('main h1').after('<section class="ps-how" aria-labelledby="ps-how-title"><img src="'+e(catalog.find(p=>p.id==='p2').image)+'" alt="Basılmış fotoğraflardan oluşan örnek bir fotoğraf paketi" width="240" height="160" decoding="async"><div class="ps-how-copy"><div class="ps-how-heading"><h2 id="ps-how-title">Nasıl işliyor?</h2><p>Karelerini seç, sana özel baskı paketini hazırla.</p></div><ol><li><span>01</span><p><strong>Boyut ve adedi seç</strong><small>Hazır paket veya özel adet belirle.</small></p></li><li><span>02</span><p><strong>Fotoğraflarını yükle</strong><small>İstersen kadrajını kırparak düzenle.</small></p></li><li><span>03</span><p><strong>Son dokunuşları ekle</strong><small>Yüzey ve kenarlığı seç, sepete ekle.</small></p></li></ol></div></section>');
 const extraStyles=template==='photos'?'<link rel="stylesheet" href="/assets/photo-studio.css">':template==='letter'?'<link rel="stylesheet" href="/assets/letter-workshop.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@400;600&display=swap">':'';
 $('head').append(extraStyles+'<link rel="stylesheet" href="/assets/stitch.css"><link rel="stylesheet" href="/assets/analytics.css"><script src="/assets/stitch-app.js" defer></script>'+(template==='letter'?'<script src="/assets/letter-workshop.js" defer></script>':'')+(template==='photos'?'<script type="module" src="/assets/photo-crop.mjs"></script>':'')+'<script src="/assets/stitch-client.js" defer></script><script src="/assets/analytics.js" defer></script>');
 $('body').append('<div id="ad-toast" role="status" aria-live="polite" hidden></div>');
 documents.push($.html());await fs.writeFile('dist/pages/stitch-'+name+'.html',$.html());
}
const client=await fs.readFile('design/stitch-client.js','utf8'),extra=await fs.readFile('design/stitch.css','utf8');
const content=[...documents.map(raw=>({raw,extension:'html'})),{raw:client,extension:'js'},{raw:await fs.readFile('src/client.mjs','utf8'),extension:'js'},{raw:await fs.readFile('src/product-options-client.js','utf8'),extension:'js'}];
const css=await postcss([tailwind({...cssConfig,content})]).process('@tailwind base;@tailwind components;@tailwind utilities;',{from:undefined});
await fs.writeFile('dist/assets/stitch.css',css.css+'\n'+await fs.readFile('design/editorial-home.css','utf8')+'\n'+extra);await fs.writeFile('dist/assets/stitch-client.js',client);
const core=await fs.readFile('dist/assets/app.js','utf8');if(!core.includes('init().catch('))throw Error('App initialization hook changed');
await fs.writeFile('dist/assets/stitch-app.js',core.replace('init().catch(','init().then(()=>document.dispatchEvent(new CustomEvent("stitch:ready"))).catch('));
await fs.writeFile('design/stitch-routes.generated.mjs','export const stitchRoutes='+JSON.stringify(routePages)+';\n');
console.log('Built '+pages.length+' functional Stitch pages.');
