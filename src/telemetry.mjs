import {infoRoutes,infoAliases} from './info-routes.mjs';
const publicRoutes=new Set(['/','/urunler','/urun','/fotograf-baski','/mektup-atolyesi','/giris','/kayit','/sepet','/hesabim']);
export function telemetryRoute(path){
 if(path.startsWith('/api/photos/'))return '/api/photos/:id';
 if(path.startsWith('/api/cart/items/'))return '/api/cart/items/:id';
 if(['/api/auth/session','/api/auth/login','/api/auth/register','/api/auth/logout','/api/auth/google','/api/auth/google/config','/api/products','/api/cart','/api/cart/items','/api/photos','/api/drafts','/api/orders','/api/newsletter','/api/mail-club/waitlist','/api/telemetry/client-errors'].includes(path))return path;
 if(publicRoutes.has(path)||Object.hasOwn(infoRoutes,path)||Object.hasOwn(infoAliases,path)||['/sitemap.xml','/robots.txt','/merchant-feed.xml'].includes(path))return path;
 return null;
}
export async function recordTelemetry(env,path,status,duration,time=Date.now()){
 const route=telemetryRoute(path);if(!route)return;
 const day=new Date(time+3*3600000).toISOString().slice(0,10),ms=Math.max(0,Math.round(duration));
 await env.DB.prepare('INSERT INTO telemetry_daily(day,route,requests,errors,client_errors,duration_ms,max_ms) VALUES(?,?,1,?,?,?,?) ON CONFLICT(day,route) DO UPDATE SET requests=requests+1,errors=errors+excluded.errors,client_errors=client_errors+excluded.client_errors,duration_ms=duration_ms+excluded.duration_ms,max_ms=MAX(max_ms,excluded.max_ms)').bind(day,route,status>=500?1:0,status>=400&&status<500?1:0,ms,ms).run();
}
export function queueTelemetry(ctx,env,path,status,start){
 if(!ctx?.waitUntil||!telemetryRoute(path))return;
 ctx.waitUntil(recordTelemetry(env,path,status,Date.now()-start).catch(()=>console.error('Telemetry persistence failed')));
}

export async function recordClientError(env,b){if(!b||typeof b.route!=='string'||!telemetryRoute(b.route)||b.route.startsWith('/api/')||!['runtime','promise','resource'].includes(b.kind))throw Object.assign(Error('Hata ölçümü geçersiz.'),{status:400});const day=new Date(Date.now()+10800000).toISOString().slice(0,10);await env.DB.prepare('INSERT INTO client_error_daily(day,route,kind,count) VALUES(?,?,?,1) ON CONFLICT(day,route,kind) DO UPDATE SET count=count+1').bind(day,b.route,b.kind).run();}
