import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const credentials=JSON.parse(readFileSync('.local/credentials.json','utf8'));
const repo='chezkarev/all-that-weve-become';
for(const [key,value] of Object.entries({SITE_URL:'https://all-that-weve-become.unhurriedmesa16.chatgpt.site',WORKER_TOKEN:credentials.WORKER_TOKEN})){
 const result=spawnSync('gh',['secret','set',key,'--repo',repo],{input:value,encoding:'utf8',windowsHide:true});
 if(result.status!==0)throw new Error(`Could not configure encrypted GitHub secret ${key}.`);
 console.log(`Configured encrypted ${key}.`);
}
