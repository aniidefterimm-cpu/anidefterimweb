import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {SignJWT,generateKeyPair,exportJWK,createLocalJWKSet} from 'jose';
import {verifyGoogleCredential,googleConfig,googleSignIn} from '../src/google-auth.mjs';
import worker from '../src/worker.mjs';

const clientId='test-client.apps.googleusercontent.com';
const pair=await generateKeyPair('RS256');
const publicJwk=await exportJWK(pair.publicKey);publicJwk.kid='google-test-key';
const keys=createLocalJWKSet({keys:[publicJwk]});
async function token(nonce,claims={}){return new SignJWT({email:'owner@gmail.com',email_verified:true,nonce,name:'Google User',...claims}).setProtectedHeader({alg:'RS256',kid:publicJwk.kid}).setSubject('google-subject-1').setAudience(clientId).setIssuer('https://accounts.google.com').setIssuedAt().setExpirationTime('5m').sign(pair.privateKey);}
function env(){const db=new DatabaseSync(':memory:');for(const file of fs.readdirSync('migrations').sort())db.exec(fs.readFileSync('migrations/'+file,'utf8'));const prepare=sql=>({args:[],bind(...args){this.args=args;return this;},async first(){return db.prepare(sql).get(...this.args)||null;},async run(){return db.prepare(sql).run(...this.args);},async all(){return {results:db.prepare(sql).all(...this.args)};}});return {GOOGLE_CLIENT_ID:clientId,DB:{db,prepare,async batch(statements){db.exec('BEGIN');try{const out=[];for(const s of statements)out.push(await s.run());db.exec('COMMIT');return out;}catch(e){db.exec('ROLLBACK');throw e;}}}};}
async function challenge(e){const response=await googleConfig(new Request('https://example.test/api/auth/google/config'),e);const config=await response.json();const cookie=response.headers.get('Set-Cookie').split(';')[0];return {config,cookie,request:new Request('https://example.test/api/auth/google',{method:'POST',headers:{Cookie:cookie,Origin:'https://example.test'}})};}
const verify=(value,id,nonce)=>verifyGoogleCredential(value,id,nonce,keys);

test('Google login immediately combines guest items and private files with the existing account cart',async()=>{
 const e=env(),db=e.DB.db,member=crypto.randomUUID(),guest=crypto.randomUUID();
 db.prepare('INSERT INTO users(id,email,name,password,created_at) VALUES(?,?,?,?,?)').run('cart-owner','owner@gmail.com','Owner','!google-only!',0);
 db.prepare('INSERT INTO carts VALUES(?,?,?)').run(member,'cart-owner',0);db.prepare('INSERT INTO carts VALUES(?,?,?)').run(guest,null,1);
 db.prepare('INSERT INTO cart_items VALUES(?,?,?,?,?)').run('member-item',member,'p1',1,'{"text":"Üye"}');db.prepare('INSERT INTO cart_items VALUES(?,?,?,?,?)').run('guest-item',guest,'p1',2,'{"text":"Misafir"}');
 db.prepare('INSERT INTO photos(id,owner_id,object_key,name,content_type,size,created_at) VALUES(?,?,?,?,?,?,?)').run('private-photo',guest,'private-key','photo.jpg','image/jpeg',10,0);db.prepare('INSERT INTO drafts VALUES(?,?,?,?)').run('private-draft',guest,'{}',0);
 const c=await challenge(e);c.request.headers.set('Cookie',c.cookie+'; ad_cart='+guest);
 const response=await googleSignIn(c.request,e,{credential:await token(c.config.nonce),nonce:c.config.nonce},null,verify);assert.equal(response.status,200);
 assert.match(response.headers.getSetCookie().find(x=>x.startsWith('ad_cart=')),new RegExp(member));
 const rows=db.prepare('SELECT id,quantity,customization FROM cart_items WHERE cart_id=? ORDER BY id').all(member);assert.equal(rows.length,2);assert.equal(rows[0].quantity,2);assert.equal(rows[0].customization,'{"text":"Misafir"}');
 assert.equal(db.prepare("SELECT owner_id FROM photos WHERE id='private-photo'").get().owner_id,'cart-owner');assert.equal(db.prepare("SELECT owner_id FROM drafts WHERE id='private-draft'").get().owner_id,'cart-owner');
});

