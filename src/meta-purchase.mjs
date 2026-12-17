const now=()=>Math.floor(Date.now()/1000);
export async function metaCheckoutContext(req,user,meta){
 if(!req||meta?.consent!==true||meta.version!=='meta-purchase-v1')return null;
 const ua=(req.headers.get('User-Agent')||'').slice(0,500);if(!ua)return null;
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(user.id));
 const data={external_id:[Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')],client_user_agent:ua};
 const ip=req.headers.get('CF-Connecting-IP');if(ip&&/^[0-9a-fA-F:.]{3,64}$/.test(ip))data.client_ip_address=ip;
 for(const key of ['fbp','fbc'])if(typeof meta[key]==='string'&&/^fb\.\d\.\d{10,16}\.[a-zA-Z0-9_-]{1,512}$/.test(meta[key]))data[key]=meta[key];
 return {user_data:JSON.stringify(data),version:'meta-purchase-v1',at:now()};
}
export async function revokeMetaMarketing(env,userId){
 await env.DB.batch([
  env.DB.prepare('UPDATE meta_order_context SET revoked=1 WHERE user_id=?').bind(userId),
  env.DB.prepare("UPDATE meta_purchase_events SET state='skipped',last_error='marketing_consent_revoked' WHERE state='pending' AND order_id IN (SELECT order_id FROM meta_order_context WHERE user_id=? AND revoked=1)").bind(userId)
 ]);
}
export async function processMetaPurchases(env,{orderId,time=now()}={}){
 if(env.META_CAPI_ENABLED!=='1'||!env.META_CAPI_TOKEN)return {disabled:true};
 const pixel=env.META_PIXEL_ID||'1831786084724845';if(!/^\d{5,30}$/.test(pixel))throw Error('Invalid Meta pixel configuration');
 const rows=(await env.DB.prepare("SELECT e.event_id FROM meta_purchase_events e JOIN meta_order_context c ON c.order_id=e.order_id WHERE c.revoked=0 AND (e.state='pending' OR (e.state='sending' AND e.lease_until<?)) AND e.next_at<=? AND e.attempts<12 AND (? IS NULL OR e.order_id=?) ORDER BY e.created_at LIMIT 10").bind(time,time,orderId||null,orderId||null).all()).results;
 let sent=0;
 for(const {event_id} of rows){
  const token=crypto.randomUUID();
  const claimed=await env.DB.prepare("UPDATE meta_purchase_events SET state='sending',attempts=attempts+1,lease_token=?,lease_until=? WHERE event_id=? AND (state='pending' OR (state='sending' AND lease_until<?)) AND EXISTS(SELECT 1 FROM meta_order_context c WHERE c.order_id=meta_purchase_events.order_id AND c.revoked=0)").bind(token,time+60,event_id,time).run();if(!claimed.meta.changes)continue;
  const event=await env.DB.prepare('SELECT * FROM meta_purchase_events WHERE event_id=? AND lease_token=?').bind(event_id,token).first();
  const payload=JSON.parse(event.payload);
  if(time-payload.event_time>6*86400){await env.DB.prepare("UPDATE meta_purchase_events SET state='skipped',last_error='event_too_old' WHERE event_id=? AND lease_token=?").bind(event_id,token).run();continue;}
  try{
   const response=await fetch('https://graph.facebook.com/v25.0/'+pixel+'/events',{method:'POST',headers:{Authorization:'Bearer '+env.META_CAPI_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({data:[payload]}),signal:AbortSignal.timeout(8000)});
   const result=await response.json();
   if(!response.ok||result.events_received!==1)throw Object.assign(Error('meta_response'),{http:response.status,code:Number(result.error?.code)||0});
   await env.DB.prepare("UPDATE meta_purchase_events SET state='sent',sent_at=?,lease_until=0,last_error='' WHERE event_id=? AND lease_token=?").bind(time,event_id,token).run();sent++;
  }catch(error){
   const failed=event.attempts>=12;
   // Never store provider bodies, access tokens or customer data in error logs.
   await env.DB.prepare("UPDATE meta_purchase_events SET state=?,next_at=?,lease_until=0,last_error=? WHERE event_id=? AND lease_token=?").bind(failed?'failed':'pending',time+Math.min(3600,30*2**Math.min(event.attempts,7)),error.http?'meta_http_'+error.http+'_code_'+error.code:'meta_network_error',event_id,token).run();
  }
 }
 return {sent};
}
