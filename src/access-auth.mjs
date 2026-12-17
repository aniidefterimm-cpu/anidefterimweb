import {createRemoteJWKSet,jwtVerify} from 'jose';
const keySets=new Map();
export async function verifyAccessToken(token,env,keys){
  if(!env.ACCESS_TEAM_DOMAIN||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(env.ACCESS_TEAM_DOMAIN)||!env.ACCESS_AUD)throw Error('Access is not configured');
  if(!keys){if(!keySets.has(env.ACCESS_TEAM_DOMAIN))keySets.set(env.ACCESS_TEAM_DOMAIN,createRemoteJWKSet(new URL('/cdn-cgi/access/certs',env.ACCESS_TEAM_DOMAIN)));keys=keySets.get(env.ACCESS_TEAM_DOMAIN);}
  const {payload}=await jwtVerify(token,keys,{algorithms:['RS256'],issuer:env.ACCESS_TEAM_DOMAIN,audience:env.ACCESS_AUD,requiredClaims:['sub','email','iat','exp'],clockTolerance:30});
  const email=typeof payload.email==='string'?payload.email.toLowerCase():'';
  const allowed=(env.ADMIN_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
  if(!email||!allowed.includes(email)||payload.type&&payload.type!=='app')throw Error('Identity is not authorized');
  return {id:payload.sub,email};
}
