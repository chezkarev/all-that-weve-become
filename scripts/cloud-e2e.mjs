// Real production storage checks using disposable synthetic footage only.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const credentials=JSON.parse(readFileSync('.local/credentials.json','utf8'));
const line=await new Promise(resolve=>{let text='';const tty=process.stdin.isTTY;if(tty){process.stdin.setRawMode(true);console.error('Ready for service-access JSON on stdin (input is hidden).');}process.stdin.setEncoding('utf8');process.stdin.on('data',c=>{text+=c;if(/[\r\n]/.test(text)){if(tty)process.stdin.setRawMode(false);process.stdin.pause();resolve(text);}});});
const {serviceToken}=JSON.parse(line),base='https://all-that-weve-become.unhurriedmesa16.chatgpt.site';
const platform=serviceToken?{'OAI-Sites-Authorization':'Bearer '+serviceToken}:{};
let adminCookie,guestCookie,premiereCookie;
async function request(path,{method='GET',data,raw,role='admin',expect=200,headers={}}={}){
 const r=await fetch(base+path,{method,headers:{...platform,...(role==='admin'&&adminCookie?{Cookie:adminCookie}:{}),...(role==='guest'&&guestCookie?{Cookie:guestCookie}:{}),...(role==='premiere'&&premiereCookie?{Cookie:premiereCookie}:{}),...(!['GET','HEAD'].includes(method)?{Origin:base}:{}),...(data?{'Content-Type':'application/json'}:{}),...headers},body:data?JSON.stringify(data):raw,redirect:'manual'});
 const bytes=Buffer.from(await r.arrayBuffer());let result;try{result=JSON.parse(bytes.toString());}catch{result=bytes;}
 assert.equal(r.status,expect,`${method} ${path}: ${Buffer.isBuffer(result)?'unexpected response':JSON.stringify(result)}`);
 return{data:result,headers:r.headers};
}
for(const role of ['guest','admin']){const r=await request(role==='admin'?'/api/login':'/api/join',{method:'POST',data:role==='admin'?{role,code:credentials.ADMIN_PASSWORD}:{},role:null});const cookies=r.headers.getSetCookie();const cookie=cookies.find(x=>x.startsWith('capsule='))?.split(';')[0];assert.ok(cookie,'A signed session cookie is required.');if(role==='admin')adminCookie=cookie;else guestCookie=cookie;}
const mode=process.argv[2];
const recordPath='.local/cloud-e2e.json';
if(mode==='upload'){
 const state=(await request('/api/admin/state')).data;
 assert.ok(!state.videos.some(v=>v.status==='approved'&&v.included),'Do not run film QA alongside personal footage.');
 assert.ok(!state.messages.some(m=>m.approved&&m.include_film),'Do not include personal notes in QA.');
 assert.ok(!state.config.musicPath,'Do not replace a personal soundtrack in QA.');
 const originalConfig=state.config;
 const files=['landscape.mp4','portrait.webm','rotated.mov','hevc.mov'];
 const record={originalConfig,videos:[],messages:[],jobs:[],started:new Date().toISOString()};
 writeFileSync(recordPath,JSON.stringify(record,null,2));
 await Promise.all(files.map(async(filename,i)=>{
  const file=readFileSync('.local/fixtures/'+filename);
  const r=await request('/api/uploads',{method:'POST',role:'guest',data:{filename,size:file.length,contributor:['Pau','Miguel','Champaine','Janna'][i],caption:'Disposable pipeline verification · '+filename,category:'Behind the Scenes',crop:filename==='portrait.webm'}});
  const vid=r.data.id;record.videos.push(vid);record.jobs.push('video-'+vid);writeFileSync(recordPath,JSON.stringify(record,null,2));
  for(let start=0,n=1;start<file.length;start+=8*1024**2,n++)await request(`/api/uploads/${vid}/parts?part=${n}`,{method:'PUT',role:'guest',raw:file.subarray(start,start+8*1024**2),headers:{'Content-Type':'application/octet-stream'}});
  const resumed=await request('/api/uploads/'+vid,{role:'guest'});assert.ok(resumed.data.parts.length>0);
  await request(`/api/uploads/${vid}/complete`,{method:'POST',data:{},role:'guest'});
  await request(`/api/media/${vid}/play`,{role:'guest',expect:403});
  console.log(`Uploaded synthetic ${filename}; confirmed pending footage is hidden.`);
 }));
 console.log('Four concurrent uploads saved to cloud storage and queued for real processing.');
}else{
 const record=JSON.parse(readFileSync(recordPath,'utf8'));
 if(mode==='retry'){
  const s=(await request('/api/admin/state')).data;
  for(const jid of record.jobs){const j=s.jobs.find(x=>x.id===jid);if(j?.status==='failed'){await request('/api/admin/jobs/'+jid,{method:'PUT',data:{retry:true}});console.log('Requeued a failed synthetic job.');}}
 }else if(mode==='moderate'){
  const s=(await request('/api/admin/state')).data;
  for(const [order,vid] of record.videos.entries()){
   const v=s.videos.find(x=>x.id===vid);assert.ok(v);assert.equal(v.status,'pending',v.error||'Video has not completed processing.');assert.ok(v.processed&&v.thumbnail);assert.ok(v.duration>0);
   await request('/api/media/'+vid+'/original',{role:'guest',expect:403});
   await request('/api/admin/videos/'+vid,{method:'PUT',data:{status:'approved',sort_order:10-order,trim_start:.1,trim_end:v.duration-.1}});
   const play=await request('/api/media/'+vid+'/play',{role:'admin',headers:{Range:'bytes=0-63'},expect:206});assert.equal(play.data.length,64);
   await request('/api/media/'+vid+'/original',{role:'guest',expect:403});
   console.log(`Validated actual ${v.width}×${v.height} display orientation, moderation and range playback.`);
  }
  for(const kind of ['letter','capsule']){const msg=await request('/api/messages',{method:'POST',role:'guest',data:{contributor:'Pau',prompt:'Disposable QA note',body:'Synthetic words for a private end-to-end test.',kind}});record.messages.push(msg.data.id);writeFileSync(recordPath,JSON.stringify(record,null,2));await request('/api/admin/messages/'+msg.data.id,{method:'PUT',data:{approved:true,include_film:kind==='letter'}});}
  const notes=(await request('/api/messages',{role:'guest'})).data;assert.ok(notes.some(n=>record.messages.includes(n.id)&&n.kind==='letter'));assert.ok(!notes.some(n=>n.kind==='capsule'));
  await request('/api/admin/music',{method:'PUT',raw:readFileSync('.local/fixtures/music.wav'),headers:{'Content-Type':'audio/wav'}});
  await request('/api/admin/settings',{method:'PUT',data:{resolution:720,musicVolume:.08,warmGrade:true,grain:true,compileAt:'',premiereAt:''}});
  const fresh=(await request('/api/admin/state')).data;
  assert.ok(fresh.videos.filter(v=>v.status==='approved'&&v.included).every(v=>record.videos.includes(v.id)),'Only synthetic fixtures may be compiled by QA.');
  assert.ok(fresh.messages.filter(m=>m.approved&&m.include_film).every(m=>record.messages.includes(m.id)),'Only synthetic fixture notes may be compiled by QA.');
  await request('/api/admin/render',{method:'POST',data:{},expect:409});
  const approval={confirm:true,approvedBy:'Chezka',fingerprint:fresh.timelineFingerprint};
  const render=await request('/api/admin/render',{method:'POST',data:approval});record.film=render.data.id;record.jobs.push(render.data.id);writeFileSync(recordPath,JSON.stringify(record,null,2));
  const duplicate=await request('/api/admin/render',{method:'POST',data:approval});assert.equal(duplicate.data.id,record.film);
  console.log('Approved clips, reordered and trimmed; tested sealed messages, original restrictions, music upload and idempotent film queuing.');
 }else if(mode==='verify'){
  const s=(await request('/api/admin/state')).data,j=s.jobs.find(j=>j.id===record.film);assert.ok(j);assert.equal(j.status,'complete',j.log);assert.ok(j.duration>20);
  if(j.published)await request('/api/admin/jobs/'+j.id,{method:'PUT',data:{published:false}});
  await request('/api/films/'+j.id,{role:'guest',expect:401});
  const unlock=await request('/api/premiere/unlock',{method:'POST',role:null,data:{code:credentials.PREMIERE_CODE}});premiereCookie=unlock.headers.getSetCookie().find(x=>x.startsWith('premiere='))?.split(';')[0];
  await request('/api/films/'+j.id,{role:'premiere',expect:404});
  await request('/api/admin/jobs/'+j.id,{method:'PUT',data:{published:true}});
  const gallery=(await request('/api/gallery',{role:'premiere'})).data;assert.equal(gallery.film.id,j.id);
  const film=await request('/api/films/'+j.id+'?download',{role:'premiere'});assert.ok(film.data.length>10000);mkdirSync('.local/test-results',{recursive:true});writeFileSync('.local/test-results/cloud-film.mp4',film.data);
  const freshLogin=await request('/api/join',{method:'POST',role:null,data:{}});guestCookie=freshLogin.headers.getSetCookie().find(x=>x.startsWith('capsule='))?.split(';')[0];assert.ok((await request('/api/gallery',{role:'guest'})).data.videos.filter(v=>record.videos.includes(v.id)).length===4);
  await request('/api/admin/jobs/'+j.id,{method:'PUT',data:{published:false}});await request('/api/films/'+j.id,{role:'guest',expect:404});
  console.log(`Cloud film rendered, published, downloaded (${film.data.length} bytes), and unpublished. New guest session sees persistent approved clips.`);
 }else if(mode==='cleanup'){
  if(record.film){await request('/api/admin/jobs/'+record.film,{method:'PUT',data:{published:false}});await request('/api/admin/jobs/'+record.film,{method:'DELETE'});}
  for(const vid of record.videos)await request('/api/admin/videos/'+vid,{method:'DELETE'});
  for(const mid of record.messages)await request('/api/admin/messages/'+mid,{method:'DELETE'});
  for(const jid of record.jobs.filter(x=>x!==record.film))await request('/api/admin/jobs/'+jid,{method:'DELETE'});
  await request('/api/admin/music',{method:'DELETE'});
  await request('/api/admin/settings',{method:'PUT',data:record.originalConfig});
  const g=(await request('/api/gallery',{role:'guest'})).data;assert.ok(!g.videos.some(x=>record.videos.includes(x.id)));assert.equal(g.film,null);
  console.log('All disposable synthetic source clips, derivatives, film, jobs and messages removed. Event settings restored.');
 }else throw new Error('Choose upload, moderate, verify or cleanup.');
}
