export const validClubPurchaseUrl=value=>typeof value==='string'&&/^https:\/\/(?:www\.)?shopier\.com\/[A-Za-z0-9/_-]+$/.test(value);
export async function readMailClubPurchase(env,monthly){
 const row=await env.DB.prepare("SELECT value FROM settings WHERE key='mail_club_product'").first();if(!row)return null;
 let saved;try{saved=JSON.parse(row.value);}catch{return null;}
 if(saved.state!=='active'||!validClubPurchaseUrl(saved.url)||saved.currency!=='TRY'||saved.shipping!==0||saved.price!==monthly||!saved.productId)return null;
 return {url:saved.url,price:saved.price,shipping:0,productId:saved.productId};
}
export function formatClubPricingMarkup(html,monthly){return html.replace(/(<span data-club-price>)[^<]*(<\/span>)/g,(_,start,end)=>start+(monthly/100).toLocaleString('tr-TR',{maximumFractionDigits:2})+' TL'+end);}
