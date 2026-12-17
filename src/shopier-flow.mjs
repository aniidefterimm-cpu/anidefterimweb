import {metaCheckoutContext,processMetaPurchases} from './meta-purchase.mjs';
import {checkoutPolicy} from './order-lifecycle.mjs';
import {shopierCheckoutUrl} from './shopier-checkout.mjs';
import {deliverySaveStatement} from './customer-delivery.mjs';
import {trustedTrackingUrl} from './shipping-shared.mjs';
import {processOrderEmails} from './order-emails.mjs';
import {minimumOrderMessage} from './store-settings-shared.mjs';
import {formatClubPricingMarkup} from './mail-club-purchase.mjs';
import {formatShippingMarkup} from './store-settings-shared.mjs';
import {infoPages} from './info-pages.mjs';
import {productKind} from './product-kind.mjs';
import {fail,text,email,unitPrice} from './domain.mjs';
import {resolveProductOptions} from './product-options.mjs';
import {readWorkshopPricing} from './pricing-store.mjs';
import {couponTotals,couponClaim,couponClaimError} from './coupons.mjs';
import {decryptSecret} from './secrets.mjs';
const now=()=>Math.floor(Date.now()/1000),uuid=()=>crypto.randomUUID();
const parse=s=>{try{return JSON.parse(s);}catch{return {};}};
const sum=(list,key)=>list.reduce((n,x)=>n+x[key],0);
export const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',typeof value==='string'?new TextEncoder().encode(value):value)),b=>b.toString(16).padStart(2,'0')).join('');
export function cents(value){if(typeof value!=='string'||!/^\d+(?:\.\d{1,2})?$/.test(value))return null;const [whole,fraction='']=value.split('.'),n=Number(whole)*100+Number(fraction.padEnd(2,'0'));return Number.isSafeInteger(n)?n:null;}
export async function shopier(env,path,method='GET',body){
 if(!env.SHOPIER_TOKEN)fail('Ödeme bağlantısı kullanılamıyor.',503);
 let r;try{r=await fetch('https://api.shopier.com/v1/'+path,{method,headers:{Authorization:'Bearer '+env.SHOPIER_TOKEN,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)});}catch{throw Object.assign(Error('Sağlayıcı yanıtı doğrulanamadı.'),{status:502,uncertain:method!=='GET'});}
 if(!r.ok)throw Object.assign(Error('Ödeme sağlayıcısı işlemi tamamlamadı.'),{status:502,providerStatus:r.status,uncertain:method!=='GET'&&(r.status>=500||r.status===429)});
 try{return r.status===204?null:await r.json();}catch{throw Object.assign(Error('Sağlayıcı yanıtı okunamadı.'),{status:502,uncertain:method!=='GET'});}
}
export async function paymentReady(env){if(env.SHOPIER_ENABLED!=='1'||!env.SHOPIER_TOKEN)return false;return (await env.DB.prepare("SELECT COUNT(*) n FROM shopier_webhooks WHERE active=1 AND event IN ('order.created','refund.requested','refund.updated')").first()).n>=3;}
const payment=(env,id)=>env.DB.prepare('SELECT p.*,o.user_id,o.cart_id,o.status,o.total,o.customer,o.payment_state,o.stock_reserved FROM shopier_payments p JOIN orders o ON o.id=p.order_id WHERE p.order_id=?').bind(id).first();
export async function checkout(env,user,cart,b,key,request){
 if(!user)fail('Sipariş için hesabınıza giriş yapın.',401);if(!await paymentReady(env))fail('Ödeme bağlantısı henüz hazır değil.',503);
 if(b.terms!==true||b.pre_information!==true)fail('Ön bilgilendirme ve satış koşullarını onaylayın.');
 key=text(key,100);const customer={name:text(b.name,100),email:email(b.email),phone:text(b.phone,30),city:text(b.city,60),district:text(b.district,60),address:text(b.address,1000),note:text(b.note||'',1000,false)};
 if(!/^\+?[\d\s()-]{10,20}$/.test(customer.phone))fail('Telefon numarası geçersiz.');
 const signature=await digest(JSON.stringify({customer,coupon:b.coupon||'',expected_total:b.expected_total})),idem=user.id+':'+key;
 const existing=await env.DB.prepare('SELECT id FROM orders WHERE idempotency_key=?').bind(idem).first();if(existing){const p=await payment(env,existing.id);if(!p||p.request_hash!==signature)fail('Bu işlem anahtarı farklı bir siparişe ait.',409);return checkoutResult(env,p);}
 const rows=(await env.DB.prepare('SELECT c.*,p.title,p.price,p.category,p.options,p.product_type,p.stock,p.active FROM cart_items c JOIN products p ON p.id=c.product_id WHERE c.cart_id=? ORDER BY c.id').bind(cart.id).all()).results;
 if(!rows.length||rows.length>30)fail('Sepetinizi kontrol edin.');const pricing=(await readWorkshopPricing(env)).config;
 for(const row of rows){row.raw_customization=row.customization;row.customization=parse(row.customization);if(!row.active||row.stock<row.quantity)fail('Bir ürünün stoğu yetersiz.',409);const config=resolveProductOptions(row,row.customization,pricing);row.customization.option_labels=config.labels;row.unit_price=unitPrice(row,row.customization,pricing);if(productKind(row)==='photo'&&(!row.customization.print_count||row.customization.photos?.length!==row.customization.print_count||new Set(row.customization.photos).size!==row.customization.print_count))fail('Fotoğraf adedi veya dosyaları geçersiz.');const photos=[...new Set(row.customization.photos||[])];for(let offset=0;offset<photos.length;offset+=90){const part=photos.slice(offset,offset+90),owned=await env.DB.prepare('SELECT id FROM photos WHERE owner_id=? AND id IN ('+part.map(()=>'?').join(',')+')').bind(cart.owner,...part).all();if(owned.results.length!==part.length)fail('Fotoğraf erişimi reddedildi.',403);}}
 const priced=await couponTotals(env,rows,b.coupon||'',user,pricing),total=priced.totals;
 if(!priced.minimumOrder.eligible)fail(minimumOrderMessage(priced.minimumOrder),409);
 if(!Number.isSafeInteger(total.total)||total.total<=0||b.expected_total!==total.total)fail('Sepet toplamı değişti. Sayfayı yenileyin.',409);
 const id='AD-'+uuid().replaceAll('-','').slice(0,16).toUpperCase(),created=now(),expires=created+checkoutPolicy.paymentTimeoutSeconds;
 const label=rows.length===1?(rows[0].customization.print_count?rows[0].customization.print_count+' adet '+rows[0].customization.size+' fotoğraf baskısı':rows[0].title):'Kişiye özel fiziksel hatıra ürünleri';
 const title=label.slice(0,110)+' | '+id;const legalSections=path=>infoPages.find(p=>p.path===path).sections.map(section=>({...section,html:formatClubPricingMarkup(formatShippingMarkup(section.html,priced.shippingPolicy),pricing.mailClub.plan.monthly)}));const documents={preInformation:legalSections('/on-bilgilendirme'),salesContract:legalSections('/mesafeli-satis-sozlesmesi')};const legalSnapshot=JSON.stringify({customer,items:rows.map(r=>({product:r.product_id,title:r.title,quantity:r.quantity,unitPrice:r.unit_price,customization:r.customization})),totals:total});const legalHash=await digest(legalSnapshot+JSON.stringify(documents));
 const metaContext=await metaCheckoutContext(request,user,b.meta);
 try{await env.DB.batch([
 deliverySaveStatement(env,user.id,customer),
 env.DB.prepare("INSERT INTO orders(id,user_id,cart_id,subtotal,discount,shipping,total,customer,coupon,idempotency_key,created_at,expires_at,payment_state) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,'pending_payment')").bind(id,user.id,cart.id,total.subtotal,total.discount,total.shipping,total.total,JSON.stringify(customer),total.coupon,idem,created,expires),
 ...(metaContext?[env.DB.prepare('INSERT INTO meta_order_context(order_id,user_id,user_data,consent_version,consent_at) VALUES(?,?,?,?,?)').bind(id,user.id,metaContext.user_data,metaContext.version,metaContext.at)]:[]),
 ...rows.map(r=>env.DB.prepare('INSERT INTO order_items VALUES(?,?,?,?,?,?,?)').bind(uuid(),id,r.product_id,r.title,r.quantity,r.unit_price,JSON.stringify(r.customization))),
 ...rows.map(r=>env.DB.prepare('INSERT INTO checkout_cart_snapshots VALUES(?,?,?,?)').bind(id,r.id,r.quantity,r.raw_customization)),...couponClaim(env,id,priced.coupon),
 env.DB.prepare("INSERT INTO shopier_payments(order_id,reference,state,request_hash,provider_title,created_at,expires_at) VALUES(?,?,'new',?,?,?,?)").bind(id,id,signature,title,created,expires),
 env.DB.prepare('INSERT INTO checkout_legal(id,user_id,cart_id,version,content_hash,snapshot,documents,created_at,expires_at,accepted_at,order_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(id,user.id,cart.id,'sales-2026-12-08',legalHash,legalSnapshot,JSON.stringify(documents),created,expires,created,id),
 env.DB.prepare('INSERT INTO audit_log VALUES(?,?,?,?,?)').bind(uuid(),'customer:'+user.id,'checkout.consent',JSON.stringify({order:id,version:'sales-2026-12-08',preInformation:true,salesTerms:true}),created)
 ]);}catch(e){const duplicate=await env.DB.prepare('SELECT id FROM orders WHERE idempotency_key=?').bind(idem).first();if(duplicate){const prior=await payment(env,duplicate.id);if(prior?.request_hash!==signature)fail('İşlem anahtarı farklı bir siparişe ait.',409);return checkoutResult(env,prior);}const message=couponClaimError(e);if(message)fail(message,409);if(String(e).includes('CHECK'))fail('Stok değişti. Sepetinizi yenileyin.',409);throw e;}
 return checkoutResult(env,await payment(env,id));
}
async function checkoutResult(env,p){
 if(['cancelled','expired','failed'].includes(p.state))throw Object.assign(Error('Bu ödeme denemesi kapandı. Yeniden sipariş oluşturabilirsiniz.'),{status:409,resetCheckout:true});
 if(p.state==='new')await createProduct(env,p);
 p=await payment(env,p.order_id);return {orderId:p.order_id,state:p.state,checkoutUrl:p.state==='pending_payment'?shopierCheckoutUrl(p.checkout_url):null};
}
async function createProduct(env,p){
 const lease=uuid();const locked=await env.DB.prepare("UPDATE shopier_payments SET state='creating',lease_token=?,lease_until=? WHERE order_id=? AND state='new'").bind(lease,now()+90,p.order_id).run();if(locked.meta.changes!==1)return;
 const items=(await env.DB.prepare('SELECT * FROM order_items WHERE order_id=? ORDER BY id').bind(p.order_id).all()).results;
 const description=items.map(i=>{const c=parse(i.customization);return i.title+' × '+i.quantity+'\n'+[c.print_count?c.print_count+' fotoğraf':'',c.size,c.finish,c.border,c.pages,...(c.option_labels||[]).map(x=>x.group+': '+x.value)].filter(Boolean).join(' · ');}).join('\n\n')+'\n\nSipariş referansı: '+p.reference+'\nÜrün, kişiselleştirme ve kargo dahil toplam: '+(p.total/100).toFixed(2)+' TL. Özel içerikler güvenli baskı sisteminde saklanır.';
 try{const product=await shopier(env,'products','POST',{title:p.provider_title,description,type:'physical',media:[{type:'image',url:new URL('/assets/brand-logo.jpg',env.APP_ORIGIN).href,placement:1}],priceData:{currency:'TRY',price:(p.total/100).toFixed(2),shippingPrice:'0.00',discount:false},stockQuantity:1,shippingPayer:'sellerPays',customListing:true,dispatchDuration:3});
 if(!product?.id||typeof product.url!=='string'||!shopierCheckoutUrl(product.url))throw Object.assign(Error('Ürün bağlantısı doğrulanamadı.'),{uncertain:true});
 await bindProduct(env,p,product);
 }catch(e){if(e.uncertain){await env.DB.prepare("UPDATE shopier_payments SET state='creation_unknown',last_error='Ürün oluşturma sonucu belirsiz',next_check_at=?,lease_until=0 WHERE order_id=? AND lease_token=?").bind(now()+60,p.order_id,lease).run();}
 else{await env.DB.batch([env.DB.prepare("UPDATE shopier_payments SET state='failed',cleanup_state='done',last_error='Ürün oluşturulamadı',lease_until=0 WHERE order_id=? AND lease_token=?").bind(p.order_id,lease),env.DB.prepare("UPDATE orders SET payment_state='failed',status='cancelled' WHERE id=? AND status='pending'").bind(p.order_id)]);}
 if(!e.uncertain)e.resetCheckout=true;throw e;}
}
async function bindProduct(env,p,product){await env.DB.batch([
 env.DB.prepare("UPDATE shopier_payments SET product_id=?,checkout_url=?,state=CASE WHEN state IN ('creating','creation_unknown') THEN 'pending_payment' ELSE state END,lease_until=0,last_error='' WHERE order_id=? AND product_id IS NULL").bind(String(product.id),product.url,p.order_id),
 env.DB.prepare('UPDATE orders SET provider_product_id=?,checkout_url=? WHERE id=? AND provider_product_id IS NULL').bind(String(product.id),product.url,p.order_id)
 ]);}
export function matchesPayment(p,order){
 const line=order?.lineItems?.length===1?order.lineItems[0]:null;
 return !!(order?.paymentStatus==='paid'&&order.currency==='TRY'&&cents(order.totals?.total)===p.total&&cents(order.totals?.shipping)===0&&line&&String(line.productId)===p.product_id&&line.title===p.provider_title&&line.title.endsWith(' | '+p.reference)&&line.type==='physical'&&line.quantity===1&&cents(line.price)===p.total&&cents(line.total)===p.total&&typeof order.id==='string'&&order.id.length>0);
}
export async function reconcileOrder(env,p,providerOrderId){
 const order=await shopier(env,'orders/'+encodeURIComponent(providerOrderId));
 if(String(order.id)!==String(providerOrderId)||!matchesPayment(p,order)){
 await env.DB.prepare("UPDATE shopier_payments SET last_error='Ödeme referansı, ürün, tutar veya para birimi uyuşmuyor' WHERE order_id=?").bind(p.order_id).run();return false;}
 if(p.provider_order_id&&p.provider_order_id!==String(order.id)){await env.DB.prepare("UPDATE shopier_payments SET last_error='Birden fazla ödeme kaydı: yönetici incelemesi gerekli' WHERE order_id=?").bind(p.order_id).run();return false;}
 const time=now();
 await env.DB.batch([
 env.DB.prepare("UPDATE shopier_payments SET provider_order_id=?,review_required=CASE WHEN NOT EXISTS(SELECT 1 FROM orders WHERE id=shopier_payments.order_id AND status IN ('pending','paid','printing','packing','shipped','delivered') AND stock_reserved=1) THEN 1 ELSE review_required END,state=CASE WHEN EXISTS(SELECT 1 FROM orders WHERE id=? AND status='pending' AND stock_reserved=1) OR state IN ('paid','partially_refunded','refund_pending','refunded') THEN CASE WHEN state IN ('partially_refunded','refund_pending','refunded') THEN state ELSE 'paid' END ELSE 'review_required' END,settled_at=COALESCE(settled_at,?),last_error='' WHERE order_id=? AND (provider_order_id IS NULL OR provider_order_id=?)").bind(String(order.id),p.order_id,time,p.order_id,String(order.id)),
 env.DB.prepare("UPDATE orders SET payment_state=(SELECT state FROM shopier_payments WHERE order_id=?),provider_order_id=?,status=CASE WHEN status='pending' AND (SELECT state FROM shopier_payments WHERE order_id=?)='paid' THEN 'paid' ELSE status END WHERE id=?").bind(p.order_id,String(order.id),p.order_id,p.order_id),
 env.DB.prepare("DELETE FROM cart_items WHERE cart_id IN (SELECT c.id FROM carts c JOIN orders o ON o.user_id=c.user_id WHERE o.id=?) AND EXISTS(SELECT 1 FROM checkout_cart_snapshots s JOIN shopier_payments p ON p.order_id=s.order_id WHERE s.order_id=? AND s.cart_item_id=cart_items.id AND s.quantity=cart_items.quantity AND s.customization=cart_items.customization AND p.state IN ('paid','partially_refunded'))").bind(p.order_id,p.order_id)
 ]);
 const settled=await payment(env,p.order_id);for(const refund of (order.refunds||[]).slice(0,20))if(refund.id)await reconcileRefund(env,settled,refund.id);
 await refreshRefundState(env,await payment(env,p.order_id));await syncShopierShipment(env,p,order,order.fulfillments||[]);await processOrderEmails(env,{orderId:p.order_id}).catch(()=>{});await processMetaPurchases(env,{orderId:p.order_id}).catch(()=>{});return true;
}
export async function receiveWebhook(req,env,ctx,raw){
 const channel=req.url.split('/').pop(),config=await env.DB.prepare('SELECT * FROM shopier_webhooks WHERE id=? AND active=1').bind(channel).first();if(!config)fail('Bildirim bulunamadı.',404);
 const signature=req.headers.get('Shopier-Signature');if(!signature||!/^[-A-Za-z0-9+/]+={0,2}$/.test(signature))fail('İmza geçersiz.',401);
 let bytes;try{bytes=Uint8Array.from(atob(signature),c=>c.charCodeAt(0));}catch{fail('İmza geçersiz.',401);}
 const token=await decryptSecret(config.token_enc,env.SECRET_KEY),key=await crypto.subtle.importKey('raw',new TextEncoder().encode(token),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 if(!await crypto.subtle.verify('HMAC',key,bytes,raw))fail('İmza geçersiz.',401);
 let b;try{b=JSON.parse(new TextDecoder().decode(raw));}catch{fail('Bildirim verisi geçersiz.');}
 const kind=config.event,remote=kind.startsWith('refund.')?b.orderId:b.id;if(typeof remote!=='string'||!remote.length||remote.length>100)fail('Bildirim kimliği geçersiz.');
 let p=kind==='order.fulfilled'?await env.DB.prepare('SELECT order_id FROM shopier_payments WHERE provider_order_id=?').bind(remote).first():null;if(kind.startsWith('refund.'))p=await env.DB.prepare('SELECT order_id FROM shopier_payments WHERE provider_order_id=?').bind(remote).first();else if(!p)for(const line of b.lineItems||[]){p=await env.DB.prepare('SELECT order_id FROM shopier_payments WHERE product_id=?').bind(String(line.productId)).first();if(p)break;}
 if(!p)return {ok:true,ignored:true};
 const eventId=await digest(channel+':'+await digest(raw));await env.DB.prepare('INSERT OR IGNORE INTO payment_events(id,kind,provider_order_id,order_id,created_at) VALUES(?,?,?,?,?)').bind(eventId,kind,remote,p.order_id,now()).run();
 ctx.waitUntil(processEvent(env,eventId).catch(()=>{}));return {ok:true};
}
export async function processEvent(env,id){
 const lease=uuid(),time=now(),locked=await env.DB.prepare("UPDATE payment_events SET state='processing',lease_token=?,lease_until=?,attempts=attempts+1 WHERE id=? AND state<>'done' AND state<>'ignored' AND next_at<=? AND lease_until<? RETURNING *").bind(lease,time+90,id,time,time).first();if(!locked)return;
 try{const p=await payment(env,locked.order_id);if(!p)throw Error('Sipariş eşleşmedi.');const okay=await reconcileOrder(env,p,locked.provider_order_id);await env.DB.prepare("UPDATE payment_events SET state=?,processed_at=?,lease_until=0,last_error='' WHERE id=? AND lease_token=?").bind(okay?'done':'ignored',now(),id,lease).run();}
 catch{await env.DB.prepare("UPDATE payment_events SET state='retry',next_at=?,lease_until=0,last_error='Sağlayıcı doğrulaması yeniden denenecek' WHERE id=? AND lease_token=?").bind(now()+Math.min(21600,30*2**Math.min(locked.attempts,10)),id,lease).run();}
}
export async function cancelPayment(env,user,id){
 const p=await payment(env,text(id,60));if(!p||p.user_id!==user?.id)fail('Sipariş bulunamadı.',404);if(p.status!=='pending')fail('Bu sipariş iptal edilemez.',409);
 await env.DB.batch([env.DB.prepare("UPDATE orders SET payment_state='cancelled',status='cancelled' WHERE id=? AND status='pending'").bind(p.order_id),env.DB.prepare("UPDATE shopier_payments SET state='cancelled' WHERE order_id=? AND EXISTS(SELECT 1 FROM orders WHERE id=? AND status='cancelled')").bind(p.order_id,p.order_id)]);
 return {ok:true};
}
async function closeProduct(env,p){
 const remote=await shopier(env,'products/'+encodeURIComponent(p.product_id));if(String(remote.id)!==p.product_id||remote.title!==p.provider_title||remote.type!=='physical'||cents(remote.priceData?.price)!==p.total||remote.priceData?.currency!=='TRY')throw Error('Ürün sahipliği doğrulanamadı.');
 await shopier(env,'products/'+encodeURIComponent(p.product_id),'PUT',{stockQuantity:0});
 await env.DB.prepare("UPDATE shopier_payments SET cleanup_state='done' WHERE order_id=?").bind(p.order_id).run();
}
async function checkOrders(env,p){
 // One custom physical product has a stock of one; page through results rather than guessing unpaid status.
 for(let page=1;page<=5;page++){const rows=await shopier(env,'orders?productId='+encodeURIComponent(p.product_id)+'&limit=50&page='+page);if(!Array.isArray(rows))throw Error('Sipariş listesi doğrulanamadı.');for(const o of rows)if(o.paymentStatus==='paid')await reconcileOrder(env,await payment(env,p.order_id),o.id);if(rows.length<50)return;}
 throw Error('Sipariş listesi inceleme gerektiriyor.');
}
async function recoverProduct(env,p){
 let match;for(let page=1;page<=5;page++){const rows=await shopier(env,'products?dateStart='+encodeURIComponent(new Date((p.created_at-60)*1000).toISOString())+'&limit=100&page='+page);if(!Array.isArray(rows))throw Error('Ürün listesi doğrulanamadı.');const matches=rows.filter(x=>x.title===p.provider_title&&x.type==='physical'&&x.priceData?.currency==='TRY'&&cents(x.priceData.price)===p.total);if(matches.length>1||match&&matches.length)throw Error('Birden çok ürün: yönetici incelemesi gerekli.');if(matches.length)match=matches[0];if(rows.length<100){if(match)await bindProduct(env,p,match);return;}}
}
export async function reconcileRefund(env,p,id){
 const r=await shopier(env,'refunds/'+encodeURIComponent(id)),amount=cents(r.total);if(String(r.id)!==String(id)||String(r.orderId)!==p.provider_order_id||r.currency!=='TRY'||!amount||amount>p.total||!['pending','failed','succeeded'].includes(r.status))throw Error('İade doğrulanamadı.');
 let existing=await env.DB.prepare('SELECT id FROM payment_refunds WHERE provider_id=?').bind(String(r.id)).first();if(!existing&&typeof r.note==='string'){const uncertain=(await env.DB.prepare("SELECT id,amount FROM payment_refunds WHERE order_id=? AND provider_id IS NULL AND state IN ('processing','unknown')").bind(p.order_id).all()).results;const candidate=uncertain.find(x=>x.amount===amount&&r.note.startsWith('İade referansı: '+x.id));if(candidate){await env.DB.prepare('UPDATE payment_refunds SET provider_id=? WHERE id=? AND provider_id IS NULL').bind(String(r.id),candidate.id).run();existing=candidate;}}
 if(existing)await env.DB.prepare('UPDATE payment_refunds SET state=?,updated_at=? WHERE id=?').bind(r.status,now(),existing.id).run();else await env.DB.prepare('INSERT OR IGNORE INTO payment_refunds VALUES(?,?,?,?,?,?,?,?,?,?)').bind('remote:'+r.id,p.order_id,amount,r.status,String(r.id),'shopier','Sağlayıcıdan doğrulandı',now(),now(),'').run();
 await refreshRefundState(env,await payment(env,p.order_id));
}
async function refreshRefundState(env,p){
 const refunded=(await env.DB.prepare("SELECT COALESCE(SUM(amount),0) n FROM payment_refunds WHERE order_id=? AND state='succeeded'").bind(p.order_id).first()).n;
 const active=await env.DB.prepare("SELECT id FROM payment_refunds WHERE order_id=? AND state IN ('pending','processing','unknown') LIMIT 1").bind(p.order_id).first();
 const state=refunded>=p.total?'refunded':active?'refund_pending':p.review_required?'review_required':refunded>0?'partially_refunded':'paid';
 await env.DB.batch([env.DB.prepare('UPDATE shopier_payments SET state=? WHERE order_id=?').bind(state,p.order_id),env.DB.prepare("UPDATE orders SET payment_state=?,status=CASE WHEN ?='refunded' THEN 'cancelled' ELSE status END WHERE id=?").bind(state,state,p.order_id)]);
}
export async function requestRefund(env,actor,b){
 const id=text(b.id,60),amount=b.amount;if(!Number.isSafeInteger(amount)||amount<=0)fail('İade tutarı geçersiz.');const p=await payment(env,id);if(!p)fail('İadeye uygun ödeme bulunamadı.',409);
 const rid=b.key?text(b.key,80):uuid();const existing=await env.DB.prepare('SELECT id,order_id,amount,state FROM payment_refunds WHERE id=?').bind(rid).first();if(existing){if(existing.order_id!==id||existing.amount!==amount)fail('İade işlem anahtarı farklı bir talebe ait.',409);return {id:existing.id,state:existing.state};}if(!['paid','partially_refunded','review_required'].includes(p.state))fail('İadeye uygun ödeme bulunamadı.',409);try{await env.DB.batch([env.DB.prepare("INSERT INTO payment_refunds(id,order_id,amount,state,actor,note,created_at,updated_at) VALUES(?,?,?,'pending',?,?,?,?)").bind(rid,id,amount,actor.email,text(b.note||'',500,false),now(),now()),env.DB.prepare("UPDATE shopier_payments SET state='refund_pending' WHERE order_id=?").bind(id),env.DB.prepare("UPDATE orders SET payment_state='refund_pending' WHERE id=?").bind(id),env.DB.prepare('INSERT INTO audit_log VALUES(?,?,?,?,?)').bind(uuid(),actor.email,'refund.request',JSON.stringify({id,refund:rid,amount}),now())]);}catch{fail('İade tutarı kalan bedeli aşıyor veya bekleyen bir talep var.',409);}return {id:rid,state:'pending'};
}
async function submitRefund(env,r){
 const locked=await env.DB.prepare("UPDATE payment_refunds SET state='processing',updated_at=? WHERE id=? AND state='pending' AND provider_id IS NULL").bind(now(),r.id).run();if(locked.meta.changes!==1)return;
 const p=await payment(env,r.order_id);try{const remote=await shopier(env,'refunds','POST',{orderId:p.provider_order_id,amount:(r.amount/100).toFixed(2),note:'İade referansı: '+r.id+(r.note?' · '+r.note:'')});if(!remote?.id)throw Object.assign(Error('İade sonucu belirsiz.'),{uncertain:true});await env.DB.prepare("UPDATE payment_refunds SET provider_id=?,state='pending',updated_at=? WHERE id=?").bind(String(remote.id),now(),r.id).run();await reconcileRefund(env,p,remote.id);}catch(e){await env.DB.prepare('UPDATE payment_refunds SET state=?,last_error=?,updated_at=? WHERE id=?').bind(e.uncertain?'unknown':'failed',e.uncertain?'Sonuç belirsiz; tekrar tahsilat/iade isteği gönderilmez':'İade talebi tamamlanamadı',now(),r.id).run();await refreshRefundState(env,await payment(env,r.order_id));}
}
export async function paymentMaintenance(env){
 if(!env.SHOPIER_TOKEN)return;
 const events=(await env.DB.prepare("SELECT id FROM payment_events WHERE state IN ('pending','retry','processing') AND next_at<=? AND lease_until<? ORDER BY created_at LIMIT 20").bind(now(),now()).all()).results;for(const e of events)await processEvent(env,e.id);
 const rows=(await env.DB.prepare("SELECT order_id FROM shopier_payments WHERE next_check_at<=? AND (state IN ('new','creating','creation_unknown','pending_payment','refund_pending') OR cleanup_state<>'done') ORDER BY next_check_at,created_at LIMIT 15").bind(now()).all()).results;
 for(const row of rows){let p=await payment(env,row.order_id);try{
 if(p.state==='new')await createProduct(env,p);
 if(p.state==='creating'&&p.lease_until<now()){await env.DB.prepare("UPDATE shopier_payments SET state='creation_unknown' WHERE order_id=? AND state='creating' AND lease_until<?").bind(p.order_id,now()).run();p=await payment(env,p.order_id);}
 if(p.state==='creation_unknown'||!p.product_id&&p.lease_token&&['expired','cancelled'].includes(p.state))await recoverProduct(env,p);p=await payment(env,p.order_id);
 if(p.product_id)await checkOrders(env,p);p=await payment(env,p.order_id);
 if(p.expires_at<=now()&&p.status==='pending'){await env.DB.batch([env.DB.prepare("UPDATE orders SET payment_state='expired',status='expired' WHERE id=? AND status='pending'").bind(p.order_id),env.DB.prepare("UPDATE shopier_payments SET state='expired' WHERE order_id=? AND EXISTS(SELECT 1 FROM orders WHERE id=? AND status='expired')").bind(p.order_id,p.order_id)]);p=await payment(env,p.order_id);}
 if(p.status==='cancelled'&&['pending_payment','new','creating','creation_unknown'].includes(p.state)){await env.DB.prepare("UPDATE shopier_payments SET state='cancelled' WHERE order_id=?").bind(p.order_id).run();p=await payment(env,p.order_id);}
 if(p.product_id&&!['pending_payment','creating','creation_unknown','new'].includes(p.state)&&p.cleanup_state!=='done')await closeProduct(env,p);
 await env.DB.prepare('UPDATE shopier_payments SET next_check_at=? WHERE order_id=?').bind(now()+600,p.order_id).run();
 }catch{await env.DB.prepare("UPDATE shopier_payments SET next_check_at=?,last_error='Sağlayıcı eşitlemesi veya temizleme yeniden denenecek' WHERE order_id=?").bind(now()+600,p.order_id).run();}finally{if(p.expires_at<=now())await env.DB.batch([env.DB.prepare("UPDATE orders SET payment_state='expired',status='expired' WHERE id=? AND status='pending'").bind(p.order_id),env.DB.prepare("UPDATE shopier_payments SET state='expired' WHERE order_id=? AND EXISTS(SELECT 1 FROM orders WHERE id=? AND status='expired') AND state NOT IN ('review_required','refunded')").bind(p.order_id,p.order_id)]);}}
 const refunds=(await env.DB.prepare("SELECT * FROM payment_refunds WHERE state='pending' AND provider_id IS NULL ORDER BY created_at LIMIT 5").all()).results;for(const r of refunds)await submitRefund(env,r);
 await env.DB.prepare("UPDATE payment_refunds SET state='unknown',last_error='İade sonucu belirsiz; tekrar istek gönderilmez' WHERE state='processing' AND updated_at<?").bind(now()-300).run();
}

export async function syncShopierShipment(env,p,remote,shipments){
 if(String(remote?.id)!==String(p.provider_order_id||remote?.id)||!matchesPayment(p,remote))return false;
 const candidates=new Map();for(const row of Array.isArray(shipments)?shipments:[]){
  if(String(row.orderId)!==String(remote.id)||row.type!=='firstShipment'||!['shipped','notShipped'].includes(row.status))continue;
  const clean=(v,max)=>typeof v==='string'&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v)?v.trim():'';
  const tracking=clean(row.trackingNumber,100),code=clean(row.code,100),company=clean(row.company,60);
  if(row.status==='shipped'&&!tracking||!code&&!tracking)continue;
  const key=code||tracking,old=candidates.get(key);if(!old||row.status==='shipped')candidates.set(key,{status:row.status,code,tracking,company,url:trustedTrackingUrl(row.trackingUrl)});
 }
 if(candidates.size===0)return false;
 if(candidates.size>1){await env.DB.prepare("INSERT INTO shopier_shipping_sync(order_id,last_error) VALUES(?,'Birden fazla ilk gönderi: Shopier kaydını inceleyin.') ON CONFLICT(order_id) DO UPDATE SET last_error=excluded.last_error").bind(p.order_id).run();return false;}
 const shipment=[...candidates.values()][0],changed=await env.DB.prepare("UPDATE orders SET shipping_source='shopier',shipping_code=?,shipping_company=?,tracking_url=CASE WHEN ?='shipped' THEN ? ELSE tracking_url END,tracking_number=CASE WHEN ?='shipped' THEN ? ELSE tracking_number END,status=CASE WHEN ?='shipped' AND status IN ('paid','printing','packing') THEN 'shipped' ELSE status END WHERE id=? AND provider_order_id=? AND payment_state IN ('paid','partially_refunded') AND status IN ('paid','printing','packing','shipped') AND NOT(status='shipped' AND ?='notShipped') AND (shipping_source<>'shopier' OR shipping_code<>? OR shipping_company<>? OR (?='shipped' AND (tracking_number<>? OR tracking_url<>? OR status<>'shipped')))").bind(shipment.code,shipment.company,shipment.status,shipment.url,shipment.status,shipment.tracking,shipment.status,p.order_id,String(remote.id),shipment.status,shipment.code,shipment.company,shipment.status,shipment.tracking,shipment.url).run();
 if(changed.meta.changes){await env.DB.prepare('INSERT INTO audit_log VALUES(?,?,?,?,?)').bind(uuid(),'shopier','order.shipping.sync',JSON.stringify({id:p.order_id,status:shipment.status,code:shipment.code,tracking:shipment.tracking}),now()).run();return true;}return false;
}
export async function shippingMaintenance(env){
 if(!env.SHOPIER_TOKEN)return;
 const pending=(await env.DB.prepare("SELECT p.order_id,o.shipping_code FROM shopier_payments p JOIN orders o ON o.id=p.order_id LEFT JOIN shopier_shipping_sync s ON s.order_id=o.id WHERE p.provider_order_id IS NOT NULL AND p.state IN ('paid','partially_refunded') AND o.payment_state IN ('paid','partially_refunded') AND o.status IN ('paid','printing','packing','shipped') AND COALESCE(s.next_at,0)<=? ORDER BY COALESCE(s.next_at,0),o.created_at LIMIT 10").bind(now()).all()).results;if(!pending.length)return;
 // Scan contracted labels in bounded pages; retain a cursor so older labels are not permanently missed.
 const cursor=parse((await env.DB.prepare("SELECT value FROM settings WHERE key='shopier_shipping_cursor'").first())?.value);let page=Number.isSafeInteger(cursor.page)&&cursor.page>0?cursor.page:1,discovered=[],discoveryError='';
 try{for(let n=0;n<2;n++){const rows=await shopier(env,'shippings?type=firstShipment&limit=50&page='+page);if(!Array.isArray(rows))throw Error('Invalid shipping response');discovered.push(...rows);if(rows.length<50){page=1;break;}page++;}await env.DB.prepare("INSERT INTO settings(key,value) VALUES('shopier_shipping_cursor',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify({page})).run();}catch{discoveryError='Shopier kargo kodu listesi okunamadı; sipariş gönderileri üzerinden kontrol edildi.';}
 for(const row of pending){const locked=await env.DB.prepare('INSERT INTO shopier_shipping_sync(order_id,next_at) VALUES(?,?) ON CONFLICT(order_id) DO UPDATE SET next_at=excluded.next_at WHERE shopier_shipping_sync.next_at<=? RETURNING order_id').bind(row.order_id,now()+180,now()).first();if(!locked)continue;
  try{const p=await payment(env,row.order_id),remote=await shopier(env,'orders/'+encodeURIComponent(p.provider_order_id));if(String(remote.id)!==p.provider_order_id||!matchesPayment(p,remote))throw Error('Payment mismatch');
   const records=[...(remote.fulfillments||[]),...discovered.filter(s=>String(s.orderId)===p.provider_order_id)];if(row.shipping_code){const current=await shopier(env,'shippings/'+encodeURIComponent(row.shipping_code));if(current)records.push(current);}
   await env.DB.prepare("UPDATE shopier_shipping_sync SET last_error='' WHERE order_id=?").bind(row.order_id).run();await syncShopierShipment(env,p,remote,records);
   await env.DB.prepare('UPDATE shopier_shipping_sync SET next_at=?,last_checked_at=?,last_error=CASE WHEN last_error<>\'\' THEN last_error ELSE ? END WHERE order_id=?').bind(now()+60,now(),discoveryError,row.order_id).run();await processOrderEmails(env,{orderId:row.order_id});
  }catch{await env.DB.prepare("UPDATE shopier_shipping_sync SET next_at=?,last_checked_at=?,last_error='Shopier kargo bilgisi doğrulanamadı; tekrar denenecek.' WHERE order_id=?").bind(now()+180,now(),row.order_id).run();}
 }
}
