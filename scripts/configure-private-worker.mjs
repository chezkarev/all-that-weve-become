import {spawnSync} from 'node:child_process';
const line=await new Promise(resolve=>{let s='';const tty=process.stdin.isTTY;if(tty){process.stdin.setRawMode(true);console.error('Ready for service-access JSON on stdin (input is hidden).');}process.stdin.setEncoding('utf8');process.stdin.on('data',c=>{s+=c;if(/[\r\n]/.test(s)){if(tty)process.stdin.setRawMode(false);process.stdin.pause();resolve(s);}});});
const {serviceToken}=JSON.parse(line);
if(!serviceToken)throw new Error('The owner-private Site service credential is required.');
const r=spawnSync('gh',['secret','set','OAI_SITES_SERVICE_TOKEN','--repo','chezkarev/all-that-weve-become'],{input:serviceToken,encoding:'utf8',windowsHide:true});
if(r.status!==0)throw new Error('Could not configure the encrypted private-Site access secret.');
console.log('Configured encrypted private-Site service access. Hosted Actions remain disabled.');
