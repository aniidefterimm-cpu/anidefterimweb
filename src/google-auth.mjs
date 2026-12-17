import {createRemoteJWKSet, jwtVerify} from 'jose';
import {fail,email,text} from './domain.mjs';
import {cartContext,appendCartCookie} from './cart-context.mjs';

const googleKeys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const encoder=new TextEncoder();
const now=()=>Math.floor(Date.now()/1000);
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
function cookie(req,name){return req.headers.get('Cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1);}
function googleCookie(req,value,seconds=600){return `ad_google=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${new URL(req.url).protocol==='https:'?'; Secure':''}`;}

export async function verifyGoogleCredential(credential,clientId,nonce,keys=googleKeys){
  let payload;
  try{
    ({payload}=await jwtVerify(credential,keys,{
      algorithms:['RS256'],
      audience:clientId,
      issuer:['https://accounts.google.com','accounts.google.com'],
      requiredClaims:['sub','email','email_verified','nonce','iat','exp'],
      maxTokenAge:'10m',
      clockTolerance:30,
    }));
  }catch{fail('Google giriş bilgisi doğrulanamadı. Lütfen tekrar deneyin.',401);}
  if(payload.nonce!==nonce||(payload.azp&&payload.azp!==clientId)||!['true',true].includes(payload.email_verified)){
    fail('Google giriş bilgisi doğrulanamadı. Lütfen tekrar deneyin.',401);
  }
  return {subject:text(payload.sub,255),email:email(payload.email),name:text(payload.name||payload.email.split('@')[0],100),authoritative:payload.email.toLowerCase().endsWith('@gmail.com')||(typeof payload.hd==='string'&&payload.hd.length>0)};
}

export async function googleConfig(req,env){
  if(!env.GOOGLE_CLIENT_ID)return Response.json({enabled:false},{headers:{'Cache-Control':'no-store'}});
  let browser=cookie(req,'ad_google');
  if(!browser||!/^[a-f0-9]{64}$/.test(browser))browser=random();
  const nonce=random();
  await env.DB.prepare('INSERT INTO google_challenges(id,nonce,browser_hash,expires_at) VALUES(?,?,?,?)').bind(await hash(nonce),nonce,await hash(browser),now()+600).run();
  return Response.json({enabled:true,clientId:env.GOOGLE_CLIENT_ID,nonce},{headers:{'Cache-Control':'no-store','Set-Cookie':googleCookie(req,browser)}});
}

export async function googleSignIn(req,env,body,currentUser,verify=verifyGoogleCredential){
  if(!env.GOOGLE_CLIENT_ID)fail('Google ile giriş henüz yapılandırılmadı.',503);
  const browser=cookie(req,'ad_google'),nonce=text(body.nonce,128),credential=text(body.credential,16000);
  if(!browser||!/^[a-f0-9]{64}$/.test(browser))fail('Google giriş oturumu sona erdi. Sayfayı yenileyin.',401);
  const challengeId=await hash(nonce),browserHash=await hash(browser);
  const challenge=await env.DB.prepare('SELECT nonce FROM google_challenges WHERE id=? AND browser_hash=? AND expires_at>?').bind(challengeId,browserHash,now()).first();
  if(!challenge)fail('Google giriş oturumu sona erdi. Sayfayı yenileyin.',401);
  const google=await verify(credential,env.GOOGLE_CLIENT_ID,challenge.nonce);
  const consumed=await env.DB.prepare('DELETE FROM google_challenges WHERE id=? AND browser_hash=? AND expires_at>? RETURNING nonce').bind(challengeId,browserHash,now()).first();
  if(!consumed)fail('Bu Google giriş isteği daha önce kullanıldı. Tekrar deneyin.',401);
  let created=false;
  let user=await env.DB.prepare('SELECT u.id,u.email,u.name,u.role,u.phone FROM users u JOIN google_identities g ON g.user_id=u.id WHERE g.subject=?').bind(google.subject).first();
  if(!user){
    user=await env.DB.prepare('SELECT id,email,name,role,phone FROM users WHERE email=?').bind(google.email).first();
    if(user&&!google.authoritative&&currentUser?.id!==user.id){
      fail('Bu e-posta ile mevcut hesabınız var. Önce şifrenizle giriş yapın, ardından Google hesabınızı bağlayın.',409);
    }
    if(!user){
      const uid=crypto.randomUUID();
      try{
        await env.DB.batch([
          env.DB.prepare('INSERT INTO users(id,email,name,password,created_at) VALUES(?,?,?,?,?)').bind(uid,google.email,google.name,'!google-only!',now()),
          env.DB.prepare('INSERT INTO google_identities(subject,user_id,created_at) VALUES(?,?,?)').bind(google.subject,uid,now()),
        ]);
        created=true;
        user=await env.DB.prepare('SELECT id,email,name,role,phone FROM users WHERE id=?').bind(uid).first();
      }catch(e){
        if(!String(e).includes('UNIQUE'))throw e;
        // Another tab may have completed the same verified Google identity.
        user=await env.DB.prepare('SELECT u.id,u.email,u.name,u.role,u.phone FROM users u JOIN google_identities g ON g.user_id=u.id WHERE g.subject=?').bind(google.subject).first();
        if(!user)fail('Hesap bilgileri değişti. Lütfen tekrar giriş yapın.',409);
      }
    }else{
      await env.DB.prepare('INSERT OR IGNORE INTO google_identities(subject,user_id,created_at) VALUES(?,?,?)').bind(google.subject,user.id,now()).run();
      const linked=await env.DB.prepare('SELECT user_id FROM google_identities WHERE subject=?').bind(google.subject).first();
      if(linked?.user_id!==user.id)fail('Bu hesap farklı bir Google hesabına bağlı.',409);
    }
  }
  const cart=await cartContext(req,env,user);
  const session=random();
  await env.DB.prepare('INSERT INTO sessions VALUES(?,?,?)').bind(await hash(session),user.id,now()+604800).run();
  const headers=new Headers({'Cache-Control':'no-store'});
  headers.append('Set-Cookie',`ad_session=${session}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${new URL(req.url).protocol==='https:'?'; Secure':''}`);
  return appendCartCookie(Response.json({user,created},{headers}),req,cart);
}
