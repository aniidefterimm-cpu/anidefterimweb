import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {load} from 'cheerio';
import {applySeo,seoMeta,seoResponse,sitemapResponse,merchantFeedResponse} from '../src/seo.mjs';
function fixture(){
 const db=new DatabaseSync(':memory:');for(const f of fs.readdirSync('migrations').sort())db.exec(fs.readFileSync('migrations/'+f,'utf8'));
 return {db,DB:{prepare(sql){return {async first(){return db.prepare(sql).get()||null},async all(){return {results:db.prepare(sql).all()}}}}}};
}
const html=()=>new Response('<html><head><title>Old</title></head><body><div id="sf-product-detail"><p>Yükleniyor</p></div><div id="sf-product-grid"></div></body></html>',{headers:{'Content-Type':'text/html'}});
test('metadata remains unique and JSON-LD cannot inject HTML',()=>{
 const meta=seoMeta('/',{title:'Hatıra <test>',description:'"a" & b'}),graph={'@context':'https://schema.org',name:'</script><script>alert(1)</script>'};
 const output=applySeo(applySeo('<html><head></head></html>',meta,graph),meta,graph),$=load(output);
 assert.equal($('title').length,1);assert.equal($('[rel=canonical]').length,1);assert.equal($('[name=theme-color]').length,1);assert.equal($('[rel=icon]').length,1);assert.equal($('script').length,1);assert.deepEqual(JSON.parse($('script').text()),graph);
});
test('initial product HTML exposes actual price and stock, rejects missing products and redirects workshops',async()=>{
 const env=fixture(),p=env.db.prepare("SELECT * FROM products WHERE category='Anı Defteri' LIMIT 1").get();
 env.db.prepare('UPDATE products SET price=12345,stock=0 WHERE id=?').run(p.id);
 const r=await seoResponse(new Request('https://aniidefterim.com/urun?id='+p.id),env,html()),$=load(await r.text()),graph=JSON.parse($('script[type="application/ld+json"]').text())['@graph'];
 const product=graph.find(x=>x['@type']==='Product');assert.equal(product.offers.price,'123.45');assert.match(product.offers.availability,/OutOfStock$/);assert.equal($('h1').text(),p.title);assert.match($('#sf-product-detail').text(),/stokta yok/);
 assert.equal((await seoResponse(new Request('https://aniidefterim.com/urun?id=missing'),env,html())).status,404);
 const photo=env.db.prepare("SELECT id FROM products WHERE category='Fotoğraf Baskısı' LIMIT 1").get();
 assert.equal((await seoResponse(new Request('https://aniidefterim.com/urun?id='+photo.id),env,html())).status,308);
});
test('sitemap excludes private pages and inactive products; merchant feed uses current package pricing and stock',async()=>{
 const env=fixture();env.db.prepare("UPDATE products SET active=0 WHERE id='p1'").run();
 const map=await (await sitemapResponse(env)).text();assert.doesNotMatch(map,/\/hesabim|\/sepet|\/giris|\/admin|id=p1</);assert.match(map,/\/mail-club/);
 const feed=await (await merchantFeedResponse(env)).text();assert.match(feed,/952\.00 TRY/);assert.match(feed,/out_of_stock/);assert.doesNotMatch(feed,/<g:id>p1<|<g:gtin>|<g:mpn>/);
});
