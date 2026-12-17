import {fail,text} from './domain.mjs';
const json=value=>Response.json(value,{headers:{'Cache-Control':'private, no-store'}});
const paid="status IN ('paid','printing','packing','shipped','delivered')";
const paidJoin="o.status IN ('paid','printing','packing','shipped','delivered')";
const all=async(env,sql,args=[]) => (await env.DB.prepare(sql).bind(...args).all()).results;
const first=(env,sql,args=[])=>env.DB.prepare(sql).bind(...args).first();
const parse=s=>{try{return JSON.parse(s);}catch{return {};}};
export function reportRange(params,time=Date.now()){
 const today=new Date(time+10800000).toISOString().slice(0,10),defaultStart=new Date(Date.parse(today+'T00:00:00Z')-29*86400000).toISOString().slice(0,10);
 const from=params.get('from')||defaultStart,to=params.get('to')||today;
 const valid=s=>{try{return /^\d{4}-\d{2}-\d{2}$/.test(s)&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;}catch{return false;}};
 if(!valid(from)||!valid(to))fail('Tarih aralığı geçersiz.');
 const start=Date.parse(from+'T00:00:00+03:00')/1000,end=Date.parse(to+'T00:00:00+03:00')/1000+86400;
 if(end<=start||end-start>366*86400)fail('En fazla 366 günlük geçerli bir aralık seçin.');
 return {from,to,start,end,days:(end-start)/86400};
}
function pagination(params){const page=Number(params.get('page')||1),limit=Number(params.get('limit')||25);if(!Number.isInteger(page)||page<1||page>100000||!Number.isInteger(limit)||limit<1||limit>100)fail('Sayfalama geçersiz.');return {page,limit,offset:(page-1)*limit};}
function query(params){return text(params.get('q')||'',150,false);}
export async function managementInsights(req,env,user){
 const url=new URL(req.url),p=url.pathname,params=url.searchParams;
 if(req.method!=='GET')return null;
 if(p==='/api/dashboard'||p==='/api/reports'){
  const range=reportRange(params),args=[range.start,range.end],span=range.end-range.start;
  const summary=await first(env,`SELECT COUNT(*) orders,COALESCE(SUM(CASE WHEN ${paid} THEN total ELSE 0 END),0) revenue,COALESCE(SUM(CASE WHEN ${paid} THEN 1 ELSE 0 END),0) paid_orders,COALESCE(SUM(CASE WHEN ${paid} THEN discount ELSE 0 END),0) discount,COALESCE(SUM(CASE WHEN ${paid} THEN shipping ELSE 0 END),0) shipping FROM orders WHERE archived_at IS NULL AND created_at>=? AND created_at<?`,args);
  const previous=await first(env,`SELECT COUNT(*) orders,COALESCE(SUM(CASE WHEN ${paid} THEN total ELSE 0 END),0) revenue FROM orders WHERE archived_at IS NULL AND created_at>=? AND created_at<?`,[range.start-span,range.start]);
  const daily=await all(env,`SELECT date(created_at,'unixepoch','+3 hours') day,COUNT(*) orders,COALESCE(SUM(CASE WHEN ${paid} THEN total ELSE 0 END),0) revenue FROM orders WHERE archived_at IS NULL AND created_at>=? AND created_at<? GROUP BY day ORDER BY day`,args);
  const statuses=await all(env,'SELECT status,COUNT(*) count FROM orders WHERE archived_at IS NULL GROUP BY status');
  const stock=await first(env,'SELECT COUNT(*) products,COALESCE(SUM(stock),0) units,COALESCE(SUM(CASE WHEN stock=0 THEN 1 ELSE 0 END),0) empty,COALESCE(SUM(CASE WHEN stock BETWEEN 1 AND 5 THEN 1 ELSE 0 END),0) low,COALESCE(SUM(CASE WHEN active=1 THEN 1 ELSE 0 END),0) active FROM products WHERE deleted_at IS NULL');
  const customers=await first(env,'SELECT COUNT(*) total,COALESCE(SUM(CASE WHEN created_at>=? AND created_at<? THEN 1 ELSE 0 END),0) new_customers FROM users',args);
  const top=await all(env,`SELECT i.product_id,i.title,SUM(i.quantity) quantity,SUM(i.unit_price*i.quantity) revenue FROM order_items i JOIN orders o ON o.id=i.order_id WHERE ${paidJoin} AND o.created_at>=? AND o.created_at<? GROUP BY i.product_id,i.title ORDER BY revenue DESC LIMIT 10`,args);
  const categories=await all(env,`SELECT p.category,SUM(i.quantity) quantity,SUM(i.quantity*i.unit_price) revenue FROM order_items i JOIN orders o ON o.id=i.order_id JOIN products p ON p.id=i.product_id WHERE ${paidJoin} AND o.created_at>=? AND o.created_at<? GROUP BY p.category ORDER BY revenue DESC`,args);
  const recent=await all(env,'SELECT id,status,total,customer,created_at,tracking_number FROM orders WHERE archived_at IS NULL ORDER BY created_at DESC LIMIT 8');
  return json({range,summary,previous,daily,statuses,stock,customers,top,categories,recent:recent.map(o=>({...o,customer:parse(o.customer)})),generatedAt:new Date().toISOString()});
 }
 if(p==='/api/orders'){
  const paging=pagination(params),q=query(params),status=params.get('status')||'',scope=params.get('scope')||'';let where=params.get('archive')==='1'?'archived_at IS NOT NULL':'archived_at IS NULL',args=[];
  if(status){if(!['pending','paid','printing','packing','shipped','delivered','cancelled','expired'].includes(status))fail('Durum geçersiz.');where+=' AND status=?';args.push(status);}
  if(scope==='production')where+=" AND status IN ('paid','printing','packing') AND payment_state IN ('legacy','paid','partially_refunded')";
  if(scope==='shipping')where+=" AND status IN ('packing','shipped','delivered')";
  if(q){where+=" AND (instr(lower(id),lower(?))>0 OR instr(lower(json_extract(customer,'$.name')),lower(?))>0 OR instr(lower(json_extract(customer,'$.email')),lower(?))>0 OR instr(tracking_number,?)>0)";args.push(q,q,q,q);}
  if(params.has('from')||params.has('to')){const r=reportRange(params);where+=' AND created_at>=? AND created_at<?';args.push(r.start,r.end);}
  const {total}=await first(env,'SELECT COUNT(*) total FROM orders WHERE '+where,args);
  const orders=await all(env,'SELECT * FROM orders WHERE '+where+' ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?',[...args,paging.limit,paging.offset]);
  return json({orders:orders.map(({idempotency_key,...o})=>({...o,customer:parse(o.customer)})),total,...paging});
 }
 if(p==='/api/customers'){
  const paging=pagination(params),q=query(params),where="(instr(lower(u.name),lower(?))>0 OR instr(lower(u.email),lower(?))>0 OR instr(u.phone,?)>0)";
  const {total}=await first(env,'SELECT COUNT(*) total FROM users u WHERE '+where,[q,q,q]);
  const customers=await all(env,`SELECT u.id,u.name,u.email,u.phone,u.created_at,COUNT(o.id) orders,COALESCE(SUM(CASE WHEN o.${paid} THEN o.total ELSE 0 END),0) revenue,MAX(o.created_at) last_order FROM users u LEFT JOIN orders o ON o.user_id=u.id AND o.archived_at IS NULL WHERE ${where} GROUP BY u.id ORDER BY u.created_at DESC,u.id LIMIT ? OFFSET ?`,[q,q,q,paging.limit,paging.offset]);
  return json({customers,total,...paging});
 }
 if(p==='/api/customer'){
  const id=text(params.get('id'),60),customer=await first(env,'SELECT id,name,email,phone,created_at FROM users WHERE id=?',[id]);if(!customer)fail('Müşteri bulunamadı.',404);
  const orders=await all(env,'SELECT id,status,total,created_at,tracking_number FROM orders WHERE user_id=? AND archived_at IS NULL ORDER BY created_at DESC LIMIT 100',[id]);
  const stats=await first(env,`SELECT COUNT(*) orders,COALESCE(SUM(CASE WHEN ${paid} THEN total ELSE 0 END),0) revenue FROM orders WHERE user_id=? AND archived_at IS NULL`,[id]);
  const drafts=await first(env,'SELECT COUNT(*) count FROM drafts WHERE owner_id=?',[id]);return json({customer,orders,stats,drafts:drafts.count});
 }
 if(p==='/api/categories')return json({categories:await all(env,'SELECT category,COUNT(*) products,SUM(stock) stock,SUM(CASE WHEN active=1 THEN 1 ELSE 0 END) active,SUM(CASE WHEN stock=0 THEN 1 ELSE 0 END) empty FROM products WHERE deleted_at IS NULL GROUP BY category ORDER BY category')});
 if(p==='/api/audit'){
  const paging=pagination(params),q=query(params),args=[q,q,q],where='(instr(lower(actor),lower(?))>0 OR instr(lower(action),lower(?))>0 OR instr(lower(target),lower(?))>0)';
  const {total}=await first(env,'SELECT COUNT(*) total FROM audit_log WHERE '+where,args);return json({events:await all(env,'SELECT * FROM audit_log WHERE '+where+' ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?',[...args,paging.limit,paging.offset]),total,...paging});
 }
 if(p==='/api/marketing'){
  const paging=pagination(params),q=query(params),{total}=await first(env,'SELECT COUNT(*) total FROM newsletter WHERE instr(lower(email),lower(?))>0',[q]);
  const subscribers=await all(env,'SELECT email,created_at FROM newsletter WHERE instr(lower(email),lower(?))>0 ORDER BY created_at DESC,email LIMIT ? OFFSET ?',[q,paging.limit,paging.offset]);
  const coupons=await all(env,`SELECT coupon,COUNT(*) orders,SUM(discount) discount,SUM(total) revenue FROM orders WHERE ${paid} AND coupon<>'' GROUP BY coupon`);
  const clubCount=await first(env,'SELECT COUNT(*) total FROM mail_club_waitlist WHERE instr(lower(email),lower(?))>0',[q]);
  const clubSubscribers=await all(env,'SELECT email,created_at FROM mail_club_waitlist WHERE instr(lower(email),lower(?))>0 ORDER BY created_at DESC,email LIMIT ? OFFSET ?',[q,paging.limit,paging.offset]);
  return json({subscribers,total,coupons,clubSubscribers,clubTotal:clubCount.total,...paging});
 }
 if(p==='/api/system'){
  const start=Date.now();await first(env,'SELECT 1 ok');const databaseMs=Date.now()-start;
  const range=reportRange(params),routes=await all(env,'SELECT route,SUM(requests) requests,SUM(errors) errors,SUM(client_errors) client_errors,SUM(duration_ms) duration_ms,MAX(max_ms) max_ms FROM telemetry_daily WHERE day>=? AND day<=? GROUP BY route ORDER BY requests DESC',[range.from,range.to]);
  const daily=await all(env,'SELECT day,SUM(requests) requests,SUM(errors) errors,SUM(client_errors) client_errors,SUM(duration_ms) duration_ms FROM telemetry_daily WHERE day>=? AND day<=? GROUP BY day ORDER BY day',[range.from,range.to]);
  const totals=await first(env,'SELECT COUNT(*) photos,COALESCE(SUM(size),0) bytes FROM photos');
  const sessions=await first(env,'SELECT COUNT(*) count FROM sessions WHERE expires_at>?',[Math.floor(Date.now()/1000)]);
  const metadata=await first(env,'SELECT MIN(day) since FROM telemetry_daily');
  let backup=null,backupError=null;if(env.BACKUPS){try{const object=await env.BACKUPS.get('state/status.json');if(object){const s=await object.json();backup={outcome:s.outcome,checkedAt:s.checkedAt,rows:s.rows,files:s.files,newRows:s.newRows,newFiles:s.newFiles,fingerprint:s.fingerprint};}}catch{backupError='Yedek durumu okunamadı.';}}
  const clientErrors=await all(env,'SELECT route,kind,SUM(count) count FROM client_error_daily WHERE day>=? AND day<=? GROUP BY route,kind ORDER BY count DESC',[range.from,range.to]);const jsMeta=await first(env,'SELECT MIN(day) since FROM client_error_daily');return json({clientErrors,clientErrorsSince:jsMeta.since,range,routes,daily,databaseMs,photos:totals,sessions:sessions.count,since:metadata.since,backup,backupConfigured:!!env.BACKUPS,backupError,generatedAt:new Date().toISOString()});
 }
 return null;
}
