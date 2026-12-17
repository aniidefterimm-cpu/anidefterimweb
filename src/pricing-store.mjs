import {workshopDefaults,validateWorkshopScope} from './workshop-pricing.mjs';
import {fail} from './domain.mjs';
export async function readWorkshopPricing(env){
 const row=await env.DB.prepare("SELECT value FROM settings WHERE key='workshop_pricing'").first();
 if(!row)return {revision:0,config:structuredClone(workshopDefaults),updatedAt:null,updatedBy:null,raw:null};
 try{const data=JSON.parse(row.value);if(!Number.isInteger(data.revision)||data.revision<1)throw Error();data.config={...structuredClone(workshopDefaults),...data.config};for(const scope of Object.keys(workshopDefaults))validateWorkshopScope(scope,data.config[scope]);return {...data,raw:row.value};}
 catch{fail('Atölye fiyatları okunamadı. Yönetimden fiyat tablosunu kontrol edin.',503);}
}
export async function writeWorkshopPricing(env,user,payload){
 if(!Object.hasOwn(workshopDefaults,payload.scope)||!Number.isInteger(payload.revision)||payload.revision<0)fail('Fiyat güncellemesi geçersiz.');
 const scope=validateWorkshopScope(payload.scope,payload.prices),old=await readWorkshopPricing(env);
 if(old.revision!==payload.revision)fail('Fiyatlar başka bir işlemde güncellendi. Sayfayı yenileyip tekrar deneyin.',409);
 const saved={revision:old.revision+1,config:{...old.config,[payload.scope]:scope},updatedAt:new Date().toISOString(),updatedBy:user.email};
 const changed=await env.DB.prepare("INSERT INTO settings(key,value) VALUES('workshop_pricing',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE settings.value=? RETURNING key").bind(JSON.stringify(saved),old.raw).first();
 if(!changed)fail('Fiyatlar eşzamanlı değişti. Sayfayı yenileyin.',409);
 await env.DB.prepare('INSERT INTO audit_log VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),'cloudflare:'+user.email,'pricing.'+payload.scope,JSON.stringify({revision:saved.revision}),Math.floor(Date.now()/1000)).run();
 return saved;
}
