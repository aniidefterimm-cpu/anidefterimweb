import assert from 'node:assert/strict';
import {load} from 'cheerio';
import {infoRoutes} from '../src/info-routes.mjs';
const origin='https://aniidefterim.com';
const paths=['/','/urunler','/urun?id=p1','/fotograf-baski','/mektup-atolyesi',...Object.keys(infoRoutes)];
for(let i=0;i<paths.length;i+=4)await Promise.all(paths.slice(i,i+4).map(async path=>{
 const response=await fetch(origin+path),doc=load(await response.text());assert.equal(response.status,200,path);
 for(const selector of ['title','meta[name=description]','link[rel=canonical]','meta[name=robots]','script[type="application/ld+json"]'])assert.equal(doc(selector).length,1,path+' '+selector);
 assert.ok(doc('h1').length,path+' h1');assert.ok(doc('meta[name=description]').attr('content').length>30,path+' description');
 assert.ok(doc('link[rel=canonical]').attr('href').startsWith(origin),path+' canonical');JSON.parse(doc('script[type="application/ld+json"]').text());
}));
for(const path of ['/giris','/kayit','/sepet','/hesabim']){const r=await fetch(origin+path);assert.match(r.headers.get('x-robots-tag'),/noindex/,path);}
const [missing,internal,feed,sitemap,robots,products,health]=await Promise.all(['/urun?id=unknown-seo-check','/pages/home.html','/merchant-feed.xml','/sitemap.xml','/robots.txt','/api/products','/api/health'].map(path=>fetch(origin+path)));
assert.equal(missing.status,404);assert.equal(internal.status,404);
const feedDoc=load(await feed.text(),{xml:true}),productData=await products.json();assert.equal(feedDoc('item').length,productData.products.filter(p=>p.image).length);
for(const p of productData.products.filter(p=>p.image)){const item=feedDoc('item').filter((_,e)=>feedDoc(e).find('g\\:id').text()===p.id);assert.equal(item.length,1);assert.equal(item.find('g\\:availability').text(),p.stock>0?'in_stock':'out_of_stock');if(p.category!=='Fotoğraf Baskısı')assert.equal(item.children('g\\:price').text(),(p.price/100).toFixed(2)+' TRY');}
const map=await sitemap.text();assert.doesNotMatch(map,/\/hesabim|\/sepet|\/giris|\/api\/|yonetim\./);assert.match(map,/\/mail-club/);assert.match(await robots.text(),/Sitemap: https:\/\/aniidefterim.com\/sitemap.xml/);
console.log('PASS unique metadata, structured data and headings on '+paths.length+' public URLs; private noindex; real 404; current merchant stock/prices; sitemap and robots.');
console.log('Products with stock: '+productData.products.filter(p=>p.stock>0).length+'.');

