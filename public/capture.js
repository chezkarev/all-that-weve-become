import {loadPictureRotation,savePictureRotation} from './camera-picture.js?v=picture11';
import {cameraPermission} from './camera-access.js?v=picture11';
import {MemoryRecorder,formatTime} from './recorder.js?v=picture11';
import {CameraViewport} from './camera-viewport.js?v=picture11';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let active;
export const captureBusy=()=>!!(active?.uploading||active?.recorder?.state==='recording');
export function unmountCapture(){if(!active)return;active.closed=true;clearInterval(active.poll);clearInterval(active.clock);active.recorder?.release();active.viewport?.destroy();if(active.take)URL.revokeObjectURL(active.take.url);active=null;}
export async function mountCapture(root,{session,api,send,toast,onName,createRecorder=options=>new MemoryRecorder(options),permission=cameraPermission}){
 unmountCapture();const s={root,session,api,send,toast,onName,createRecorder,permission,step:1,name:'',category:'',people:[],closed:false,facingMode:localStorage.getItem('memory-camera')==='user'?'user':'environment'};s.rotation=loadPictureRotation(s.facingMode);const calibration=new URL(location.href);if(calibration.searchParams.has('pictureRotation')){try{s.rotation=savePictureRotation(s.facingMode,calibration.searchParams.get('pictureRotation'));}catch{}calibration.searchParams.delete('pictureRotation');history.replaceState(null,'',calibration);}active=s;
 root.innerHTML='<div class="capture-loading">Gathering our six…</div>';
 try{await refresh(s);if(s.closed)return;render(s);}catch(e){root.innerHTML='<p class="error">'+esc(e.message)+'</p>';}
 s.poll=setInterval(async()=>{if(document.hidden||s.step===3||s.uploading||s.closed)return;try{const changed=await refresh(s);if(changed&&!s.closed)render(s);}catch{}},20000);
}
async function refresh(s){const data=await s.api('/api/checklist'),next=JSON.stringify(data.people);const changed=next!==s.peopleKey;s.peopleKey=next;s.people=data.people;return changed;}
const own=s=>s.people.find(p=>p.name===s.name);
const moment=s=>own(s)?.moments?.find(m=>m.category===s.category);
function roster(s){return `<div class="circle-status" aria-label="Public upload checklist">${s.people.map(p=>`<span class="circle-person ${p.uploaded?'is-saved':''}"><span role="checkbox" aria-checked="${p.uploaded}" aria-readonly="true" aria-label="${esc(p.name)} has uploaded">${p.uploaded?'✓':'○'}</span>${esc(p.name)}</span>`).join('')}</div>`;}
function render(s){
 if(s.closed)return;s.viewport?.destroy();s.viewport=null;clearInterval(s.clock);s.root.className='capture-funnel';
 const back=s.step>1?'<button class="text-button flow-back" id="flow-back">Back</button>':'';
 if(s.step===1)s.root.innerHTML=`<section class="name-stage"><div class="funnel-intro"><span class="eyebrow">Leftovers Friendsgiving 2026</span><h1>Who’s saving<br>this <i>moment?</i></h1></div><div class="funnel-names">${s.session.people.map(name=>{const p=s.people.find(p=>p.name===name);return `<button class="person-card" data-person="${esc(name)}"><span class="person-initial">${esc(name[0])}</span><strong>${esc(name)}</strong><small>${p?.uploaded?'✓ '+p.uploads+(p.uploads===1?' vibe saved':' vibes saved'):''}</small></button>`;}).join('')}</div><p class="flow-caption">Six friends. One little time capsule.</p>${roster(s)}</section>`;
 else if(s.step===2)s.root.innerHTML=`<section class="vibe-stage">${back}<span class="eyebrow">${esc(s.name)}’s moments</span><h1>What’s the <i>vibe?</i></h1><p class="flow-subtitle">Moment belongs in…</p><div class="vibe-grid">${s.session.categories.map((category,i)=>{const saved=own(s)?.categories.includes(category);return `<button class="vibe-card ${saved?'is-saved':''}" data-vibe="${esc(category)}"><span class="vibe-symbol" aria-hidden="true">${['✳','☼','✦','◒','❋','◷','❝','✉','⋆','✧'][i%10]}</span><span>${esc(category)}</span><small>${saved?'✓ Saved · reshoot anytime':''}</small></button>`;}).join('')}</div>${roster(s)}</section>`;
 else{
  s.previousId=moment(s)?.id||null;
  s.root.innerHTML=`<section class="camera-flow">${back}<div class="camera-flow-heading">${s.previousId?'<span class="saved-pill">✓ Current take saved</span>':''}</div><div class="camera-shell"><div class="camcorder" id="camcorder"><div class="camera-live" id="camera-live"><video id="live-source" muted playsinline autoplay class="live-preview" aria-label="Live camera preview"></video><canvas id="record-canvas" aria-label="Recorded landscape view" hidden></canvas><div class="camera-shade"></div><div class="frame-corners" aria-hidden="true"></div><div class="frame-hud" id="frame-hud"><div class="hud-top"><div class="hud-identity"><strong>${esc(s.name)}</strong><span>${esc(s.category)}</span></div><output id="record-time" aria-label="Recording elapsed time">00:00</output><span class="hud-rec" aria-hidden="true"><i></i></span></div><div class="hud-bottom"><span>LEFTOVERS FRIENDSGIVING 2026</span><time id="actual-time" aria-label="Current local time"></time></div></div><div class="camera-rotate" id="camera-rotate" hidden><span id="camera-rotate-text">Turn your phone sideways.</span><small>Hold your phone sideways.</small></div><button type="button" id="rotate-picture" class="rotate-picture" aria-label="Rotate camera picture clockwise">Rotate picture</button><div class="camera-tools"><button type="button" class="camera-icon-button" id="refresh-camera" aria-label="Refresh camera" title="Refresh camera" hidden><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M25 13A10 10 0 1 0 24 23" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M19 12h7V5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="camera-icon-button" id="camera-flip" aria-label="Switch to front camera" title="Switch camera"><svg viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="M13 14h9l5-7h14l5 7h6a6 6 0 0 1 6 6v31a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6h1v-3h8v3z"/><g fill="none" stroke="var(--camera-icon-ink)" stroke-width="3" stroke-linecap="round"><path d="M21 29a13 13 0 0 1 23 3M43 43a13 13 0 0 1-23-4"/></g><path fill="var(--camera-icon-ink)" d="m39 30 10 1-5 8zm-14 11-10-1 5-8z"/></svg></button></div><div class="frame-controls" id="frame-controls"><button class="record-control" id="record-control" aria-label="Record video"><span></span><b>Record</b></button></div></div><label class="camera-file">Choose video<input id="video-files" type="file" accept="video/mp4,video/quicktime,video/webm,video/x-m4v,.mp4,.mov,.webm,.m4v"></label><div class="take-preview" id="take-preview" hidden></div><button type="button" id="camera-expand" class="camera-expand" aria-label="Full screen camera" aria-pressed="false">Full screen</button></div></div><p class="camera-status" id="camera-status" role="status">${s.previousId?'Reshoot this vibe. Your current take stays until the new upload is saved.':'Your video stays on this device until you choose Upload.'}</p></section>`;
  const clock=()=>{const t=$('#actual-time');if(t)t.textContent=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:'Asia/Manila',hour12:false}).format(new Date());};clock();s.clock=setInterval(clock,1000);
  $('#record-control').addEventListener('click',()=>record(s));$('#video-files').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(f)try{await preview(s,f);}catch(e){status(s,e.message,true);}});s.viewport=new CameraViewport($('#camcorder'),$('#camera-expand'),{onChange:()=>viewportChanged(s),onExit:()=>{s.wantCamera=false;if(!s.closed&&s.recorder?.state==='recording')finish(s,'Saved before leaving full screen.');}});
  $('#camera-expand').addEventListener('click',async()=>{if(s.viewport.expanded)await s.viewport.exit();else{s.wantCamera=true;await s.viewport.enter();await openCamera(s);}});
  $('#refresh-camera').addEventListener('click',async()=>{s.recorder?.release();s.recorder=null;s.cameraState=null;s.wantCamera=true;await openCamera(s);});
  $('#camera-flip').addEventListener('click',()=>selectCamera(s,s.facingMode==='environment'?'user':'environment'));updateLensControl(s);$('#rotate-picture').addEventListener('click',()=>rotatePicture(s));

 }
 $$('[data-person]',s.root).forEach(b=>b.addEventListener('click',()=>{s.name=b.dataset.person;localStorage.setItem('memory-person',s.name);s.onName(s.name);s.step=2;render(s);scrollTop();}));
 $$('[data-vibe]',s.root).forEach(b=>b.addEventListener('click',async()=>{s.category=b.dataset.vibe;s.step=3;render(s);scrollTop();}));
 $('#flow-back',s.root)?.addEventListener('click',()=>{if(s.uploading)return;if(s.take&&!s.take.saved&&!confirm('Discard this preview?'))return;clearTake(s);s.recorder?.release();s.recorder=null;s.step--;render(s);scrollTop();});
}
function scrollTop(){window.scrollTo({top:0,behavior:'instant'});}
function status(s,text,error=false){if(s.closed)return;const el=$('#camera-status',s.root);if(el){el.textContent=text;el.classList.toggle('error',error);}}
function updateLensControl(s,{disabled=false,facingMode=s.facingMode}={}){const button=$('#camera-flip',s.root);if(!button)return;button.disabled=disabled;button.dataset.facing=facingMode;button.setAttribute('aria-label',facingMode==='environment'?'Switch to front camera':'Switch to back camera');button.title=facingMode==='environment'?'Back camera · switch to front':'Front camera · switch to back';}
function updateCamera(s,r){
 if(s.closed||!$('#record-control',s.root))return;
 const recording=r.state==='recording',stopping=r.state==='stopping';$('#rotate-picture').disabled=recording||stopping||r.state==='opening';$('#rotate-picture').title='Picture rotation: '+r.rotation+'°';updateLensControl(s,{disabled:recording||stopping||r.state==='opening',facingMode:r.facingMode});
 const elapsed=formatTime(r.elapsed);if($('#record-time').textContent!==elapsed)$('#record-time').textContent=elapsed;const state=r.state+':'+r.facingMode+':'+r.rotation+':'+r.landscape()+':'+r.video.videoWidth+'x'+r.video.videoHeight;if(s.cameraState===state)return;s.cameraState=state;$('#camcorder').classList.toggle('is-recording',recording);$('#record-canvas').hidden=!recording;$('#live-source').hidden=false;
 $('#frame-hud').hidden=recording;$('#record-control').classList.toggle('stop',recording);$('#record-control').setAttribute('aria-label',recording?'Stop recording':'Record video');$('#record-control b').textContent=recording?'Stop':'Record';$('#record-control').disabled=stopping||r.state==='opening';
 $('#camera-rotate').hidden=!['ready','recording'].includes(r.state)||r.canRecord();$('#camera-rotate-text').textContent=r.landscape()?'Camera is still portrait.':'Turn your phone sideways.';$('#camera-rotate small').textContent=r.landscape()?'Rotate the phone, then refresh the camera.':'Turn off rotation lock if needed.';$('#refresh-camera').hidden=r.state!=='ready'||r.canRecord();$('.camera-file').hidden=recording||stopping;
 if(r.state==='opening')status(s,'Adjusting camera…');if(r.state==='error'){status(s,r.errorMessage||'Camera could not refresh. Tap Refresh camera.',true);$('#refresh-camera').hidden=false;$('#record-control').disabled=false;}
 if(r.state==='ready'){status(s,r.canRecord()?'Frame it. Tap Record when ready.':r.landscape()?'Tap Refresh camera to retry.':'Turn your phone sideways to record.');$('#record-control').disabled=!r.canRecord();}
}
function viewportChanged(s){
 if(s.closed||!$('#camera-rotate',s.root))return;
 if(s.recorder)s.recorder.orientation();else if(!s.take){$('#camera-rotate').hidden=!s.viewport?.expanded||s.viewport.landscape();$('#camera-rotate-text').textContent='Turn your phone sideways.';$('#camera-rotate small').textContent=s.viewport?.rotationBlocked?'Your browser blocked rotation. Enable Auto-rotate.':'Landscape opens after your screen turns.';$('#record-control').disabled=!!s.viewport?.expanded&&!s.viewport.landscape();}
 if(s.wantCamera&&s.viewport?.expanded&&s.viewport.settled&&s.viewport.landscape()&&!s.recorder&&!s.opening&&!s.take)openCamera(s);
}
async function selectCamera(s,facingMode){
 if(s.uploading||s.opening||['recording','stopping','opening'].includes(s.recorder?.state))return;
 s.facingMode=facingMode;s.rotation=loadPictureRotation(facingMode);localStorage.setItem('memory-camera',facingMode);s.cameraState=null;
 updateLensControl(s);
 if(s.recorder)try{await s.recorder.switchCamera(facingMode,{rotation:s.rotation});}catch(e){status(s,e.message,true);}
}
function rotatePicture(s){
 if(s.uploading||s.opening||['recording','stopping','opening'].includes(s.recorder?.state))return;
 const rotation=(s.rotation+90)%360;try{if(s.recorder)s.recorder.setRotation(rotation);s.rotation=savePictureRotation(s.facingMode,rotation);$('#rotate-picture').title='Picture rotation: '+rotation+'°';status(s,'Picture rotation saved for this camera.');}catch(e){status(s,e.message,true);}
}
async function openCamera(s){
 if(s.closed||s.opening||s.recorder||s.take)return;
 if(!s.viewport?.expanded||!s.viewport.landscape()){viewportChanged(s);return;}
 s.opening=true;$('#record-control').disabled=true;
 try{
  if(!s.session.submissionsOpen)throw Error('Uploads are closed for now.');
  await s.viewport.enter();if(s.closed||!s.viewport.expanded||!s.viewport.landscape())return;
  if(s.permission.pending)await Promise.race([s.permission.pending.catch(()=>{}),new Promise(resolve=>setTimeout(resolve,350))]);if(s.closed)return;
  status(s,'Allow camera and microphone to begin.');
  const r=s.createRecorder({video:$('#live-source'),canvas:$('#record-canvas'),name:s.name,prompt:s.category,facingMode:s.facingMode,rotation:s.rotation,maxSeconds:s.session.config.maxDuration,maxBytes:s.session.config.maxFileMB*1024**2,landscape:()=>s.viewport?.landscape()||false,onUpdate:r=>updateCamera(s,r),onAutoStop:message=>finish(s,message)});s.recorder=r;
  await r.open();if(s.closed){r.release();return;}updateCamera(s,r);
 }catch(e){s.wantCamera=false;s.recorder?.release();s.recorder=null;status(s,e.name==='NotAllowedError'?'Allow camera and microphone in your browser settings.':e.message,true);if($('#record-control'))$('#record-control').disabled=false;updateLensControl(s);}finally{s.opening=false;}
}
async function record(s){
 if(s.uploading||s.opening)return;
 try{
  if(s.recorder?.state==='recording'){await finish(s);return;}
  if(s.recorder?.state==='ready'){s.recorder.start();status(s,'Recording your little moment…');return;}
  s.wantCamera=true;await s.viewport.enter();await openCamera(s);
 }catch(e){status(s,e.message,true);}
}
async function finish(s,message){if(s.finishing||!s.recorder)return;s.finishing=true;try{const clip=await s.recorder.stop();s.recorder.release();s.recorder=null;if(!clip?.file.size||clip.meta.duration<.5)throw Error('Record at least a second.');await preview(s,clip.file,clip.meta);if(message)status(s,message);}catch(e){status(s,e.message,true);$('#record-control')?.removeAttribute('disabled');}finally{s.finishing=false;}}
async function metadata(file){return new Promise((resolve,reject)=>{const v=document.createElement('video'),url=URL.createObjectURL(file);let done=false;const finish=(error)=>{if(done)return;done=true;clearTimeout(timer);const meta={width:v.videoWidth,height:v.videoHeight,duration:Number.isFinite(v.duration)?v.duration:0};v.removeAttribute('src');v.load();URL.revokeObjectURL(url);error?reject(error):resolve(meta);};const timer=setTimeout(()=>finish(Error('This video cannot be previewed here. Try MP4 or WebM.')),10000);v.preload='metadata';v.onloadedmetadata=()=>finish();v.onerror=()=>finish(Error('This video cannot be previewed. Choose another take.'));v.src=url;});}
async function preview(s,file,known){
 if(s.closed)return;if(!/\.(mp4|mov|m4v|webm)$/i.test(file.name))throw Error('Choose a video.');if(file.size>s.session.config.maxFileMB*1024**2)throw Error('This clip is too large. Try a shorter take.');
 const actual=await metadata(file);if(!actual.width||!actual.height)throw Error('No video was captured. Keep the recorder visible and try again.');if(known&&Math.abs(actual.width/actual.height-16/9)>.03)throw Error('Record in landscape.');if(actual.duration>s.session.config.maxDuration+.2)throw Error('This clip is too long. Try a shorter take.');if(s.closed)return;
 clearTake(s);s.recorder?.release();s.recorder=null;s.take={file,url:URL.createObjectURL(file),meta:{...actual,duration:actual.duration||known?.duration||0},progress:0};showPreview(s);status(s,'Preview first. Upload only when it feels right.');
}
function clearTake(s){if(s.take){URL.revokeObjectURL(s.take.url);s.take=null;}}
function showPreview(s){const t=s.take;if(!t||s.closed)return;$('#camera-live').hidden=true;$('.camera-file').hidden=true;$('#camcorder').classList.add('is-preview');$('#take-preview').hidden=false;$('#take-preview').innerHTML=`<div class="preview-label">${esc(s.name)} · ${esc(s.category)}</div><video id="take-video" src="${t.url}" controls playsinline preload="metadata" aria-label="Preview your take"></video><div class="preview-actions"><button class="camera-text" id="reshoot">Reshoot</button><a class="camera-text" href="${t.url}" download="${esc(t.file.name)}">Keep a copy</a><button class="button preview-upload" id="upload-take">${s.previousId?'Replace saved take':'Upload this take'}</button></div><div class="take-progress" id="take-progress" hidden><progress max="100" value="0" aria-label="Upload progress"></progress><span id="take-percent">0%</span></div>`;
 $('#reshoot').addEventListener('click',async()=>{if(s.uploading){s.paused=true;s.xhr?.abort();return;}if(s.take?.id&&!s.take.saved){try{await s.api('/api/uploads/'+s.take.id,{method:'DELETE'});}catch(e){if(e.status!==409){status(s,'Reconnect to discard the unfinished take.',true);return;}}localStorage.removeItem('take-upload:'+s.name+':'+s.category);}clearTake(s);$('#camcorder').classList.remove('is-preview');$('#take-preview').hidden=true;$('#take-preview').innerHTML='';$('#camera-live').hidden=false;$('#frame-hud').hidden=false;$('.camera-file').hidden=false;$('#record-canvas').hidden=true;$('#live-source').hidden=false;$('#record-control').disabled=false;$('#record-control').classList.remove('stop');$('#record-control b').textContent='Record';status(s,'Fresh take. Same vibe.');});
 $('#upload-take').addEventListener('click',()=>upload(s));
}
function chunk(s,url,blob,base){return new Promise((resolve,reject)=>{const x=new XMLHttpRequest();s.xhr=x;x.open('PUT',url);x.timeout=180000;x.setRequestHeader('Content-Type','application/octet-stream');x.upload.onprogress=e=>{const percent=Math.min(99,Math.round((base+e.loaded)/s.take.file.size*100));$('#take-progress progress').value=percent;$('#take-percent').textContent=percent+'%';};x.onload=()=>{if(x.status>=200&&x.status<300)resolve();else{let message='Upload interrupted. Retry to resume.';try{message=JSON.parse(x.responseText).error||message;}catch{}reject(Error(message));}};x.onerror=x.ontimeout=()=>reject(Error('Connection interrupted. Retry to resume.'));x.onabort=()=>reject(Error('Paused. Retry to resume your saved chunks.'));x.send(blob);});}
async function upload(s){
 if(s.uploading||!s.take)return;const t=s.take;s.uploading=true;s.paused=false;$('#take-video').pause();$('#upload-take').disabled=true;$('#reshoot').textContent='Pause';$('#take-progress').hidden=false;status(s,'Saving this take…');
 const storageKey='take-upload:'+s.name+':'+s.category;const fingerprint=[t.file.name,t.file.size,t.file.lastModified].join(':');
 try{
  await s.send('/api/join');if(!t.id){let remembered;try{remembered=JSON.parse(localStorage.getItem(storageKey)||'null');}catch{}if(remembered?.fingerprint===fingerprint)t.id=remembered.id;}
  if(!t.id){const init=await s.send('/api/uploads',{filename:t.file.name,size:t.file.size,contributor:s.name,category:s.category,caption:'',crop:true,replaceId:s.previousId});t.id=init.id;localStorage.setItem(storageKey,JSON.stringify({id:t.id,fingerprint}));}
  let upload;try{upload=await s.api('/api/uploads/'+t.id);}catch(e){if([403,404].includes(e.status)){localStorage.removeItem(storageKey);t.id=null;}throw e;}
  if(upload.status==='uploading'){const parts=new Set(upload.parts.map(p=>p.partNumber));for(let start=0,n=1;start<t.file.size;start+=8*1024**2,n++){if(s.paused)throw Error('Paused. Retry to resume.');if(!parts.has(n))await chunk(s,'/api/uploads/'+t.id+'/parts?part='+n,t.file.slice(start,start+8*1024**2),start);}await s.send('/api/uploads/'+t.id+'/complete');}else if(!['processing','pending','approved'].includes(upload.status))throw Error('This take could not be prepared. Reshoot or choose another video.');
  localStorage.removeItem(storageKey);t.saved=true;await refresh(s);s.previousId=moment(s)?.id||t.id;$('#take-progress progress').value=100;$('#take-percent').textContent='100%';$('#upload-take').textContent='Saved ✓';$('#upload-take').disabled=true;status(s,'Saved. This is your current take for this vibe.');s.toast('A little of today, saved.');
  const next=document.createElement('button');next.className='camera-text';next.id='another-vibe';next.textContent='Another vibe';$('.preview-actions').append(next);next.addEventListener('click',()=>{clearTake(s);s.step=2;render(s);scrollTop();});
 }catch(e){status(s,e.message,true);$('#upload-take').disabled=false;$('#upload-take').textContent='Retry upload';if(e.status===409){await refresh(s);s.previousId=moment(s)?.id||null;$('#upload-take').textContent=s.previousId?'Replace latest take':'Upload this take';}}finally{s.uploading=false;$('#reshoot').textContent='Reshoot';}
}
