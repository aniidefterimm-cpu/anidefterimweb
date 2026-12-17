import fs from 'node:fs/promises';
import vm from 'node:vm';
import {load} from 'cheerio';
import postcss from 'postcss';
import tailwind from 'tailwindcss';
const source=await fs.readFile('design/editorial-home-source.html','utf8'),$=load(source);
const catalog=JSON.parse(await fs.readFile('src/catalog.json','utf8')),catalogImage=id=>catalog.find(p=>p.id===id)?.image||'';
const context={};vm.createContext(context);vm.runInContext($('#tailwind-config').text(),context,{timeout:1000});
const config=JSON.parse(JSON.stringify(context.tailwind.config));
$('script').remove();$('*').each((_,e)=>{for(const key of Object.keys(e.attribs||{}))if(/^on/i.test(key))$(e).removeAttr(key);});
$('body').attr('data-page','editorial-home').removeAttr('data-stitch-vh').removeClass('min-h-[1024px]').addClass('min-h-screen');
const targets={
 '#':'/','#siparis-takibi':'/hesabim','#iletisim':'/iletisim','#urunler':'/urunler','#tum-urunler':'/urunler',
 '#fotograf-baski':'/fotograf-baski','#ani-defterleri':'/ani-defteri','#ani-defteri':'/ani-defteri',
 '#mektup-atolyesi':'/mektup-atolyesi','#mektup':'/mektup-atolyesi','#mail-kulup':'/mail-club','#sticker':'/urunler?category=Sticker%20%26%20Washi',
 '#washi-tape':'/urunler?category=Sticker%20%26%20Washi','#hesabim':'/hesabim','#sepetim':'/sepet',
 '#10x15':'/fotograf-baski?size=10x15%20cm','#polaroid':'/fotograf-baski?size=10x15%20cm&border=Polaroid','#a3-poster':'/fotograf-baski?size=A3',
 '#bilgi':'/bilgi','#kargo':'/kargo-ve-teslimat','#iade':'/iade-ve-degisim','#sss':'/sikca-sorulan-sorular','#hakkimizda':'/hakkimizda','#atolyemiz':'/atolyemiz',
 '#kurumsal':'/kurumsal-siparis','#surdurulebilirlik':'/surdurulebilirlik','#gizlilik':'/gizlilik','#kvkk':'/kvkk','#mesafeli-satis':'/mesafeli-satis-sozlesmesi','#guvenli-alisveris':'/guvenli-alisveris'
};
$('a').each((_,e)=>{const a=$(e),href=a.attr('href');if(targets[href])a.attr('href',targets[href]);else if(/^#p\d+$/.test(href))a.attr('href','/urun?id='+href.slice(1));else if(href?.startsWith('#'))throw Error('Unmapped reference '+href);});
const sections=$('main>section');sections.eq(0).find('a').attr('href','/fotograf-baski');
sections.eq(1).addClass('editorial-benefits');
sections.eq(2).addClass('editorial-memory-links');
// Preserve the supplied layout, but replace demonstration products and fabricated reviews.
for(const [index,id] of [[3,'editorial-collection'],[4,'editorial-print-products']]){
 const section=sections.eq(index);section.attr('id',index===3?'koleksiyon':'baski-setleri');
 section.find('article').first().parent().attr('id',id).attr('aria-live','polite').html('<p class="text-body-md text-on-surface-variant">Ürünler yükleniyor…</p>').removeClass('grid-cols-1').addClass('grid-cols-2');
}
// Embedded artwork is copied intact, rather than kept as megabytes of inline markup.
const replacementImages={
 'Profesyonel fotoğraf baskı ve keten anı defteri':catalogImage('p1'),
 '10 x 15 Baskı':catalogImage('p2'),'Polaroid Baskı':catalogImage('p7'),'Anı Defteri':catalogImage('p1'),'A3 Poster Baskı':catalogImage('p2'),
 'Mektup Gönder':'/assets/banner-images/letter-send.jpg','Sticker':catalogImage('p4'),
 'Mühürlü mektup ve fotoğraf baskı seti':'/assets/banner-images/letter-send.jpg',
 'Fotoğrafını baskıya hazırla':catalogImage('p2'),'Mektubunu yaz ve mühürle':'/assets/banner-images/letter-send.jpg',
 'Kişisel defterini seç':'/assets/banner-images/memory-workshop.jpg','Anadolu Mektupları Mail Kulüp':'/assets/banner-images/mailclub-anatolia.png'
};
let imageIndex=0;for(const e of $('img').toArray()){
 const image=$(e),src=image.attr('src')||'';image.attr('decoding','async');
 if(replacementImages[image.attr('alt')])image.attr('src',replacementImages[image.attr('alt')]);
 if(src.startsWith('data:image/')){const match=src.match(/^data:image\/(png|jpeg|webp);base64,(.+)$/s);if(!match)throw Error('Unsupported embedded asset');const file='editorial-embedded-'+imageIndex+'.'+(match[1]==='jpeg'?'jpg':match[1]);await fs.writeFile('dist/assets/'+file,Buffer.from(match[2],'base64'));image.attr('src','/assets/'+file);}
 if(imageIndex++>0)image.attr('loading','lazy');
}
const header=$('header').attr('data-editorial-header',''),headerRow=header.children().first().addClass('editorial-header-row');
header.find('a[aria-label="Sepetim"] span').last().attr('data-cart-count','');
header.find('a[aria-label="Hesabım"]').attr('data-account-link','');
header.find('button[aria-label="Bul"]').attr('data-editorial-search-toggle','').attr('aria-expanded','false').attr('aria-controls','editorial-search');
const headerActions=headerRow.children('div').last().addClass('editorial-header-actions');
headerActions.append('<button type="button" class="lg:hidden editorial-menu-toggle" aria-label="Menüyü aç" aria-expanded="false" aria-controls="editorial-mobile-menu"><span class="material-symbols-outlined" aria-hidden="true">menu</span></button>');
const menu=header.find('nav').first().clone().attr('id','editorial-mobile-menu').attr('aria-label','Mobil ana menü').attr('hidden','').attr('class','editorial-mobile-menu');header.append(menu);
header.append('<form id="editorial-search" data-search hidden role="search"><label for="editorial-search-input">Ürün ara</label><div><input id="editorial-search-input" type="search" name="q" placeholder="Ürün adı veya kategori" required><button type="submit">Ara →</button></div></form>');
const coupon=$('body>div').first().find('span.font-mono');coupon.replaceWith('<button type="button" data-copy-coupon="ANILAR15" class="font-mono text-mono-sm underline ml-1" aria-label="ANILAR15 kuponunu kopyala">ANILAR15</button>');
$('body>div').first().find('span').filter((_,e)=>$(e).text().trim()==='1.000 TL VE ÜZERİ KARGO BEDAVA!').html('<span data-shipping-threshold>1.000 TL</span> VE ÜZERİ KARGO BEDAVA!');
sections.eq(1).find('span').filter((_,e)=>$(e).text().trim()==='1.000 TL ve üzeri').html('<span data-shipping-threshold>1.000 TL</span> ve üzeri');
const newsletter=$('form').not('[data-search]').first().attr('data-newsletter','');newsletter.find('input').attr('required','').attr('maxlength','254').attr('autocomplete','email');newsletter.closest('section').find('p').attr('data-newsletter-offer','');
$('footer').find('div.border-t>div').append('<button type="button" data-cookie-preferences class="font-body text-body-sm underline">Çerez tercihleri</button>');
const legalList=$('footer h3').filter((_,e)=>$(e).text().trim()==='GÜVENLİK').next('ul');
legalList.append('<li><a href="/cerez-politikasi" class="hover:text-primary">Çerez Politikası</a></li><li><a href="/uyelik-kosullari" class="hover:text-primary">Üyelik Koşulları</a></li><li><a href="/on-bilgilendirme" class="hover:text-primary">Ön Bilgilendirme Formu</a></li>');
$('footer h3').filter((_,e)=>$(e).text().trim()==='KOLEKSİYON').next('ul').append('<li><a href="/urunler?category=Sticker%20%26%20Washi" class="hover:text-primary">Sticker &amp; Washi</a></li><li><a href="/hediye-rehberi" class="hover:text-primary">Hediye Rehberi</a></li>');
$('body').append('<div id="ad-toast" role="status" aria-live="polite" hidden></div>');
$('head').append('<link rel="stylesheet" href="/assets/editorial-home.css"><link rel="stylesheet" href="/assets/analytics.css"><script src="/assets/app.js" defer></script><script src="/assets/editorial-home.js" defer></script><script src="/assets/analytics.js" defer></script>');
const client=await fs.readFile('design/editorial-home.js','utf8'),extra=await fs.readFile('design/editorial-home.css','utf8');
const css=await postcss([tailwind({...config,content:[{raw:$.html(),extension:'html'},{raw:client,extension:'js'}]})]).process('@tailwind base;@tailwind components;@tailwind utilities;',{from:undefined});
await fs.writeFile('dist/assets/editorial-home.css',css.css+'\n'+extra);
await fs.writeFile('dist/assets/editorial-home.js',client);
await fs.writeFile('dist/pages/editorial-home.html',$.html());
await fs.writeFile('design/editorial-chrome.generated.mjs','// Generated from the approved editorial homepage. Local staging only.\nexport const editorialChrome='+JSON.stringify({announcement:$('body>div').first().toString(),header:$('header').toString(),footer:$('footer').toString()})+';\n');
console.log('Editorial home built locally: 8 sections, compiled CSS, real catalog hooks.');
