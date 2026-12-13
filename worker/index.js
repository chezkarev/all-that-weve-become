/* ASSET_MAP */
const CATEGORIES=['The Little Things','Behind the Scenes','Unfiltered Moments','Around the Table','Laughter & Chaos','Then and Now','Conversations','A Message to Our Future Selves','The Moments In Between','Everything Else'];
export const PEOPLE=['Chezka','Pau','Miguel','Champaine','Janna','Andrew'];
export const DEFAULTS={title:"All That We've Become",subtitle:'A little of who we were, a little of who we are, and everything in between.',timezone:'Asia/Manila',eventStart:'',eventEnd:'',cutoff:'',compileAt:'',premiereAt:'',previewMode:false,submissionsOpen:true,maxDuration:120,maxFileMB:100,maxStorageGB:8,guestDownloads:false,capsuleVisible:false,resolution:1080,warmGrade:true,grain:false,showCaptions:true,credits:true,musicVolume:0.12,originalVolume:1,musicPath:null,opening:'Somewhere between who we were and who we are now, life happened.',closing:'We may be becoming different versions of ourselves, but may we always find our way back to each other.',intro:"Time has carried us through different seasons, different dreams, and different versions of ourselves. Yet, somewhere between all the changes, we still find our way back to one another.\n\nHere is a little collection of the moments that remind us how far we’ve come, how much has changed, and how beautiful it is to grow alongside one another.\n\nTo all that we were, all that we are, and all that we’ve become."};
const json=(v,status=200,headers={})=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...headers}});
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const clean=(v,n=200)=>String(v??'').trim().slice(0,n);
const id=()=>crypto.randomUUID();
const now=()=>new Date().toISOString();
const enc=new TextEncoder();
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function digest(s){return b64(await crypto.subtle.digest('SHA-256',enc.encode(s)));}
async function equal(a,b){const x=await digest(a),y=await digest(b);let d=0;for(let i=0;i<x.length;i++)d|=x.charCodeAt(i)^y.charCodeAt(i);return d===0;}
async function sign(s,secret){const k=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return b64(await crypto.subtle.sign('HMAC',k,enc.encode(s)));}
export async function makeSession(role,sid,secret,ttl=86400000*7){const p=b64(enc.encode(JSON.stringify({role,sid,exp:Date.now()+ttl})));return `${p}.${await sign(p,secret)}`;}
async function session(req,env,cookieName='capsule'){try{const prefix=cookieName+'=',token=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(prefix))?.slice(prefix.length);if(!token||!env.SESSION_SECRET)return null;const [p,s]=token.split('.');if(!s||!await equal(s,await sign(p,env.SESSION_SECRET)))return null;const v=JSON.parse(new TextDecoder().decode(unb64(p)));return v.exp>Date.now()?v:null;}catch{return null;}}
const q=(env,sql,...args)=>env.DB.prepare(sql).bind(...args);
// One current completed take per contributor/prompt. Originals stay intact;
// an interrupted or failed reshoot never hides the previous valid take.
const CURRENT="v.status IN ('processing','pending','approved') AND NOT EXISTS (SELECT 1 FROM videos n WHERE n.contributor=v.contributor AND n.category=v.category AND n.status IN ('processing','pending','approved') AND (n.created_at>v.created_at OR (n.created_at=v.created_at AND n.id>v.id)))";
async function currentTakes(env){return (await q(env,`SELECT v.* FROM videos v WHERE ${CURRENT} ORDER BY v.created_at,v.id`).all()).results;}
async function config(env){const row=await q(env,'SELECT data FROM settings WHERE id=1').first();return {...DEFAULTS,...(row?JSON.parse(row.data):{})};}
async function saveConfig(env,c){await q(env,'INSERT INTO settings(id,data) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data',JSON.stringify(c)).run();}
function publicConfig(c){const {guestCodeHash,premiereCodeHash,renderApproval,...safe}=c;return safe;}
async function limited(req,env,bucket,max=20,seconds=3600){const ip=req.headers.get('cf-connecting-ip')||'local';const key=await digest(`${bucket}:${ip}`);const t=Math.floor(Date.now()/1000);await q(env,'INSERT INTO rate_limits(key,count,reset_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at<? THEN 1 ELSE count+1 END, reset_at=CASE WHEN reset_at<? THEN excluded.reset_at ELSE reset_at END',key,t+seconds,t,t).run();const row=await q(env,'SELECT count FROM rate_limits WHERE key=?',key).first();if(row.count>max)fail('Please pause a moment and try again later.',429);}
function open(c){return c.submissionsOpen&&(!c.cutoff||Date.now()<Date.parse(c.cutoff));}
function admin(s){if(!s)fail('Chezka must sign in first.',401);if(s.role!=='admin')fail('Only Chezka can manage the film.',403);}
function guest(s){if(!s||!['guest','admin'].includes(s.role))fail('Start a new upload session.',401);}
async function body(req){try{return await req.json();}catch{fail('A valid JSON request is required.');}}
async function timeline(env,c){
 const clips=(await q(env,`SELECT v.* FROM videos v WHERE ${CURRENT} AND v.status='approved' AND v.included=1 AND v.processed IS NOT NULL ORDER BY v.sort_order,v.created_at,v.id`).all()).results;
 const notes=(await q(env,'SELECT contributor,body FROM messages WHERE approved=1 AND include_film=1 ORDER BY created_at').all()).results;
 return {config:publicConfig(c),clips,notes};
}
async function fingerprint(snap){const keys=['title','eventStart','opening','closing','resolution','warmGrade','grain','showCaptions','credits','musicPath','musicVolume','originalVolume'];return digest(JSON.stringify({config:Object.fromEntries(keys.map(k=>[k,snap.config[k]])),clips:snap.clips.map(v=>Object.fromEntries(['id','original','processed','contributor','caption','duration','crop','sort_order','trim_start','trim_end'].map(k=>[k,v[k]]))),notes:snap.notes}));}
// Trial previews use their own immutable jobs. They never approve or publish the final edit.
async function previewTimeline(env,c){
 const clips=(await currentTakes(env)).filter(v=>v.processed&&v.duration>0&&v.included&&['pending','approved'].includes(v.status)).sort((a,b)=>a.sort_order-b.sort_order||a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id));
 return {config:{...publicConfig(c),resolution:720},clips,notes:[],preview:true};
}
const previewJob=j=>j?{id:j.id,status:j.status,progress:j.progress,created_at:j.created_at}:null;
async function previewState(env,c){
 const snap=await previewTimeline(env,c),takes=await currentTakes(env);
 const film=await q(env,"SELECT id,duration,created_at FROM jobs WHERE kind='preview' AND status='complete' AND output IS NOT NULL ORDER BY created_at DESC,id DESC LIMIT 1").first();
 const job=await q(env,"SELECT id,status,progress,created_at FROM jobs WHERE kind='preview' ORDER BY created_at DESC,id DESC LIMIT 1").first();
 return {preview:true,film:film?{...film,src:'/api/preview/films/'+encodeURIComponent(film.id)}:null,job:previewJob(job),fingerprint:await fingerprint(snap),stats:{memories:snap.clips.length,preparing:takes.filter(v=>v.status==='processing'||!v.processed).length,duration:snap.clips.reduce((n,v)=>n+v.duration,0)},status:job?.status==='failed'?'The preview needs another try.':snap.clips.length?'Ready to make a little film.':'Your clips are still preparing.'};
}
async function enqueuePreview(req,env,c){
 if(!c.previewMode)fail('Trial previews are closed.',403);
 const b=await body(req);if(b.confirm!==true)fail('Choose Compile videos to start a preview.',409);
 const snap=await previewTimeline(env,c);if(!snap.clips.length)fail('Your saved videos are still preparing. Try again shortly.',409);
 const key=await fingerprint(snap);if(b.fingerprint!==key)fail('The saved videos changed. Refresh the preview and try again.',409);
 const jobId='preview-'+key,existing=await q(env,'SELECT * FROM jobs WHERE id=?',jobId).first();
 if(existing&&['queued','running','complete'].includes(existing.status))return {id:jobId,reused:true,dispatched:false};
 await limited(req,env,'preview-render',3,3600);
 const active=await q(env,"SELECT id FROM jobs WHERE kind='preview' AND status IN ('queued','running') LIMIT 1").first();if(active)return {id:active.id,reused:true,dispatched:false};
 if(existing){if(existing.status!=='failed'||existing.attempts>=3)fail('This preview could not finish. Ask Chezka to review the clips.',409);await q(env,"UPDATE jobs SET status='queued',progress=0,updated_at=? WHERE id=? AND status='failed'",now(),jobId).run();}
 else{const t=now();await q(env,"INSERT OR IGNORE INTO jobs(id,kind,status,created_at,updated_at,snapshot) SELECT ?,'preview','queued',?,?,? WHERE NOT EXISTS(SELECT 1 FROM jobs WHERE kind='preview' AND status IN ('queued','running'))",jobId,t,t,JSON.stringify(snap)).run();}
 const queued=await q(env,"SELECT id FROM jobs WHERE kind='preview' AND status IN ('queued','running') ORDER BY created_at LIMIT 1").first();
 return {id:queued?.id||jobId,reused:queued?.id!==jobId,dispatched:await dispatch(env)};
}
async function validApproval(snap,approval){return Array.isArray(snap.clips)&&snap.clips.length>0&&approval?.by==='Chezka'&&approval.fingerprint===await fingerprint(snap);}
async function approveTimeline(env,c,confirmation){
 if(confirmation.confirm!==true||confirmation.approvedBy!=='Chezka')fail('Chezka must review and explicitly approve this compilation.',409);
 const snap=await timeline(env,c);if(!snap.clips.length)fail('Approve at least one processed memory before making the film.');
 if(confirmation.fingerprint!==await fingerprint(snap))fail('The edit changed. Review it again before approving.',409);
 const approval={by:'Chezka',at:now(),fingerprint:await fingerprint(snap)};await saveConfig(env,{...c,renderApproval:approval});return approval;
}
async function enqueue(env,c,jobId=id()){
 const snap=await timeline(env,c);
 if(!snap.clips.length)fail('Approve at least one processed memory before making the film.');
 if(!await validApproval(snap,c.renderApproval))fail('Chezka must approve the current edit before compilation.',409);
 const active=await q(env,"SELECT id,snapshot FROM jobs WHERE kind='compilation' AND status IN ('queued','running')").first();if(active){if(await fingerprint(JSON.parse(active.snapshot))!==await fingerprint(snap))fail('Another approved edit is rendering. Wait for it to finish.',409);return active.id;}
 const t=now();await q(env,"INSERT OR IGNORE INTO jobs(id,kind,status,created_at,updated_at,snapshot) VALUES(?,'compilation','queued',?,?,?)",jobId,t,t,JSON.stringify({...snap,approval:c.renderApproval})).run();return jobId;
}
async function dispatch(env){if(!env.GITHUB_DISPATCH_TOKEN)return false;const r=await fetch(`https://api.github.com/repos/${env.GITHUB_REPOSITORY}/actions/workflows/worker.yml/dispatches`,{method:'POST',headers:{Authorization:`Bearer ${env.GITHUB_DISPATCH_TOKEN}`,'User-Agent':'Friendsgiving','Content-Type':'application/json',Accept:'application/vnd.github+json'},body:JSON.stringify({ref:'main'})});return r.ok;}
async function workerAuth(req,env){if(!env.WORKER_TOKEN||!await equal(req.headers.get('authorization')||'',`Bearer ${env.WORKER_TOKEN}`))fail('Worker authentication required.',401);}
async function lease(req,env,jobId){const j=await q(env,"SELECT * FROM jobs WHERE id=? AND status='running'",jobId).first();if(!j||!await equal(j.lease_token||'',req.headers.get('x-job-lease')||'')||j.lease_until<now())fail('The processing lease has expired.',409);return j;}
async function workerRoute(req,env,u){
 await workerAuth(req,env);const p=u.pathname;
 if(p==='/api/worker/claim'&&req.method==='POST'){
  const c=await config(env);
  if(c.compileAt&&Date.now()>=Date.parse(c.compileAt)){
   const key='scheduled-'+Date.parse(c.compileAt);if(!await q(env,'SELECT id FROM jobs WHERE id=?',key).first())try{await enqueue(env,c,key);}catch(e){if(e.status!==409&&!e.message.includes('Approve at least'))throw e;}
  }
  await q(env,"UPDATE jobs SET status=CASE WHEN attempts>=3 THEN 'failed' ELSE 'queued' END,lease_token=NULL,log=log||? WHERE status='running' AND lease_until<?",'\nLease expired; recoverable on the next worker poll.',now()).run();
  const oldJobs=(await q(env,"SELECT id,snapshot FROM jobs WHERE kind='compilation' AND status='queued'").all()).results;
  for(const old of oldJobs){const snap=JSON.parse(old.snapshot);if(!await validApproval(snap,snap.approval))await q(env,"UPDATE jobs SET status='failed',log=? WHERE id=?",'Chezka’s approval is required. Review the current edit and generate a new film.',old.id).run();}
  const token=id(),until=new Date(Date.now()+12*60000).toISOString();
  const j=await q(env,"UPDATE jobs SET status='running',lease_token=?,lease_until=?,attempts=attempts+1,updated_at=? WHERE id=(SELECT id FROM jobs WHERE status='queued' ORDER BY CASE kind WHEN 'video' THEN 0 ELSE 1 END,created_at LIMIT 1) AND status='queued' RETURNING *",token,until,now()).first();
  return json({job:j?{...j,snapshot:JSON.parse(j.snapshot)}:null});
 }
 const match=p.match(/^\/api\/worker\/jobs\/([^/]+)(?:\/(.*))?$/);if(!match)fail('Unknown worker operation.',404);
 const [,jobId,action='']=match;
 if(action==='fail'&&req.method==='POST'&&await q(env,"SELECT id FROM jobs WHERE id=? AND status='cancelled'",jobId).first())return json({ok:true,cancelled:true});
 const j=await lease(req,env,jobId);
 if(action==='heartbeat'&&req.method==='POST'){const b=await body(req);await q(env,'UPDATE jobs SET lease_until=?,updated_at=?,progress=?,log=? WHERE id=?',new Date(Date.now()+12*60000).toISOString(),now(),Math.min(99,Math.max(0,Number(b.progress)||0)),clean(b.log,16000),jobId).run();return json({ok:true});}
 if(action==='source'&&req.method==='GET'){
  const snap=JSON.parse(j.snapshot),key=u.searchParams.get('key');const allowed=j.kind==='video'?[snap.video.original]:[...snap.clips.flatMap(v=>[v.original,v.processed]),snap.config.musicPath];if(!allowed.includes(key))fail('Source is outside this render snapshot.',403);return media(req,env,key,true);
 }
 const asset=action.match(/^assets\/(processed|thumbnail|film)\/(init|part|complete)$/);
 if(asset){const [,kind,op]=asset; if((j.kind==='video'&&kind==='film')||(j.kind!=='video'&&kind!=='film'))fail('Invalid job asset.');const key=`${kind}/${jobId}.${kind==='thumbnail'?'jpg':'mp4'}`;
  if(op==='init'&&req.method==='POST'){const m=await env.BUCKET.createMultipartUpload(key,{httpMetadata:{contentType:kind==='thumbnail'?'image/jpeg':'video/mp4'}});return json({uploadId:m.uploadId,key});}
  const uploadId=u.searchParams.get('uploadId');if(!uploadId)fail('Missing upload ID.');const m=env.BUCKET.resumeMultipartUpload(key,uploadId);
  if(op==='part'&&req.method==='PUT'){const n=Number(u.searchParams.get('part'));if(!Number.isInteger(n)||n<1||n>10000)fail('Invalid part.');return json(await m.uploadPart(n,req.body));}
  if(op==='complete'&&req.method==='POST'){const b=await body(req);await m.complete(b.parts);return json({key});}
 }
 if(action==='complete'&&req.method==='POST'){
  const b=await body(req);const snap=JSON.parse(j.snapshot);
  if(j.kind==='video'){
   const v=snap.video;const duration=Number(b.duration),width=Number(b.width),height=Number(b.height);
   if(!(duration>0&&duration<=snap.config.maxDuration+0.2&&width>0&&height>0))fail('Video metadata exceeds the configured limits.');
   const processed=`processed/${jobId}.mp4`,thumbnail=`thumbnail/${jobId}.jpg`;if(!await env.BUCKET.head(processed)||!await env.BUCKET.head(thumbnail))fail('Processed video assets are missing.');
   await q(env,"UPDATE videos SET status='pending',duration=?,width=?,height=?,processed=?,thumbnail=?,probe=?,error=NULL WHERE id=? AND status='processing'",duration,width,height,processed,thumbnail,JSON.stringify(b.probe||{}),v.id).run();
  }else{const key=`film/${jobId}.mp4`;if(!await env.BUCKET.head(key))fail('Rendered film is missing.');await q(env,'UPDATE jobs SET output=?,duration=? WHERE id=?',key,Number(b.duration)||0,jobId).run();}
  await q(env,"UPDATE jobs SET status='complete',progress=100,updated_at=?,lease_token=NULL,lease_until=NULL WHERE id=? AND status='running'",now(),jobId).run();return json({ok:true});
 }
 if(action==='fail'&&req.method==='POST'){const b=await body(req);await q(env,"UPDATE jobs SET status='failed',log=?,updated_at=?,lease_token=NULL,lease_until=NULL WHERE id=? AND status='running'",clean(b.error,16000),now(),jobId).run();if(j.kind==='video')await q(env,"UPDATE videos SET status='failed',error=? WHERE id=? AND status='processing'",clean(b.error,1000),JSON.parse(j.snapshot).video.id).run();return json({ok:true});}
 fail('Unknown worker operation.',404);
}
async function media(req,env,key,download=false){
 if(!key)fail('Media is not ready.',404);
 const obj=await env.BUCKET.get(key,{range:req.headers});if(!obj)fail('Media not found.',404);
 const h=new Headers({'Cache-Control':'private, no-store','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'});obj.writeHttpMetadata(h);h.set('ETag',obj.httpEtag);
 const range=req.headers.has('range')?obj.range:null;
 if(range){h.set('Content-Range',`bytes ${range.offset}-${range.offset+range.length-1}/${obj.size}`);h.set('Content-Length',String(range.length));}else h.set('Content-Length',String(obj.size));
 if(download)h.set('Content-Disposition',`attachment; filename="${key.split('/').pop()}"`);
 return new Response(req.method==='HEAD'?null:obj.body,{status:range?206:200,headers:h});
}
async function api(req,env,u){
 if(!env.DB||!env.BUCKET||!env.SESSION_SECRET)fail('The gathering is not configured yet.',503);
 if(u.pathname.startsWith('/api/worker/'))return workerRoute(req,env,u);
 if(!['GET','HEAD'].includes(req.method)&&req.headers.get('origin')!==u.origin)fail('This request must come from the gathering website.',403);
 const s=await session(req,env),p=u.pathname,c=await config(env);
 const premiereSession=await session(req,env,'premiere'),premiereAllowed=s?.role==='admin'||premiereSession?.role==='premiere';
 if(p==='/api/session')return json({role:s?.role||null,premiereUnlocked:premiereAllowed||c.previewMode,config:publicConfig(c),categories:CATEGORIES,people:PEOPLE,submissionsOpen:open(c)});
 if(p==='/api/join'&&req.method==='POST'){
  await limited(req,env,'join',120);if(s&&['guest','admin'].includes(s.role))return json({ok:true});
  const token=await makeSession('guest',id(),env.SESSION_SECRET);return json({ok:true},200,{'Set-Cookie':`capsule=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=604800`});
 }
 if(p==='/api/premiere/unlock'&&req.method==='POST'){
  await limited(req,env,'premiere-login',60,900);const b=await body(req);
  const valid=c.premiereCodeHash?await equal(await digest(String(b.code||'')),c.premiereCodeHash):!!env.PREMIERE_CODE&&await equal(String(b.code||''),env.PREMIERE_CODE);
  if(!valid)fail('Check the premiere code and try again.',401);
  const token=await makeSession('premiere',id(),env.SESSION_SECRET,43200000);return json({ok:true},200,{'Set-Cookie':`premiere=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200`});
 }
 if(p==='/api/premiere/lock'&&req.method==='POST')return json({ok:true},200,{'Set-Cookie':'premiere=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'});
 if(p==='/api/login'&&req.method==='POST'){
  await limited(req,env,'login',60,900);const b=await body(req);const organizer=b.role==='admin';let valid=false;
  if(organizer)valid=!!env.ADMIN_PASSWORD&&await equal(String(b.code||''),env.ADMIN_PASSWORD);
  if(!valid)fail('Use Chezka’s private organizer code for this page.',401);
  const token=await makeSession(organizer?'admin':'guest',id(),env.SESSION_SECRET);
  return json({ok:true},200,{'Set-Cookie':`capsule=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=604800`});
 }
 if(p==='/api/logout'&&req.method==='POST')return json({ok:true},200,{'Set-Cookie':'capsule=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'});
 if(p==='/api/checklist'){
  const rows=await currentTakes(env);
  return json({people:PEOPLE.map(name=>{const own=rows.filter(r=>r.contributor.toLowerCase()===name.toLowerCase());return{name,uploaded:own.length>0,uploads:own.length,categories:own.map(r=>r.category),moments:own.map(r=>({id:r.id,category:r.category,status:r.status,created_at:r.created_at}))};})});
 }
 if(p==='/api/gallery'){
  const takes=await currentTakes(env),videos=takes.map(v=>({id:v.id,contributor:v.contributor,caption:v.caption,category:v.category,created_at:v.created_at,duration:v.duration,thumbnail:!!v.thumbnail,status:v.status,locked:true}));
  const stats={memories:videos.length,contributors:new Set(videos.map(v=>v.contributor)).size,duration:videos.reduce((n,v)=>n+v.duration,0)};
  const film=await q(env,"SELECT id,status,progress,duration,published,created_at FROM jobs WHERE kind='compilation' AND status='complete' AND published=1 ORDER BY created_at DESC LIMIT 1").first();
  return json({videos,stats,film:premiereAllowed&&film&&(!c.premiereAt||Date.now()>=Date.parse(c.premiereAt))?film:null});
 }
 if(p==='/api/preview/compile'&&req.method==='POST')return json(await enqueuePreview(req,env,c));
 const previewFilm=p.match(/^\/api\/preview\/films\/([^/]+)$/);
 if(previewFilm){
  if(!c.previewMode)fail('Trial previews are closed.',403);
  const film=await q(env,"SELECT output FROM jobs WHERE id=? AND kind='preview' AND status='complete'",previewFilm[1]).first();
  if(!film?.output)fail('The preview is not ready.',404);
  return media(req,env,film.output,u.searchParams.has('download'));
 }
 if(p==='/api/premiere'){
  if(c.previewMode)return json(await previewState(env,c));
  if(!premiereAllowed)fail('Enter the premiere code to watch the film.',401);
  const stats=await q(env,"SELECT COUNT(*) AS memories,COALESCE(SUM(duration),0) AS duration FROM videos WHERE status='approved'").first();
  const film=await q(env,"SELECT id,duration,created_at FROM jobs WHERE kind='compilation' AND status='complete' AND published=1 ORDER BY created_at DESC LIMIT 1").first();
  const snap=await timeline(env,c),approved=await validApproval(snap,c.renderApproval);
  return json({stats,film:film&&(!c.premiereAt||Date.now()>=Date.parse(c.premiereAt)||s?.role==='admin')?film:null,status:approved?'Waiting for the premiere':'Waiting for Chezka’s approval'});
 }
 if(p==='/api/messages'&&req.method==='GET')return json((await q(env,'SELECT id,contributor,prompt,body,kind,created_at FROM messages WHERE approved=1 AND (kind!=? OR ?=1) ORDER BY created_at DESC','capsule',c.capsuleVisible?1:0).all()).results);
 if(p==='/api/messages'&&req.method==='POST'){
  guest(s);
  if(!open(c))fail('The host has closed submissions.',403);await limited(req,env,'messages',30);const b=await body(req);if(!clean(b.body,2000))fail('Write a little something first.');const mid=id();await q(env,'INSERT INTO messages(id,contributor,prompt,body,kind,created_at) VALUES(?,?,?,?,?,?)',mid,clean(b.contributor,80)||'Someone who loves this group',clean(b.prompt,200),clean(b.body,2000),['letter','jar','capsule'].includes(b.kind)?b.kind:'letter',now()).run();return json({id:mid,message:'Your note is tucked away for the host to approve.'});
 }
 if(p==='/api/uploads'&&req.method==='POST'){
  guest(s);
  if(!open(c))fail('The host has closed submissions.',403);await limited(req,env,'uploads',60);const b=await body(req);
  if(!PEOPLE.includes(b.contributor)||!CATEGORIES.includes(b.category))fail('Choose one of the six names and a moment.');
  const previous=(await currentTakes(env)).find(v=>v.contributor===b.contributor&&v.category===b.category);
  if((previous&&b.replaceId!==previous.id)||(!previous&&b.replaceId))fail('This prompt changed. Review its current take before replacing it.',409);
  if(!Number.isInteger(b.size)||b.size<32||b.size>c.maxFileMB*1024**2)fail(`Choose a video smaller than ${c.maxFileMB} MB.`);
  const ext=String(b.filename||'').toLowerCase().split('.').pop();if(!['mp4','mov','webm','m4v'].includes(ext))fail('Choose an MP4, MOV, M4V or WebM video.');
  const used=await q(env,"SELECT COALESCE(SUM(size),0) AS bytes FROM videos WHERE status!='deleted'").first();if(used.bytes+b.size>c.maxStorageGB*1024**3)fail('The gathering’s storage limit has been reached.',413);
  const vid=id(),key=`originals/${vid}.${ext}`,mime={mp4:'video/mp4',mov:'video/quicktime',webm:'video/webm',m4v:'video/mp4'}[ext];const multipart=await env.BUCKET.createMultipartUpload(key,{httpMetadata:{contentType:mime}});
  await q(env,'INSERT INTO videos(id,contributor,caption,category,original,created_at,size,mime,owner,upload_id,crop) VALUES(?,?,?,?,?,?,?,?,?,?,?)',vid,clean(b.contributor,80),clean(b.caption,300),b.category,key,new Date(Math.max(Date.now(),previous?Date.parse(previous.created_at)+1:0)).toISOString(),b.size,mime,s.sid,multipart.uploadId,b.crop?1:0).run();return json({id:vid,partSize:8*1024**2});
 }
 const upload=p.match(/^\/api\/uploads\/([^/]+)(?:\/(parts|complete))?$/);
 if(upload){guest(s);const [,vid,action]=upload,v=await q(env,'SELECT * FROM videos WHERE id=?',vid).first();if(!v||v.owner!==s.sid)fail('This upload belongs to another session.',403);
  if(req.method==='DELETE'){if(v.status!=='uploading')fail('Only unfinished uploads can be cancelled.',409);await env.BUCKET.resumeMultipartUpload(v.original,v.upload_id).abort();await q(env,"UPDATE videos SET status='deleted' WHERE id=?",vid).run();return json({ok:true});}
  if(req.method==='GET')return json({status:v.status,error:v.error,parts:(await q(env,'SELECT part_number AS partNumber,etag,size FROM parts WHERE video_id=? ORDER BY part_number',vid).all()).results});
  if(v.status!=='uploading'){if(action==='complete'&&['processing','pending','approved'].includes(v.status))return json({ok:true,status:v.status});fail('This take is no longer available for upload.',409);}
  if(!open(c))fail('Submissions have closed. Ask the host to reopen them.',403);
  if(action==='parts'&&req.method==='PUT'){
   const n=Number(u.searchParams.get('part')),len=Number(req.headers.get('content-length'));const expected=Math.min(8*1024**2,v.size-(n-1)*8*1024**2);if(!Number.isInteger(n)||n<1||expected<=0||expected>8*1024**2||len!==expected)fail('Upload chunk size is invalid.');
   const part=await env.BUCKET.resumeMultipartUpload(v.original,v.upload_id).uploadPart(n,req.body);await q(env,'INSERT INTO parts(video_id,part_number,etag,size) VALUES(?,?,?,?) ON CONFLICT(video_id,part_number) DO UPDATE SET etag=excluded.etag,size=excluded.size',vid,n,part.etag,len).run();return json(part);
  }
  if(action==='complete'&&req.method==='POST'){
   const parts=(await q(env,'SELECT part_number AS partNumber,etag,size FROM parts WHERE video_id=? ORDER BY part_number',vid).all()).results;
   if(parts.length!==Math.ceil(v.size/(8*1024**2))||parts.reduce((a,b)=>a+b.size,0)!==v.size)fail('Some parts are missing. Retry the upload.');
   await env.BUCKET.resumeMultipartUpload(v.original,v.upload_id).complete(parts.map(({partNumber,etag})=>({partNumber,etag})));
   const t=now();await env.DB.batch([q(env,"UPDATE videos SET status='processing' WHERE id=? AND status='uploading'",vid),q(env,"INSERT OR IGNORE INTO jobs(id,kind,status,created_at,updated_at,snapshot) SELECT ?,'video','queued',?,?,? WHERE EXISTS(SELECT 1 FROM videos WHERE id=? AND status='processing')",`video-${vid}`,t,t,JSON.stringify({video:v,config:publicConfig(c)}),vid)]);
   const saved=await q(env,'SELECT status FROM videos WHERE id=?',vid).first();if(saved.status!=='processing')fail('This take was removed during the upload.',409);
   return json({ok:true,status:'processing',dispatched:await dispatch(env)});
  }
 }
 const vm=p.match(/^\/api\/media\/([^/]+)\/(play|thumbnail|original)$/);
 if(vm){
  if(s?.role!=='admin'&&vm[2]!=='thumbnail')fail('Individual videos are reserved for Chezka’s review.',403);
  const v=await q(env,'SELECT * FROM videos WHERE id=?',vm[1]).first();
  if(!v||!(await currentTakes(env)).some(t=>t.id===v.id))fail('Memory unavailable.',404);
  return media(req,env,vm[2]==='play'?(v.processed||v.original):vm[2]==='thumbnail'?v.thumbnail:v.original,vm[2]==='original');
 }
 const fm=p.match(/^\/api\/films\/([^/]+)$/);
 if(fm){if(!premiereAllowed)fail('Enter the premiere code to watch the film.',401);const j=await q(env,"SELECT * FROM jobs WHERE id=? AND status='complete' AND kind='compilation'",fm[1]).first();if(!j||(s?.role!=='admin'&&(!j.published||(c.premiereAt&&Date.now()<Date.parse(c.premiereAt)))))fail('The film is not available yet.',404);return media(req,env,j.output,u.searchParams.has('download'));}
 if(p.startsWith('/api/admin/')){
  admin(s);
  if(p==='/api/admin/state'){const snap=await timeline(env,c);const premiereFilm=await q(env,"SELECT id,duration,created_at FROM jobs WHERE kind='compilation' AND status='complete' AND output IS NOT NULL ORDER BY created_at DESC,id DESC LIMIT 1").first(),published=await q(env,"SELECT id FROM jobs WHERE kind='compilation' AND published=1 AND status='complete' LIMIT 1").first();return json({premiereFilm,premierePublished:!!published,config:publicConfig(c),videos:(await currentTakes(env)).map(v=>({...v,current:true})),messages:(await q(env,'SELECT * FROM messages ORDER BY created_at DESC').all()).results,jobs:(await q(env,'SELECT id,kind,status,created_at,updated_at,progress,log,output,duration,published,attempts FROM jobs ORDER BY created_at DESC LIMIT 100').all()).results,dispatchEnabled:!!env.GITHUB_DISPATCH_TOKEN,processingEnabled:env.PROCESSING_ENABLED==='true',timelineFingerprint:await fingerprint(snap),approval:await validApproval(snap,c.renderApproval)?c.renderApproval:null});}
  if(p==='/api/admin/premiere'&&req.method==='POST'){
   const b=await body(req);if(typeof b.published!=='boolean')fail('Choose whether to open the premiere.');
   const film=await q(env,"SELECT id FROM jobs WHERE kind='compilation' AND status='complete' AND output IS NOT NULL ORDER BY created_at DESC,id DESC LIMIT 1").first();
   if(b.published&&!film)fail('Compile and review a film before opening the premiere.',409);
   const changes=[q(env,"UPDATE jobs SET published=0 WHERE kind='compilation'")];
   if(b.published){changes.push(q(env,'UPDATE jobs SET published=1 WHERE id=?',film.id));changes.push(q(env,'INSERT INTO settings(id,data) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data',JSON.stringify({...c,premiereAt:''})));}
   await env.DB.batch(changes);return json({ok:true,published:b.published,film:film?.id||null});
  }
  if(p==='/api/admin/settings'&&req.method==='PUT'){
   const b=await body(req),next={...c};for(const key of Object.keys(DEFAULTS))if(key in b&&key!=='musicPath')next[key]=b[key];
   for(const k of ['title','subtitle','opening','closing','intro'])next[k]=clean(next[k],k==='intro'?4000:500);
   for(const k of ['eventStart','eventEnd','cutoff','compileAt','premiereAt']){if(next[k]&&!Number.isFinite(Date.parse(next[k])))fail('Check the event dates.');next[k]=next[k]?new Date(next[k]).toISOString():'';}
   if(next.eventStart&&next.eventEnd&&next.eventEnd<next.eventStart)fail('Event end must follow its start.');if(next.compileAt&&next.premiereAt&&next.premiereAt<next.compileAt)fail('Premiere must follow the compilation start.');
   for(const [k,min,max] of [['maxDuration',5,600],['maxFileMB',1,250],['maxStorageGB',0.1,8],['musicVolume',0,1],['originalVolume',0,2]]){next[k]=Number(next[k]);if(!Number.isFinite(next[k])||next[k]<min||next[k]>max)fail(`Invalid ${k}.`);}
   next.resolution=Number(next.resolution)===720?720:1080;next.timezone='Asia/Manila';for(const k of ['previewMode','submissionsOpen','guestDownloads','capsuleVisible','warmGrade','grain','showCaptions','credits'])next[k]=!!next[k];
   if(b.premiereCode){if(String(b.premiereCode).length<8)fail('Use a premiere code of at least 8 characters.');next.premiereCodeHash=await digest(String(b.premiereCode));}
   await saveConfig(env,next);return json({ok:true});
  }
  if(p==='/api/admin/music'&&req.method==='PUT'){const len=Number(req.headers.get('content-length'));if(!len||len>20*1024**2)fail('Choose a soundtrack under 20 MB.');const mime=req.headers.get('content-type');if(!['audio/mpeg','audio/mp4','audio/wav','audio/x-wav','audio/ogg'].includes(mime))fail('Choose an MP3, M4A, WAV or OGG soundtrack.');const key=`music/${id()}`;await env.BUCKET.put(key,req.body,{httpMetadata:{contentType:mime}});await saveConfig(env,{...c,musicPath:key});return json({ok:true});}
  if(p==='/api/admin/music'&&req.method==='DELETE'){await saveConfig(env,{...c,musicPath:null});return json({ok:true});}
  if(p==='/api/admin/music'&&req.method==='GET')return media(req,env,c.musicPath);
  const vmatch=p.match(/^\/api\/admin\/videos\/([^/]+)$/);
  if(vmatch&&req.method==='PUT'){const v=await q(env,'SELECT * FROM videos WHERE id=?',vmatch[1]).first();if(!v)fail('Memory not found.',404);const b=await body(req);const status=b.status??v.status;if(!['pending','approved','rejected'].includes(status))fail('This memory is still processing.');if(!v.processed)fail('Wait for video processing before moderation.');const start=Number(b.trim_start??v.trim_start),rawEnd=b.trim_end===undefined?v.trim_end:b.trim_end,end=rawEnd===''||rawEnd===null?null:Number(rawEnd);if(!Number.isFinite(start)||start<0||start>=v.duration||(end!==null&&(!Number.isFinite(end)||end<=start||end>v.duration)))fail('Trim points must be within the clip.');await q(env,'UPDATE videos SET status=?,contributor=?,caption=?,included=?,sort_order=?,trim_start=?,trim_end=? WHERE id=?',status,clean(b.contributor??v.contributor,80)||'A friend',clean(b.caption??v.caption,300),b.included===undefined?v.included:b.included?1:0,Number.isFinite(Number(b.sort_order))?Number(b.sort_order):v.sort_order,start,end,v.id).run();return json({ok:true});}
  if(vmatch&&req.method==='DELETE'){
   const v=await q(env,'SELECT * FROM videos WHERE id=?',vmatch[1]).first();if(!v)fail('Memory not found.',404);const active=(await q(env,"SELECT snapshot FROM jobs WHERE kind IN ('compilation','preview') AND status IN ('queued','running')").all()).results;if(active.some(j=>JSON.parse(j.snapshot).clips.some(x=>x.id===v.id)))fail('Wait for the active render to finish before deleting this original.',409);
   const current=(await currentTakes(env)).some(t=>t.id===v.id);
   if(req.headers.get('x-current-only')==='true'&&!current)fail('This selection changed. Refresh and select the current video.',409);
   const affected=current?(await q(env,"SELECT * FROM videos WHERE contributor=? AND category=? AND status!='deleted'",v.contributor,v.category).all()).results:[v];
   const changes=[];for(const take of affected){changes.push(q(env,"UPDATE jobs SET status='cancelled',lease_token=NULL,lease_until=NULL,updated_at=?,log=? WHERE id=? AND kind='video' AND status IN ('queued','running','failed')",now(),'Removed from Chezka’s current videos.',`video-${take.id}`));if(take.id!==v.id)changes.push(q(env,"UPDATE videos SET status='archived' WHERE id=?",take.id));}
   changes.push(q(env,"UPDATE videos SET status='deleted' WHERE id=?",v.id));await env.DB.batch(changes);
   for(const take of affected)if(take.status==='uploading'&&take.upload_id)try{await env.BUCKET.resumeMultipartUpload(take.original,take.upload_id).abort();}catch{}
   for(const key of [v.original,v.processed,v.thumbnail,`processed/video-${v.id}.mp4`,`thumbnail/video-${v.id}.jpg`].filter(Boolean))await env.BUCKET.delete(key);
   return json({ok:true});
  }
  const mm=p.match(/^\/api\/admin\/messages\/([^/]+)$/);if(mm&&req.method==='PUT'){const b=await body(req);await q(env,'UPDATE messages SET approved=?,include_film=? WHERE id=?',b.approved?1:0,b.include_film?1:0,mm[1]).run();return json({ok:true});}
  if(mm&&req.method==='DELETE'){await q(env,'DELETE FROM messages WHERE id=?',mm[1]).run();return json({ok:true});}
  if(p==='/api/admin/approve-compilation'&&req.method==='POST'){const approval=await approveTimeline(env,c,await body(req));return json({ok:true,approval});}
  if(p==='/api/admin/render'&&req.method==='POST'){const approval=await approveTimeline(env,c,await body(req));const jobId=await enqueue(env,{...c,renderApproval:approval});return json({id:jobId,dispatched:await dispatch(env)});}
  const jm=p.match(/^\/api\/admin\/jobs\/([^/]+)$/);if(jm&&req.method==='PUT'){
   const j=await q(env,'SELECT * FROM jobs WHERE id=?',jm[1]).first();if(!j)fail('Job not found.',404);const b=await body(req);if(b.retry){if(j.status!=='failed')fail('Only a failed job can be retried.');const snap=JSON.parse(j.snapshot);if(j.kind==='compilation'&&(b.confirm!==true||b.approvedBy!=='Chezka'||!await validApproval(snap,snap.approval)))fail('Chezka must approve this saved edit before retrying.',409);if(j.kind==='video'){const v=await q(env,'SELECT status FROM videos WHERE id=?',snap.video.id).first();if(!v||['deleted','archived'].includes(v.status))fail('This take was removed.',409);}await q(env,"UPDATE jobs SET status='queued',attempts=0,updated_at=? WHERE id=?",now(),j.id).run();if(j.kind==='video')await q(env,"UPDATE videos SET status='processing',error=NULL WHERE id=?",snap.video.id).run();await dispatch(env);}else{if(j.status!=='complete'||j.kind!=='compilation')fail('Only a completed film can be published.');await q(env,'UPDATE jobs SET published=? WHERE id=?',b.published?1:0,j.id).run();}return json({ok:true});
  }
  if(jm&&req.method==='DELETE'){const j=await q(env,'SELECT * FROM jobs WHERE id=?',jm[1]).first();if(!j)fail('Job not found.',404);if(['queued','running'].includes(j.status))fail('Active jobs cannot be deleted.',409);if(j.published)fail('Unpublish a film before deleting it.',409);if(j.output)await env.BUCKET.delete(j.output);await q(env,'DELETE FROM jobs WHERE id=?',j.id).run();return json({ok:true});}
  if(p==='/api/admin/export')return json({exported_at:now(),config:publicConfig(c),videos:await currentTakes(env),messages:(await q(env,'SELECT * FROM messages').all()).results,jobs:(await q(env,"SELECT id,created_at,output,status,duration FROM jobs WHERE kind='compilation'").all()).results},200,{'Content-Disposition':'attachment; filename="friendsgiving-archive.json"'});
 }
 fail('This page could not be found.',404);
}
export default {async fetch(req,env,ctx){try{
 const u=new URL(req.url);let response;
 if(u.pathname.startsWith('/api/'))response=await api(req,env,u);
 else{const path=u.pathname==='/'?'/index.html':u.pathname;const a=ASSETS[path]||(path.includes('.')?null:ASSETS['/index.html']);if(!a)return new Response('Not found',{status:404});response=new Response(Uint8Array.from(atob(a.body),c=>c.charCodeAt(0)),{headers:{'Content-Type':a.type,'Cache-Control':path.endsWith('.html')?'no-cache':'public, max-age=3600'}});}
 const h=new Headers(response.headers);h.set('X-Content-Type-Options','nosniff');h.set('Referrer-Policy','same-origin');h.set('Permissions-Policy','camera=(self), microphone=(self), geolocation=()');h.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com");h.set('Strict-Transport-Security','max-age=31536000');return new Response(response.body,{status:response.status,headers:h});
 }catch(e){return json({error:e.status?e.message:'Something went wrong. Please try again or contact the host.'},e.status||500);}}};
