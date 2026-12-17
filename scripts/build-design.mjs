import fs from 'node:fs/promises';
import {load} from 'cheerio';
import {applySeo,seoMeta,seoMain} from '../src/seo.mjs';
await import('../design/build-editorial-home.mjs');
await import('../design/build-stitch.mjs');
const {stitchRoutes}=await import('../design/stitch-routes.generated.mjs');
const names={'/':'home','/urunler':'products','/urun':'product','/fotograf-baski':'photos','/mektup-atolyesi':'letter','/sepet':'cart','/hesabim':'account','/giris':'login','/kayit':'register'};
for(const [route,file] of Object.entries(stitchRoutes)){
 const $=load(await fs.readFile('dist/pages/'+file+'.html','utf8'));
 $('#st-club-preview').remove();
 $('[data-st-club-preview],[data-st-club-close]').remove();
 const announcement=$('header').prev();
 if(announcement.length)announcement.replaceWith('<!--store-announcement-start-->'+announcement.toString()+'<!--store-announcement-end-->');
 if(route==='/'){
  const hero=$('main>section').first().attr('data-design-hero','');
  hero.find('img').first().attr('data-design-hero-image','');
  hero.find('h1').first().attr('data-design-hero-title','');
  hero.find('span.font-label').first().attr('data-design-hero-eyebrow','');
  hero.find('p').first().attr('data-design-hero-text','');
  hero.find('a').first().attr('data-design-hero-button','');
  hero.replaceWith('<!--design-banner-start-->'+hero.toString()+'<!--design-banner-end-->');
 }
 $('head').prepend('<link rel="stylesheet" href="/assets/store-content.css"><link rel="stylesheet" href="/assets/photo-banner.css"><link rel="stylesheet" href="/assets/editorial-banners.css">');
 $('script[src="/assets/analytics.js"]').before('<script src="/assets/meta-pixel.js" defer></script>');
 $('head').append('<script src="/assets/editorial-chrome.js" defer></script>');
 const target=names[route]||route.slice(1);
 const output=applySeo($.html(),seoMeta(route,seoMain[route]));
 if(/staging önizlemesi|staging-guard|st-club-preview|noindex, nofollow|function start\(\)\{return;/i.test(output))throw Error('Staging artifact in production: '+route);
 await fs.writeFile('dist/pages/'+target+'.html',output);
}
await fs.copyFile('design/editorial-chrome.js','dist/assets/editorial-chrome.js');
console.log('Production editorial design built: '+Object.keys(stitchRoutes).length+' routes; real auth, payments and analytics preserved.');
