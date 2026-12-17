import {shippingCompanies,trustedTrackingUrl} from './shipping-shared.mjs';
const now=()=>Math.floor(Date.now()/1000);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>new Intl.NumberFormat('tr-TR',{style:'currency',currency:'TRY'}).format(n/100);
export function emailConfigured(env){return env.ORDER_EMAILS_ENABLED==='1'&&!!env.RESEND_API_KEY&&!!env.ORDER_EMAIL_FROM;}
export async function emailAutomationStatus(env){
 let runner={};try{runner=JSON.parse((await env.DB.prepare("SELECT value FROM settings WHERE key='order_email_dispatcher'").first())?.value||'{}');}catch{}
 const active=runner.configured===true&&Number.isSafeInteger(runner.lastRunAt)&&runner.lastRunAt<=now()+60&&runner.lastRunAt>=now()-300;
 return {configured:emailConfigured(env)||active,mode:emailConfigured(env)?'immediate':active?'scheduled':'unavailable',lastRunAt:runner.lastRunAt||null,intervalSeconds:60};
}
async function recordEmailRun(env,configured,processed){
 await env.DB.prepare("INSERT INTO settings(key,value) VALUES('order_email_dispatcher',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify({configured,lastRunAt:now(),processed,intervalSeconds:60})).run();
}
export function orderEmailMessage(kind,o){
 if(!['received','shipped'].includes(kind))throw Error('Unknown email kind');
 const shipped=kind==='shipped',heading=shipped?'Siparişiniz kargoya verildi':'Siparişiniz alındı';
 const greeting=`Merhaba ${o.customer.name},`,intro=shipped?'Özenle hazırladığımız paketinizi kargoya teslim ettik. Anılarınızın size ulaşmasına çok az kaldı.':'Fotoğraflarınızı, kelimelerinizi ve güzel anlarınızı bir hatıraya dönüştürmek için buradayız. Ödemeniz onaylandı; siparişinizi özenle hazırlayacağız.';
 const preheader=shipped?`${o.id} numaralı siparişiniz yola çıktı. Kargo takip numaranız: ${o.tracking}`:`${o.id} numaralı siparişiniz alındı. Güzel anılarınızı hazırlamaya başlıyoruz.`;
 const items=o.items.map(i=>`${i.title} × ${i.quantity} — ${money(i.unit_price*i.quantity)}`);
 const tracking=shipped?`Kargo takip numarası: ${o.tracking}`:'',carrier=shippingCompanies[o.shippingCompany]||'',trackingLink=trustedTrackingUrl(o.trackingUrl);
 const productTotal=o.items.reduce((sum,i)=>sum+i.unit_price*i.quantity,0),discount=Math.max(0,productTotal+o.shipping-o.total);
 const text=[greeting,heading,`Sipariş no: ${o.id}`,intro,tracking,shipped&&carrier?'Kargo firması: '+carrier:'',shipped&&trackingLink?'Kargonu takip et: '+trackingLink:'',...items,`Ürünler: ${money(productTotal)}`,discount?`İndirim: −${money(discount)}`:'',`Kargo: ${o.shipping===0?'Ücretsiz':money(o.shipping)}`,`Toplam: ${money(o.total)}`,shipped?'Takip numaranızın kargo firmasının sisteminde görünmesi biraz zaman alabilir.':'Siparişiniz kargoya verildiğinde takip numaranızı ayrıca e-posta ile paylaşacağız.','Siparişlerinizi https://aniidefterim.com/hesabim adresinden görebilirsiniz.','Sorularınız için bu e-postayı yanıtlayabilirsiniz: aniidefterimm@gmail.com · 0540 994 58 16','Anı Defterim · Fotoğraf, anı, hikâye'].filter(Boolean).join('\n\n');
 const ink='#5e1929',olive='#676e32',muted='#726d62',line='#e6ded1';
 const row=(label,value,style='')=>`<tr><td style="padding:6px 0;color:${muted};${style}">${label}</td><td align="right" style="padding:6px 0;white-space:nowrap;${style}">${value}</td></tr>`;
 const html=`<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${heading} | Anı Defterim</title>
<style>body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}table,td{mso-table-lspace:0pt;mso-table-rspace:0pt}table{border-collapse:collapse}img{border:0;outline:none;text-decoration:none}a{color:${ink}}@media only screen and (max-width:600px){.outer{padding:12px 8px!important}.pad{padding-left:22px!important;padding-right:22px!important}.brand-name{font-size:23px!important}.brand-logo{width:62px!important;height:62px!important}.headline{font-size:29px!important}.item-name{max-width:180px!important}.foot-links a{display:inline-block;margin-bottom:8px!important}}</style></head>
<body style="margin:0;padding:0;width:100%;background-color:#f3eee5;color:#342e29;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.65">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#f3eee5">${escape(preheader)}</div>
<table role="presentation" width="100%" bgcolor="#f3eee5"><tr><td class="outer" align="center" style="padding:28px 16px">
<!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->
<table role="presentation" width="100%" style="max-width:600px;background-color:#fffdf8;border:1px solid ${line}">
<tr><td height="5" bgcolor="${ink}" style="font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td class="pad" style="padding:26px 34px 22px;border-bottom:1px solid ${line}"><table role="presentation" width="100%"><tr><td width="92" style="vertical-align:middle"><a href="https://aniidefterim.com/"><img class="brand-logo" src="https://aniidefterim.com/assets/brand-logo.jpg" width="76" height="76" alt="Anı Defterim" style="display:block;width:76px;height:76px"></a></td><td style="vertical-align:middle"><a class="brand-name" href="https://aniidefterim.com/" style="font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:1.2;color:${ink};text-decoration:none">Anı Defterim</a><p style="margin:7px 0 0;font-size:10px;letter-spacing:1.8px;color:${olive}">FOTOĞRAF · ANI · HİKÂYE</p></td></tr></table></td></tr>
<tr><td class="pad" style="padding:30px 34px 24px"><p style="margin:0 0 9px;font-size:10px;letter-spacing:1.6px;font-weight:bold;color:${olive}">${shipped?'ANILARINIZ YOLA ÇIKTI':'YENİ BİR HATIRANIN BAŞLANGICI'}</p><h1 class="headline" style="margin:0 0 20px;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:34px;line-height:1.2;color:${ink}">${heading}.</h1><p style="margin:0 0 8px;font-weight:bold">${escape(greeting)}</p><p style="margin:0;color:#625d52;line-height:1.8">${escape(intro)}</p></td></tr>
<tr><td class="pad" style="padding:0 34px 25px"><table role="presentation" width="100%" style="font-size:11px"><tr>${['Sipariş alındı','Hazırlık','Kargoya verildi'].map((label,i)=>`<td width="33%" style="padding:8px 4px 0 0;border-top:3px solid ${shipped||i===0?olive:line};color:${shipped||i===0?olive:muted};font-weight:${shipped&&i===2||!shipped&&i===0?'bold':'normal'}">${label}</td>`).join('')}</tr></table></td></tr>
${shipped?`<tr><td class="pad" style="padding:0 34px 26px"><table role="presentation" width="100%" bgcolor="#eff0e5" style="border:1px solid #dadcc8"><tr><td style="padding:20px 22px"><p style="margin:0 0 8px;font-size:10px;letter-spacing:1.2px;font-weight:bold;color:${olive}">KARGO TAKİP NUMARASI</p><p style="margin:0;color:${ink};font-family:Consolas,'Courier New',monospace;font-size:22px;font-weight:bold;line-height:1.4;word-break:break-all;overflow-wrap:anywhere">${escape(o.tracking)}</p>${carrier?`<p style="margin:8px 0 0;font-size:13px;color:${olive}">${escape(carrier)}</p>`:''}${trackingLink?`<p style="margin:12px 0 0"><a href="${escape(trackingLink)}" style="font-weight:bold;color:${ink}">Kargomu takip et</a></p>`:''}<p style="margin:10px 0 0;font-size:12px;color:#625d52">Numaranın kargo firmasının sisteminde görünmesi biraz zaman alabilir.</p></td></tr></table></td></tr>`:''}
<tr><td class="pad" style="padding:0 34px"><table role="presentation" width="100%" style="border-top:1px solid ${line};border-bottom:1px solid ${line}"><tr><td style="padding:15px 0"><p style="margin:0;font-size:10px;letter-spacing:1.2px;color:${muted}">SİPARİŞ NUMARANIZ</p><p style="margin:3px 0 0;color:${ink};font-size:13px;font-weight:bold;word-break:break-all">${escape(o.id)}</p></td></tr></table></td></tr>
<tr><td class="pad" style="padding:22px 34px 0"><h2 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:23px;color:${ink}">Paketinizdeki hatıralar</h2><table width="100%" style="font-size:13px"><thead><tr><th align="left" style="padding:0 12px 10px 0;border-bottom:1px solid ${line};font-size:10px;font-weight:normal;letter-spacing:1px;color:${muted}">ÜRÜN / ADET</th><th align="right" style="padding:0 0 10px;border-bottom:1px solid ${line};font-size:10px;font-weight:normal;letter-spacing:1px;color:${muted}">TUTAR</th></tr></thead><tbody>${o.items.map(i=>`<tr><td class="item-name" style="padding:15px 12px 15px 0;border-bottom:1px solid ${line};vertical-align:top;overflow-wrap:anywhere"><strong style="font-weight:normal;color:#342e29">${escape(i.title)}</strong><br><span style="font-size:11px;color:${muted}">${i.quantity} adet</span></td><td align="right" style="padding:15px 0;border-bottom:1px solid ${line};white-space:nowrap;vertical-align:top">${money(i.unit_price*i.quantity)}</td></tr>`).join('')}</tbody></table></td></tr>
<tr><td class="pad" style="padding:14px 34px 24px"><table role="presentation" width="100%" style="font-size:13px">${row('Ürünler',money(productTotal))}${discount?row('İndirim','−'+money(discount)):''}${row('Kargo',o.shipping===0?'<span style="color:'+olive+'">Ücretsiz</span>':money(o.shipping))}${row('Toplam',money(o.total),`font-weight:bold;color:${ink};font-size:17px;padding-top:12px;`)}</table></td></tr>
<tr><td class="pad" style="padding:0 34px 30px"><table role="presentation"><tr><td bgcolor="${ink}" style="border-radius:3px;mso-padding-alt:13px 24px"><a href="https://aniidefterim.com/hesabim" style="display:inline-block;padding:13px 24px;border:1px solid ${ink};border-radius:3px;color:#ffffff;font-size:13px;font-weight:bold;text-decoration:none">Siparişimi görüntüle</a></td></tr></table>${!shipped?`<p style="margin:16px 0 0;font-size:12px;color:${muted}">Kargoya verdiğimizde takip numaranızı ayrıca e-posta ile paylaşacağız.</p>`:''}</td></tr>
<tr><td class="pad" bgcolor="#f5f0e7" style="padding:24px 34px;border-top:1px solid ${line}"><p style="margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:20px;color:${ink}">Bir sorunuz varsa, buradayız.</p><p style="margin:0 0 14px;font-size:12px;color:#625d52">Bu e-postayı yanıtlayarak bize ulaşabilirsiniz.</p><p style="margin:0;font-size:12px"><a href="mailto:aniidefterimm@gmail.com" style="color:${ink};text-decoration:underline">aniidefterimm@gmail.com</a><br><a href="tel:+905409945816" style="color:${ink};text-decoration:none">0540 994 58 16</a></p></td></tr>
<tr><td class="pad" style="padding:22px 34px;text-align:center"><p style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-size:16px;font-style:italic;color:${olive}">Saklamaya değer anılar için.</p><p class="foot-links" style="margin:0 0 15px;font-size:11px"><a href="https://aniidefterim.com/fotograf-baski" style="color:${muted};text-decoration:none">Fotoğraf Baskı</a>&nbsp; · &nbsp;<a href="https://aniidefterim.com/ani-defteri" style="color:${muted};text-decoration:none">Anı Defterleri</a>&nbsp; · &nbsp;<a href="https://aniidefterim.com/mektup-atolyesi" style="color:${muted};text-decoration:none">Mektup Atölyesi</a></p><p style="margin:0;font-size:10px;line-height:1.7;color:${muted}">Anı Defterim · <a href="https://aniidefterim.com/" style="color:${muted};text-decoration:none">aniidefterim.com</a><br>Bu e-posta siparişinizle ilgili bilgilendirme amacıyla gönderilmiştir.</p></td></tr>
</table><!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
 return {subject:`${heading} — ${o.id}`,text,html};
}

export async function processOrderEmails(env,{orderId,limit=10,scheduled=false}={}){
 if(!emailConfigured(env)){if(scheduled)await recordEmailRun(env,false,0);return {configured:false};}
 const time=now(),rows=(await env.DB.prepare("SELECT id FROM order_emails WHERE state IN ('pending','sending') AND next_at<=? AND lease_until<?"+(orderId?' AND order_id=?':'')+' ORDER BY created_at,id LIMIT ?').bind(time,time,...(orderId?[orderId]:[]),limit).all()).results;
 for(const row of rows){
  const token=crypto.randomUUID(),job=await env.DB.prepare("UPDATE order_emails SET state='sending',lease_token=?,lease_until=? WHERE id=? AND state IN ('pending','sending') AND next_at<=? AND lease_until<? RETURNING *").bind(token,time+120,row.id,time,time).first();if(!job)continue;
  const finish=async(state,error='',provider=null)=>env.DB.prepare("UPDATE order_emails SET state=?,last_error=?,provider_id=COALESCE(?,provider_id),sent_at=CASE WHEN ?='sent' THEN ? ELSE sent_at END,lease_until=0 WHERE id=? AND lease_token=?").bind(state,error,provider,state,now(),job.id,token).run();
  try{
   // Resend keys expire after 24h. Never automatically repeat an uncertain send beyond that window.
   if(job.first_attempt_at&&time-job.first_attempt_at>=23*3600){await finish('review','Gönderim sonucu belirsiz; mükerrer e-postayı önlemek için elle inceleyin.');continue;}
   const o=JSON.parse(job.snapshot),mail=String(o.customer.email||'');
   if(o.customer.test_order||o.id.startsWith('TEST-')||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)||/\.(invalid|test|example)$/i.test(mail)){await finish('skipped','Test siparişi veya geçersiz alıcı.');continue;}
   const live=await env.DB.prepare('SELECT status,payment_state FROM orders WHERE id=?').bind(job.order_id).first();
   if(!live||['cancelled','expired'].includes(live.status)||['refunded','refund_pending','review_required'].includes(live.payment_state)){await finish('skipped','Sipariş iptal, iade veya inceleme aşamasında.');continue;}
   const request=job.request_json||JSON.stringify({from:env.ORDER_EMAIL_FROM,to:[mail],reply_to:env.ORDER_EMAIL_REPLY_TO||'aniidefterimm@gmail.com',...orderEmailMessage(job.kind,o)});
   await env.DB.prepare('UPDATE order_emails SET request_json=COALESCE(request_json,?),first_attempt_at=COALESCE(first_attempt_at,?),attempts=attempts+1 WHERE id=? AND lease_token=?').bind(request,time,job.id,token).run();
   const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'order-email/'+job.id},body:request,signal:AbortSignal.timeout(15000)});
   const result=await response.json().catch(()=>({}));
   if(response.ok&&typeof result.id==='string'){await finish('sent','',result.id);continue;}
   if(response.status<500&&![408,409,429].includes(response.status)){await finish('failed','E-posta servisi isteği reddetti (HTTP '+response.status+').');continue;}
   if(response.status===409&&result.name!=='concurrent_idempotent_requests'){await finish('review','E-posta servisinde işlem anahtarı uyuşmazlığı.');continue;}
   throw Error('retry');
  }catch{
   await env.DB.prepare("UPDATE order_emails SET state='pending',next_at=?,lease_until=0,last_error='E-posta servisine erişilemedi; tekrar denenecek.' WHERE id=? AND lease_token=?").bind(now()+Math.min(3600,60*2**Math.min(job.attempts,6)),job.id,token).run();
  }
 }
 if(scheduled)await recordEmailRun(env,true,rows.length);
 return {configured:true,processed:rows.length};
}
