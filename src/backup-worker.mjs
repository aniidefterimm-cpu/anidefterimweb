import {runBackup} from './backup.mjs';
export default {
  fetch(){return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store'}});},
  async scheduled(controller,env){const result=await runBackup(env);console.log('backup',JSON.stringify(result));}
};
