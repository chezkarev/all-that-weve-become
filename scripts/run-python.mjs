// Run local tests/worker with secrets supplied in memory; never in command arguments.
import {spawn} from 'node:child_process';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import path from 'node:path';
const args=process.argv.slice(2),tools=path.resolve('.local/tools');
const folder=readdirSync(tools).find(n=>n.startsWith('ffmpeg-')&&existsSync(path.join(tools,n,'bin','ffmpeg.exe')));
const env={...process.env,PATH:(folder?path.join(tools,folder,'bin')+';':'')+process.env.PATH};
if(args[0]==='--cloud-worker'){
 args.splice(0,1,'renderer/worker.py','work');
 const credentials=JSON.parse(readFileSync('.local/credentials.json','utf8'));
 Object.assign(env,{SITE_URL:'https://all-that-weve-become.unhurriedmesa16.chatgpt.site',WORKER_TOKEN:credentials.WORKER_TOKEN});
 const line=await new Promise(resolve=>{let s='';const tty=process.stdin.isTTY;if(tty){process.stdin.setRawMode(true);console.error('Ready for service-access JSON on stdin (input is hidden).');}process.stdin.setEncoding('utf8');process.stdin.on('data',c=>{s+=c;if(s.includes('\n')||s.includes('\r')){if(tty)process.stdin.setRawMode(false);process.stdin.pause();resolve(s);}});});
 env.OAI_SITES_SERVICE_TOKEN=JSON.parse(line).serviceToken;
}
const child=spawn('py',args,{env,stdio:['ignore','inherit','inherit'],windowsHide:true});
child.on('exit',code=>process.exitCode=code||0);
