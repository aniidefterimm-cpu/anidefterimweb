import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
const account='1b0eb3ffe0ea98854d846da71e25a797';
const toml=await fs.readFile(path.join(process.env.APPDATA,'xdg.config/.wrangler/config/default.toml'),'utf8');
const token=toml.match(/oauth_token\s*=\s*"([^"]+)"/)?.[1];
async function cf(p,method='GET',body){const response=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+'/'+p,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});const data=await response.json();if(!response.ok||!data.success)throw Error('Cloudflare request failed: '+p+' '+response.status);return data.result;}
const secrets=await cf('workers/scripts/ani-defterim-yonetim/secrets');
if(secrets.some(s=>s.name==='SECRET_KEY')){console.log('Management encryption secret is already provisioned.');process.exit(0);}
const settings=await cf('d1/database/1c26fbd0-1aeb-4903-b490-a6288747f2e0/query','POST',{sql:"SELECT COUNT(*) count FROM settings",params:[]});
if(settings[0].results[0].count!==0)throw Error('Existing settings require preserving the current encryption key; no secret changed.');
const key=crypto.randomBytes(32).toString('base64');
for(const worker of ['ani-defterim-yonetim','ani-defterim'])await cf('workers/scripts/'+worker+'/secrets','PUT',{name:'SECRET_KEY',type:'secret_text',text:key});
console.log('Shared data encryption key provisioned in the two Worker secret stores. No key written to disk.');
