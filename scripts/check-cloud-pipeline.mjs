import {spawn} from 'node:child_process';
const line=await new Promise(resolve=>{let s='';const tty=process.stdin.isTTY;if(tty){process.stdin.setRawMode(true);console.error('Ready for service-access JSON on stdin (input is hidden).');}process.stdin.setEncoding('utf8');process.stdin.on('data',c=>{s+=c;if(/[\r\n]/.test(s)){if(tty)process.stdin.setRawMode(false);process.stdin.pause();resolve(s);}});});
async function run(args){const child=spawn(process.execPath,args,{stdio:['pipe','inherit','inherit'],windowsHide:true});child.stdin.end(line.trim()+'\n');const status=await new Promise(resolve=>child.on('exit',resolve));if(status!==0)throw new Error('Cloud pipeline stage failed: '+args.join(' '));}
await run(['scripts/run-python.mjs','--cloud-worker']);
await run(['scripts/cloud-e2e.mjs','moderate']);
await run(['scripts/run-python.mjs','--cloud-worker']);
await run(['scripts/cloud-e2e.mjs','verify']);
console.log('Cloud upload-to-film pipeline verified. Cleanup is a separate explicit test operation.');