test('Google JWT validation verifies signature, audience, issuer, expiry, nonce and verified email',async()=>{
  const valid=await token('correct-nonce');assert.equal((await verify(valid,clientId,'correct-nonce')).subject,'google-subject-1');
  await assert.rejects(()=>verify(valid,'another-client','correct-nonce'));
  await assert.rejects(()=>verify(valid,clientId,'wrong-nonce'));
  await assert.rejects(()=>verify(valid.slice(0,-8)+'AAAAAAAA',clientId,'correct-nonce'));
  await assert.rejects(async()=>verify(await token('n',{email_verified:false}),clientId,'n'));
  const wrongIssuer=await new SignJWT({email:'owner@gmail.com',email_verified:true,nonce:'n'}).setProtectedHeader({alg:'RS256',kid:publicJwk.kid}).setSubject('sub').setAudience(clientId).setIssuer('https://evil.test').setIssuedAt().setExpirationTime('5m').sign(pair.privateKey);
  await assert.rejects(()=>verify(wrongIssuer,clientId,'n'));
  const expired=await new SignJWT({email:'owner@gmail.com',email_verified:true,nonce:'n'}).setProtectedHeader({alg:'RS256',kid:publicJwk.kid}).setSubject('sub').setAudience(clientId).setIssuer('https://accounts.google.com').setIssuedAt(Math.floor(Date.now()/1000)-3600).setExpirationTime(Math.floor(Date.now()/1000)-1800).sign(pair.privateKey);
  await assert.rejects(()=>verify(expired,clientId,'n'));
});
test('Google sign-in creates a customer session and rejects browser substitution and replay',async()=>{
  const e=env(),c=await challenge(e),credential=await token(c.config.nonce);
  assert.match(c.cookie,/^ad_google=/);
  const foreign=new Request(c.request.url,{method:'POST',headers:{Cookie:'ad_google='+'a'.repeat(64)}});
  await assert.rejects(()=>googleSignIn(foreign,e,{credential,nonce:c.config.nonce},null,verify));
  const result=await googleSignIn(c.request,e,{credential,nonce:c.config.nonce},null,verify);const data=await result.json();assert.equal(data.created,true);assert.equal(data.user.role,'customer');assert.match(result.headers.get('Set-Cookie'),/HttpOnly.*Secure/);
  assert.equal(e.DB.db.prepare('SELECT count(*) n FROM google_identities').get().n,1);
  await assert.rejects(()=>googleSignIn(c.request,e,{credential,nonce:c.config.nonce},null,verify));
  assert.equal(e.DB.db.prepare('SELECT count(*) n FROM sessions').get().n,1);
});
test('Google email links to the existing Gmail account without changing its role or user ID',async()=>{
  const e=env();e.DB.db.prepare("INSERT INTO users(id,email,name,password,role,created_at) VALUES('existing-admin','owner@gmail.com','Existing Admin','hash','admin',0)").run();
  const c=await challenge(e),result=await googleSignIn(c.request,e,{credential:await token(c.config.nonce),nonce:c.config.nonce},null,verify);const data=await result.json();assert.equal(data.created,false);assert.equal(data.user.id,'existing-admin');assert.equal(data.user.role,'admin');assert.equal(e.DB.db.prepare('SELECT count(*) n FROM users').get().n,1);
});
test('existing third-party email accounts require their password before Google linking',async()=>{
  const e=env();e.DB.db.exec("INSERT INTO users(id,email,name,password,created_at) VALUES('existing','owner@example.test','Existing User','hash',0)");
  const c=await challenge(e),credential=await token(c.config.nonce,{email:'owner@example.test'});
  await assert.rejects(()=>googleSignIn(c.request,e,{credential,nonce:c.config.nonce},null,verify),{status:409});assert.equal(e.DB.db.prepare('SELECT count(*) n FROM google_identities').get().n,0);
});
test('Google login endpoint keeps the same-origin write protection',async()=>{
  const e=env(),r=await worker.fetch(new Request('https://example.test/api/auth/google',{method:'POST',headers:{Origin:'https://evil.test','Content-Type':'application/json'},body:'{}'}),e,{waitUntil(){}});assert.equal(r.status,403);
});
