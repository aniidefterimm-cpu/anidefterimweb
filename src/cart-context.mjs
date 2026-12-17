function cartCookie(req){return req.headers.get('Cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith('ad_cart='))?.slice(8);}

export async function cartContext(req,env,user){
 const incoming=cartCookie(req),cid=incoming&&/^[a-f0-9-]{36}$/.test(incoming)?incoming:null;
 let cart=cid?await env.DB.prepare('SELECT * FROM carts WHERE id=?').bind(cid).first():null;
 if(user){
  if(cart&&!cart.user_id){
   // Only the account that successfully claims a guest cart may take its files.
   await env.DB.batch([
    env.DB.prepare('UPDATE carts SET user_id=? WHERE id=? AND user_id IS NULL').bind(user.id,cid),
    env.DB.prepare('UPDATE photos SET owner_id=? WHERE owner_id=? AND EXISTS(SELECT 1 FROM carts WHERE id=? AND user_id=?)').bind(user.id,cid,cid,user.id),
    env.DB.prepare('UPDATE drafts SET owner_id=? WHERE owner_id=? AND EXISTS(SELECT 1 FROM carts WHERE id=? AND user_id=?)').bind(user.id,cid,cid,user.id),
   ]);
  }
  const find=()=>env.DB.prepare('SELECT id FROM carts WHERE user_id=? ORDER BY created_at,id LIMIT 1').bind(user.id).first();
  let target=await find();
  if(!target){await env.DB.prepare('INSERT INTO carts(id,user_id,created_at) VALUES(?,?,?)').bind(crypto.randomUUID(),user.id,Math.floor(Date.now()/1000)).run();target=await find();}
  // Preserve item IDs and raw customization: moving is idempotent, summing is not.
  // Cart records remain in place because previous orders reference them.
  await env.DB.batch([
   env.DB.prepare('UPDATE photos SET owner_id=? WHERE owner_id IN (SELECT id FROM carts WHERE user_id=?)').bind(user.id,user.id),
   env.DB.prepare('UPDATE drafts SET owner_id=? WHERE owner_id IN (SELECT id FROM carts WHERE user_id=?)').bind(user.id,user.id),
   env.DB.prepare('UPDATE cart_items SET cart_id=? WHERE cart_id<>? AND cart_id IN (SELECT id FROM carts WHERE user_id=?)').bind(target.id,target.id,user.id),
  ]);
  return {id:target.id,fresh:incoming!==target.id,owner:user.id};
 }
 if(!cart||cart.user_id){const id=crypto.randomUUID();await env.DB.prepare('INSERT INTO carts(id,user_id,created_at) VALUES(?,NULL,?)').bind(id,Math.floor(Date.now()/1000)).run();return {id,fresh:true,owner:id};}
 return {id:cart.id,fresh:false,owner:cart.id};
}

export function appendCartCookie(response,req,cart){
 if(cart.fresh)response.headers.append('Set-Cookie',`ad_cart=${cart.id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${new URL(req.url).protocol==='https:'?'; Secure':''}`);
 return response;
}
