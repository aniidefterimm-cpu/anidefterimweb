import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {load} from 'cheerio';
import {infoRoutes} from '../src/info-routes.mjs';
const base=process.argv[2]||'http://localhost:4181',links=new Set(),assets=new Set(),routes=['/','/urunler','/urun?id=p1','/fotograf-baski','/mektup-atolyesi','/sepet','/hesabim','/giris','/kayit',...Object.keys(infoRoutes)];
for(const route of routes){
 const r=await fetch(base+route);assert.equal(r.status,200,route);const html=await r.text(),$=load(html);
 assert.equal($('header').length,1,route);assert.equal($('footer').length,1,route);assert.equal($('.st-breadcrumb,.staging-notice').length,0,route);
 assert.equal($('script[src="/assets/meta-pixel.js"]').length,1,route);assert.equal($('script[src="/assets/analytics.js"]').length,1,route);
 assert(!/staging önizlemesi|staging-guard|st-club-preview|noindex, nofollow/i.test(html),route);
 const ids=$('[id]').toArray().map(e=>$(e).attr('id'));assert.equal(ids.length,new Set(ids).size,'Duplicate IDs: '+route);
 for(const e of $('a[href]').toArray()){const href=$(e).attr('href');if(href.startsWith('/')&&!href.startsWith('//'))links.add(href.split('#')[0]);if(href.startsWith('#')&&href.length>1)assert($('[id="'+href.slice(1)+'"]').length,'Broken fragment '+route+href);}
 for(const e of $('script[src],link[rel=stylesheet],img[src]').toArray()){const url=$(e).attr('src')||$(e).attr('href');if(url?.startsWith('/assets/'))assets.add(url);}
 if(['/giris','/kayit'].includes(route))assert.equal($('#google-signin-button').length,1);
 if(route==='/sepet')assert.equal($('#checkout-submit').length,1);
}
for(const url of [...links,...assets])assert.equal((await fetch(base+url)).status,200,'Broken internal target '+url);
for(const url of ['/api/health','/api/products','/sitemap.xml','/merchant-feed.xml','/robots.txt'])assert.equal((await fetch(base+url)).status,200,url);
for(const url of ['/admin','/api/admin/overview','/pages/home.html'])assert.equal((await fetch(base+url)).status,404,url);
const tracking=await(await fetch(base+'/assets/analytics.js')).text();assert.doesNotMatch(tracking,/function start\(\)\{return;/);
const result={base,routes:routes.length,internalLinks:links.size,assets:assets.size,ok:true,date:new Date().toISOString()};await fs.mkdir('docs',{recursive:true});await fs.writeFile('docs/design-verification-'+(base.includes('localhost')?'local':'live')+'.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
