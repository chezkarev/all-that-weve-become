import {normalizePictureRotation,pictureGeometry,rotationForCamera} from './camera-picture.js?v=preview15';
import {cameraFilter} from './camera-filters.js?v=preview15';
export const formatTime=seconds=>`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
export const isLandscapeSource=(width,height)=>Number.isFinite(width)&&Number.isFinite(height)&&width>height&&height>0;
export const isVideoSource=(width,height)=>Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0;
// Same centered 16:9 cover geometry as the native live preview.
export function landscapeCrop(width,height){const ratio=16/9,sw=Math.min(width,height*ratio),sh=sw/ratio;return{sx:(width-sw)/2,sy:(height-sh)/2,sw,sh};}
export const recordingTypes=Recorder=>['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'].filter(type=>Recorder.isTypeSupported(type));
export const VINTAGE_FILTER=cameraFilter('vintage').css;
export function frameLabels({name,prompt,elapsed=0,date=new Date()}){return{name,prompt,timer:formatTime(elapsed),clock:new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZone:'Asia/Manila'}).format(date),title:'LEFTOVERS FRIENDSGIVING 2026'};}

export class MemoryRecorder{
 constructor({video,canvas,name='',prompt='',maxSeconds=120,maxBytes=100*1024**2,onUpdate=()=>{},onAutoStop=()=>{},facingMode='environment',rotation=rotationForCamera(facingMode),filter='vintage',getMedia=constraints=>navigator.mediaDevices.getUserMedia(constraints),wait=ms=>new Promise(r=>setTimeout(r,ms)),landscape=()=>matchMedia('(orientation: landscape)').matches}){
  Object.assign(this,{video,canvas,name,prompt,maxSeconds,maxBytes,onUpdate,onAutoStop,facingMode,getMedia,wait,landscape});this.rotation=normalizePictureRotation(rotation);this.filter=cameraFilter(filter).id;this.state='idle';this.elapsed=0;this.frames=0;
  this.orientation=()=>{this.syncPreviewRotation();if(this.state==='ready'&&this.hasVideo()&&this.lastSize!==this.video.videoWidth+'x'+this.video.videoHeight)this.drawFrame();this.onUpdate(this);if(this.state==='recording'&&!this.canRecord())this.onAutoStop('Saved before the camera turned portrait.');};
  this.screenChanged=()=>{this.orientation();clearTimeout(this.reorientTimer);if(this.state==='ready'&&this.landscape())this.reorientTimer=setTimeout(()=>this.refreshSource().catch(()=>{}),180);};
  this.visibility=()=>{if(document.hidden&&this.state==='recording')this.onAutoStop('Saved before the page went into the background.');};
 }
 async open(){
  if(!globalThis.MediaRecorder||!this.canvas.captureStream)throw Error('In-page recording is unavailable here. Choose an existing video.');
  if(!navigator.mediaDevices?.getUserMedia)throw Error('Use the secure live website to enable recording.');
  this.state='opening';this.onUpdate(this);
  try{
   await this.attachSource();await this.ensureWideSource();if(this.released)return;
   this.canvas.width=1280;this.canvas.height=720;this.context=this.canvas.getContext('2d',{alpha:false});
   this.hud=document.createElement('canvas');this.hud.width=1280;this.hud.height=720;this.hudContext=this.hud.getContext('2d');
   this.paintHUD();this.drawFrame();
   // Idle preview is the native video element. Composite only while recording.
   this.state='ready';window.addEventListener('resize',this.orientation);screen.orientation?.addEventListener('change',this.screenChanged);this.video.addEventListener('resize',this.orientation);document.addEventListener('visibilitychange',this.visibility);this.onUpdate(this);
  }catch(e){this.release();throw e;}
 }
 async attachSource(){
  const video={facingMode:{exact:this.facingMode},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:24,max:30},aspectRatio:{ideal:16/9},resizeMode:{exact:'none'}};
  let source;try{source=await this.getMedia({video,audio:true});}catch(e){if(e.name!=='OverconstrainedError')throw e;source=await this.getMedia({video:{...video,facingMode:{ideal:this.facingMode},resizeMode:{ideal:'none'}},audio:true});}
  if(this.released){source.getTracks().forEach(t=>t.stop());return;}
  const actual=source.getVideoTracks?.()[0]?.getSettings?.()?.facingMode;if(actual&&actual!==this.facingMode){source.getTracks().forEach(t=>t.stop());throw Error((this.facingMode==='user'?'Front':'Back')+' camera is unavailable.');}this.source=source;this.video.srcObject=source;this.video.muted=true;await this.video.play();this.syncPreviewRotation();
  if(!this.video.videoWidth)await new Promise((resolve,reject)=>{const done=()=>{clearTimeout(timer);this.video.removeEventListener('loadedmetadata',done);resolve();},timer=setTimeout(()=>{this.video.removeEventListener('loadedmetadata',done);reject(Error('Camera preview could not start.'));},10000);this.video.addEventListener('loadedmetadata',done,{once:true});});
 }
 async ensureWideSource(){
  if(this.released||!this.landscape()||this.frameReady())return;
  for(let i=0;i<6&&!this.released&&this.landscape()&&!this.frameReady();i++)await this.wait(80);
  if(this.released||!this.landscape()||this.sourceLandscape())return;
  this.stopSource();await this.wait(120);if(this.released||!this.landscape())return;await this.attachSource();
  for(let i=0;i<6&&!this.released&&this.landscape()&&!this.sourceLandscape();i++)await this.wait(80);
 }
 stopSource(){this.source?.getTracks().forEach(t=>t.stop());this.source=null;this.video.srcObject=null;}
 async refreshSource(){
  if(this.released||!['ready','error'].includes(this.state))return;this.state='opening';this.frames=0;this.onUpdate(this);this.stopSource();
  try{await this.attachSource();await this.ensureWideSource();if(this.released)return;this.state='ready';this.paintHUD();this.drawFrame();this.onUpdate(this);}catch(e){if(this.released)return;this.errorMessage=e.message;this.state='error';this.stopSource();this.onUpdate(this);throw e;}
 }
 async switchCamera(facingMode){if(!['user','environment'].includes(facingMode))throw Error('Choose Front or Back.');if(!['ready','error'].includes(this.state))throw Error('Finish this take before switching cameras.');if(this.facingMode===facingMode&&this.state==='ready'){this.syncPreviewRotation();return;}this.facingMode=facingMode;this.rotation=rotationForCamera(facingMode);return this.refreshSource();}
 syncPreviewRotation(){
  const parent=this.video.parentElement;if(!parent||!this.video.style)return;const quarterTurn=this.rotation%180!==0;
  this.video.style.inset='auto';this.video.style.left='50%';this.video.style.top='50%';this.video.style.width=quarterTurn?parent.clientHeight+'px':'100%';this.video.style.height=quarterTurn?parent.clientWidth+'px':'100%';this.video.style.transform='translate(-50%,-50%) '+(this.facingMode==='user'?'scaleX(-1) ':'')+'rotate('+this.rotation+'deg)';this.video.dataset.pictureRotation=String(this.rotation);this.video.dataset.mirrored=String(this.facingMode==='user');this.video.style.filter=cameraFilter(this.filter).css;
 }
 setFilter(id){if(['recording','stopping','opening'].includes(this.state))throw Error('Choose a filter before recording.');this.filter=cameraFilter(id).id;this.syncPreviewRotation();if(this.context&&this.hudContext)this.drawFrame();this.onUpdate(this);}
 frameReady(){return this.hasVideo()&&(this.sourceLandscape()||this.rotation%180!==0);}
 paintHUD(){
  const c=this.hudContext;if(!c)return;c.clearRect(0,0,1280,720);
  const shade=c.createRadialGradient(640,360,170,640,360,720);shade.addColorStop(0,'#0000');shade.addColorStop(1,'#1a100866');c.fillStyle=shade;c.fillRect(0,0,1280,720);
  c.fillStyle='#f7f1e1';c.strokeStyle='#f7f1e1';c.lineWidth=2;c.shadowColor='#000b';c.shadowBlur=4;
  const labels=frameLabels({name:this.name,prompt:this.prompt,elapsed:this.elapsed});c.font='28px monospace';c.fillText(labels.name.toUpperCase(),48,63,850);c.font='23px monospace';c.fillText(labels.prompt,48,101,850);
  c.font='26px monospace';c.textAlign='right';c.fillText(labels.timer,1207,63);c.textAlign='left';c.fillStyle='#c94537';c.beginPath();c.arc(1226,54,6,0,Math.PI*2);c.fill();c.fillStyle='#f7f1e1';
  c.beginPath();for(const[x,y,dx,dy]of [[30,30,1,1],[1250,30,-1,1],[30,690,1,-1],[1250,690,-1,-1]]){c.moveTo(x+dx*40,y);c.lineTo(x,y);c.lineTo(x,y+dy*40);}c.stroke();
  c.font='19px monospace';c.fillText(labels.title,48,656);c.textAlign='right';c.fillText(labels.clock,1232,656);c.textAlign='left';
 }
 hasVideo(){return isVideoSource(this.video.videoWidth,this.video.videoHeight);}
 sourceLandscape(){return isLandscapeSource(this.video.videoWidth,this.video.videoHeight);}
 canRecord(){return this.landscape()&&this.frameReady();}
 drawFrame(){
  if(!this.source||!this.frameReady()||!this.context)return;
  const width=this.video.videoWidth,height=this.video.videoHeight,geometry=pictureGeometry(width,height,this.rotation),c=this.context;
  c.filter='none';c.fillStyle='#10120e';c.fillRect(0,0,1280,720);
  c.save();c.translate(640,360);if(this.facingMode==='user')c.scale(-1,1);c.rotate(geometry.radians);c.filter=cameraFilter(this.filter).css;c.drawImage(this.video,-width*geometry.scale/2,-height*geometry.scale/2,width*geometry.scale,height*geometry.scale);c.restore();
  c.filter='none';c.drawImage(this.hud,0,0);this.frames++;this.lastSize=width+'x'+height;
 }

 scheduleFrame(){
  const draw=time=>{if(this.state!=='recording')return;const delta=time-(this.lastFrame||0),interval=1000/24;if(!this.lastFrame||delta>=interval-1){this.drawFrame();this.lastFrame=time-(delta%interval);}this.scheduleFrame();};
  if(this.video.requestVideoFrameCallback)this.videoFrame=this.video.requestVideoFrameCallback(draw);else this.frame=requestAnimationFrame(draw);
 }
 start(){
  if(document.hidden)throw Error('Keep the recorder visible while recording.');
  if(this.state!=='ready'||!this.canRecord()||!this.frames)throw Error(this.landscape()?'Camera is still portrait. Turn sideways and refresh the camera.':'Turn your phone sideways before recording.');
  this.released=false;this.elapsed=0;this.started=performance.now();this.paintHUD();this.drawFrame();
  const output=this.canvas.captureStream(24);for(const track of this.source.getAudioTracks())output.addTrack(track);this.output=output;
  let last;for(const mimeType of recordingTypes(MediaRecorder)){try{this.recorder=new MediaRecorder(output,{mimeType,videoBitsPerSecond:2200000,audioBitsPerSecond:96000});break;}catch(e){last=e;}}
  if(!this.recorder)throw Error(last?.message||'This browser cannot record a supported video format.');
  this.chunks=[];this.bytes=0;this.state='recording';this.done=new Promise((resolve,reject)=>{this.resolve=resolve;this.reject=reject;});this.done.catch(()=>{});
  this.recorder.ondataavailable=e=>{if(e.data.size){this.chunks.push(e.data);this.bytes+=e.data.size;if(this.bytes>this.maxBytes*.9&&this.state==='recording')this.onAutoStop('Saved at the file-size limit.');}};
  this.recorder.onerror=e=>{clearInterval(this.timer);this.state='error';this.reject(Error(e.error?.message||'Recording interrupted. Try again.'));this.onAutoStop('Recording interrupted.');};
  this.recorder.onstop=()=>{clearInterval(this.timer);this.elapsed=Math.min(this.maxSeconds,(performance.now()-this.started)/1000);this.state='saved';const type=this.recorder.mimeType||this.chunks[0]?.type||'video/webm',file=new File(this.chunks,`memory-${new Date().toISOString().replace(/[:.]/g,'-')}.${type.includes('mp4')?'mp4':'webm'}`,{type});this.resolve({file,meta:{width:1280,height:720,duration:this.elapsed,recorded:true}});this.onUpdate(this);};
  this.recorder.start(1000);this.lastFrame=0;this.scheduleFrame();this.timer=setInterval(()=>{this.elapsed=(performance.now()-this.started)/1000;this.paintHUD();this.onUpdate(this);if(this.elapsed>=this.maxSeconds)this.onAutoStop('Your take is ready.');},250);this.onUpdate(this);
 }
 async stop(){if(this.state==='recording'){this.state='stopping';this.recorder.stop();this.onUpdate(this);}return this.done;}
 release(){this.released=true;clearTimeout(this.reorientTimer);cancelAnimationFrame(this.frame);if(this.videoFrame)this.video.cancelVideoFrameCallback?.(this.videoFrame);clearInterval(this.timer);this.source?.getTracks().forEach(t=>t.stop());this.output?.getTracks().forEach(t=>t.stop());this.source=null;this.video.srcObject=null;window.removeEventListener('resize',this.orientation);screen.orientation?.removeEventListener('change',this.screenChanged);this.video.removeEventListener('resize',this.orientation);document.removeEventListener('visibilitychange',this.visibility);}
}
