import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const credentials=JSON.parse(readFileSync('.local/credentials.json','utf8'));
const input=await new Promise(resolve=>{let s='';const tty=process.stdin.isTTY;if(tty){process.stdin.setRawMode(true);console.error('Ready for service-access JSON on stdin (input is hidden).');}process.stdin.setEncoding('utf8');process.stdin.on('data',c=>{s+=c;if(/[\r\n]/.test(s)){if(tty)process.stdin.setRawMode(false);process.stdin.pause();resolve(s);}});});
const {serviceToken,base='https://all-that-weve-become.unhurriedmesa16.chatgpt.site'}=JSON.parse(input);
const platform=serviceToken?{'OAI-Sites-Authorization':'Bearer '+serviceToken}:{};
async function request(path,{cookie,data,origin=base}={}){const r=await fetch(base+path,{method:data?'POST':'GET',redirect:'manual',headers:{...platform,...(cookie?{Cookie:cookie}:{}),...(data?{Origin:origin,'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined});const raw=await r.text();let value;try{value=JSON.parse(raw);}catch{value={};}return{status:r.status,data:value,cookie:r.headers.get('set-cookie')?.split(';')[0]};}
const out={};
for(const [key,path]of Object.entries({home:'/',review:'/review',session:'/api/session',gallery:'/api/gallery',checklist:'/api/checklist',notes:'/api/messages',qr:'/qr.svg'})){const r=await request(path);out[key]=r.status;assert.equal(r.status,200);if(key==='checklist')assert.deepEqual(r.data.people.map(p=>p.name),['Chezka','Pau','Miguel','Champaine','Janna','Andrew']);}
out.anonymousAdmin=(await request('/api/admin/state')).status;assert.equal(out.anonymousAdmin,401);
const joined=await request('/api/join',{data:{name:'Chezka',role:'admin'}});out.codeFreeJoin=joined.status;assert.equal(joined.status,200);assert.ok(joined.cookie);
out.guestAdmin=(await request('/api/admin/state',{cookie:joined.cookie})).status;assert.equal(out.guestAdmin,403);
out.lockedPremiere=(await request('/api/premiere')).status;assert.equal(out.lockedPremiere,401);
out.lockedFilm=(await request('/api/films/no-film')).status;assert.equal(out.lockedFilm,401);
out.individualVideosLocked=(await request('/api/media/no-video/play')).status;assert.equal(out.individualVideosLocked,403);
const unlocked=await request('/api/premiere/unlock',{data:{code:credentials.PREMIERE_CODE}});out.premiereUnlock=unlocked.status;assert.equal(unlocked.status,200);assert.ok(unlocked.cookie?.startsWith('premiere='));
out.unlockedPremiere=(await request('/api/premiere',{cookie:unlocked.cookie})).status;assert.equal(out.unlockedPremiere,200);
const admin=await request('/api/login',{data:{role:'admin',code:credentials.ADMIN_PASSWORD}});out.organizerLogin=admin.status;assert.equal(admin.status,200);
out.organizerDesk=(await request('/api/admin/state',{cookie:admin.cookie})).status;assert.equal(out.organizerDesk,200);
out.compilationWithoutApproval=(await request('/api/admin/render',{cookie:admin.cookie,data:{}})).status;assert.equal(out.compilationWithoutApproval,409);
out.crossOrigin=(await request('/api/messages',{cookie:joined.cookie,data:{body:'Rejected test'},origin:'https://outside.example'})).status;assert.equal(out.crossOrigin,403);
console.log(JSON.stringify(out,null,2));
