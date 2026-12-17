import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SignJWT,generateKeyPair,exportJWK,createLocalJWKSet} from 'jose';
import {verifyAccessToken} from '../src/access-auth.mjs';
import management,{managementApi} from '../src/admin-worker.mjs';
import storefront from '../src/worker.mjs';

const env={ADMIN_HOST:'yonetim.aniidefterim.com',ACCESS_TEAM_DOMAIN:'https://test-team.cloudflareaccess.com',ACCESS_AUD:'management-audience',ADMIN_EMAILS:'owner@example.test'};
test('Shopier configuration is unavailable through management HTTP even to an authorized owner',async()=>{
  for(const [path,method] of [['/api/settings','GET'],['/api/integrations/shopier','POST']]){
    await assert.rejects(()=>managementApi(new Request('https://'+env.ADMIN_HOST+path,{method}),{}, {email:'owner@example.test'}),e=>e.status===404);
  }
  assert.doesNotMatch(fs.readFileSync('dist-admin/assets/management.js','utf8'),/SHOPIER_TOKEN|Authorization:|Bearer |integration-status|\/settings/i);
  for(const page of ['overview','products','print'])assert.doesNotMatch(fs.readFileSync('dist-admin/pages/'+page+'.html','utf8'),/shopier|entegrasyon|name="token"/i);
});
const pair=await generateKeyPair('RS256'),jwk=await exportJWK(pair.publicKey);jwk.kid='test-access-key';const keys=createLocalJWKSet({keys:[jwk]});
async function signed({aud=env.ACCESS_AUD,issuer=env.ACCESS_TEAM_DOMAIN,email='owner@example.test',expired=false}={}){return new SignJWT({email,type:'app'}).setProtectedHeader({alg:'RS256',kid:jwk.kid}).setSubject('access-user').setIssuer(issuer).setAudience(aud).setIssuedAt().setExpirationTime(expired?Math.floor(Date.now()/1000)-120:'10m').sign(pair.privateKey);}
test('management Access JWT requires signature, the exact application, issuer and allowed email',async()=>{
  assert.equal((await verifyAccessToken(await signed(),env,keys)).email,'owner@example.test');
  for(const options of [{aud:'another-application'},{issuer:'https://attacker.cloudflareaccess.com'},{email:'customer@example.test'},{expired:true}])await assert.rejects(()=>signed(options).then(t=>verifyAccessToken(t,env,keys)));
  await assert.rejects(()=>verifyAccessToken('forged.jwt.value',env,keys));
  await assert.rejects(()=>signed().then(t=>verifyAccessToken(t,{...env,ACCESS_AUD:''},keys)));
});
test('every management page, script, photo and API denies unauthenticated and storefront sessions',async()=>{
  const paths=['/siparisler','/stok','/kategoriler','/kargo','/musteriler','/raporlar','/pazarlama','/telemetri','/sistem','/islem-gecmisi','/fiyatlar','/api/pricing','/assets/pricing.js','/api/dashboard','/api/orders','/api/customer?id=test','/api/customers','/api/categories','/api/system','/api/audit','/api/stock','/api/order-notes','/assets/dashboard.js','/','/urunler','/baski','/pages/overview.html','/assets/management.js','/assets/site.css','/api/session','/api/overview','/api/products','/api/product-images','/api/product-images/private-id','/assets/admin.css','/api/photos/private-id','/api/integrations/shopier'];
  for(const path of paths){const r=await management.fetch(new Request('https://'+env.ADMIN_HOST+path,{headers:{Cookie:'ad_session=old-storefront-admin-session','Cf-Access-Authenticated-User-Email':'owner@example.test'}}),env);assert.equal(r.status,403,path);}
  assert.equal((await management.fetch(new Request('https://ani-defterim-yonetim.any.workers.dev/'),env)).status,404);
});
test('customer host has no management API, old login page or asset alias even with Access headers',async()=>{
  for(const path of ['/admin','/admin/giris','/admin/urunler','/pages/admin.html','/pages/admin-products.html','/api/admin/overview','/api/admin/integrations/shopier']){const r=await storefront.fetch(new Request('https://aniidefterim.com'+path,{headers:{'Cf-Access-Jwt-Assertion':'anything',Cookie:'ad_session=old-admin-session'}}),{},{});assert.equal(r.status,404,path);}
});
test('customer deployment physically excludes management JavaScript, pages and URLs',()=>{
  const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(dir+'/'+e.name):[dir+'/'+e.name]);
  const files=walk('dist');assert.ok(files.every(f=>!f.includes('admin')&&!f.includes('management')));
  for(const file of files.filter(f=>/\.(html|js)$/.test(f)))assert.doesNotMatch(fs.readFileSync(file,'utf8'),/\/api\/admin|\/admin\b|yonetim\.aniidefterim|renderAdmin|admin-content/,file);
  assert.ok(fs.existsSync('dist-admin/assets/management.js'));
});
