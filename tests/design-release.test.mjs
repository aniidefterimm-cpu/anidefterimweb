import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {load} from 'cheerio';
import {infoRoutes} from '../src/info-routes.mjs';
import {designBanners,designClubContent} from '../src/design-content.mjs';
import {storeDefaults} from '../src/store-settings-shared.mjs';
test('release pages retain actual payment/auth/analytics without staging guards or breadcrumbs',()=>{
 for(const name of ['home','products','product','photos','letter','cart','account','login','register',...new Set(Object.values(infoRoutes))]){
  const html=fs.readFileSync('dist/pages/'+name+'.html','utf8'),$=load(html);
  assert.equal($('.st-breadcrumb,.staging-notice').length,0,name);
  assert.equal($('script[src="/assets/analytics.js"]').length,1,name);
  assert.equal($('script[src="/assets/meta-pixel.js"]').length,1,name);
  assert.doesNotMatch(html,/staging-guard|st-club-preview|staging önizlemesi/i);
  if(['login','register'].includes(name)){assert.equal($('#google-signin-button').length,1);assert.equal($('script[src="/assets/google-client.js"]').length,1);}
  if(name==='cart'){assert.equal($('#checkout-form #checkout-submit').length,1);assert.equal($('#cart-coupon').length,1);}
 }
 assert.doesNotMatch(fs.readFileSync('dist/assets/analytics.js','utf8'),/function start\(\)\{return;/);
});
test('approved hero responds to panel title, destination, image, dimensions, slides and disabling',()=>{
 const html=fs.readFileSync('dist/pages/home.html','utf8'),template=html.match(/<!--design-banner-start-->([\s\S]*?)<!--design-banner-end-->/)[1];
 const config=structuredClone(storeDefaults);config.banner={...config.banner,enabled:true,title:'Özel <başlık>',buttonText:'Mektup hazırla',buttonUrl:'/mektup-atolyesi',image:'/assets/brand-logo.jpg',desktopHeight:330,mobileHeight:280};config.extraBanners=[{...config.banner,title:'İkinci banner',buttonUrl:'/ani-defteri'}];
 const output=designBanners(template,config),$=load(output);assert.equal($('[data-banner-slide]').length,2);assert.equal($('h1').length,1);assert.equal($('[data-design-hero-title]').first().text(),config.banner.title);assert.equal($('[data-design-hero-button]').first().attr('href'),config.banner.buttonUrl);assert.equal($('[data-design-hero-image]').first().attr('src'),config.banner.image);assert.match(output,/--design-hero-height:330px/);assert.equal($('[data-banner-slide][hidden]').length,1);
 config.banner.enabled=false;config.extraBanners=[];assert.equal(designBanners(template,config),'');
});

test('carousel uses the first published banner dimensions for every slide',()=>{
 const template='<section data-design-hero=""><h1 data-design-hero-title></h1></section>',config=structuredClone(storeDefaults);
 config.banner={...config.banner,enabled:true,desktopHeight:520,mobileHeight:280};
 config.extraBanners=[{...config.banner,desktopHeight:400,mobileHeight:180},{...config.banner,desktopHeight:700,mobileHeight:620}];
 let $=load(designBanners(template,config));for(const hero of $('[data-design-hero]').toArray()){assert.match($(hero).attr('style'),/--design-hero-height:520px;--design-hero-mobile-height:280px/);}
 config.banner.enabled=false;$=load(designBanners(template,config));assert.equal($('[data-design-hero]').length,2);for(const hero of $('[data-design-hero]').toArray())assert.match($(hero).attr('style'),/--design-hero-height:400px;--design-hero-mobile-height:180px/);
});
test('Mail Club uses current tariff and removes waitlist only when validated purchase is available',()=>{
 const html=fs.readFileSync('dist/pages/mail-club.html','utf8');const purchase={url:'https://www.shopier.com/12345'};
 let $=load(designClubContent(html,42075,purchase));assert.ok($('[data-club-buy]').length);assert.equal($('form[data-mail-club]').length,0);assert.equal($('[data-club-buy]').first().attr('href'),purchase.url);assert.match($('main').text(),/420,75 TL/);
 $=load(designClubContent(html,42075,null));assert.equal($('[data-club-buy]').length,0);assert.equal($('form[data-mail-club]').length,1);
});
