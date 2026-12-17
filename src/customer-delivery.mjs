import {fail,text,email} from './domain.mjs';
export function deliveryDetails(b){
 const details={name:text(b.name,100),email:email(b.email),phone:text(b.phone,30),city:text(b.city,60),district:text(b.district,60),address:text(b.address,1000)};
 if(!/^\+?[\d\s()-]{10,20}$/.test(details.phone))fail('Telefon numarası geçersiz.');
 return details;
}
export function deliverySaveStatement(env,userId,details){
 return env.DB.prepare('INSERT INTO customer_delivery(user_id,details,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET details=excluded.details,updated_at=excluded.updated_at').bind(userId,JSON.stringify(deliveryDetails(details)),Math.floor(Date.now()/1000));
}
export async function readDelivery(env,user){
 if(!user)fail('Teslimat bilgileri için giriş yapın.',401);
 const row=await env.DB.prepare('SELECT details,updated_at FROM customer_delivery WHERE user_id=?').bind(user.id).first();
 if(row)return {details:deliveryDetails(JSON.parse(row.details)),updatedAt:row.updated_at,source:'saved'};
 const previous=await env.DB.prepare("SELECT customer,created_at FROM orders WHERE user_id=? AND id NOT LIKE 'TEST-%' ORDER BY created_at DESC,id DESC LIMIT 1").bind(user.id).first();
 if(previous){try{return {details:deliveryDetails(JSON.parse(previous.customer)),updatedAt:previous.created_at,source:'last_order'};}catch{}}
 return {details:null,updatedAt:null,source:'empty'};
}
