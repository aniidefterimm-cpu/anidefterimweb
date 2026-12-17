import assert from 'node:assert/strict';
const publicOrigin='https://aniidefterim.com',privateOrigin='https://yonetim.aniidefterim.com';
for(const path of ['/','/urunler','/giris','/kayit','/sepet','/assets/app.js']){
 const r=await fetch(publicOrigin+path,{redirect:'manual'});assert.equal(r.status,200,path);console.log('PASS customer',path);
}
for(const path of ['/admin','/admin/giris','/api/admin/overview','/pages/admin.html','/assets/management.js']){
 const r=await fetch(publicOrigin+path,{redirect:'manual'});assert.equal(r.status,404,path);console.log('PASS removed management route',path);
}
const code=await(await fetch(publicOrigin+'/assets/app.js')).text();assert.doesNotMatch(code,/\/api\/admin|\/admin\b|yonetim\.aniidefterim|renderAdmin/);
for(const path of ['/','/urunler','/baski','/siparisler','/stok','/kategoriler','/kargo','/musteriler','/pazarlama','/raporlar','/telemetri','/sistem','/islem-gecmisi','/api/session','/api/overview','/fiyatlar','/api/pricing','/assets/pricing.js','/api/dashboard','/api/orders','/api/customers','/api/system','/api/audit','/api/order-notes','/api/stock','/assets/management.js','/assets/dashboard.js','/api/photos/test']){
 const r=await fetch(privateOrigin+path,{redirect:'manual',headers:{Accept:'text/html'}});assert.equal(r.status,302,path);assert.equal(new URL(r.headers.get('location')).hostname,'tiny-hall-5f9b.cloudflareaccess.com');console.log('PASS Cloudflare Access',path);
}
assert.equal((await(await fetch(publicOrigin+'/api/health')).json()).ok,true);console.log('PASS customer database health');
