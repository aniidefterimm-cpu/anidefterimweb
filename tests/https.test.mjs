import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.mjs';

test('HTTP storefront redirects before any database access and preserves path and query',async()=>{
 for(const host of ['aniidefterim.com','www.aniidefterim.com']){
  const response=await worker.fetch(new Request('http://'+host+'/sepet?test=1'),{},{});
  assert.equal(response.status,308);
  assert.equal(response.headers.get('Location'),'https://aniidefterim.com/sepet?test=1');
 }
});
test('HTTPS storefront sends HSTS without imposing HTTPS on local development',async()=>{
 const env={DB:{prepare(){return {async first(){return null;},async run(){return {};}};}},ASSETS:{fetch:async()=>new Response('<html><head></head><body>Privacy</body></html>',{headers:{'Content-Type':'text/html'}})}};
 for(const [origin,expected] of [['https://aniidefterim.com','max-age=31536000'],['http://localhost:8787',null]]){
  const response=await worker.fetch(new Request(origin+'/gizlilik'),env,{waitUntil(){}});
  assert.equal(response.status,200);
  assert.equal(response.headers.get('Strict-Transport-Security'),expected);
 }
});
