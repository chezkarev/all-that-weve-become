export const formatTime=seconds=>`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
export const isLandscapeSource=(width,height)=>Number.isFinite(width)&&Number.isFinite(height)&&width>height&&height>0;
export function landscapeFit(width,height){const scale=Math.min(1280/width,720/height),dw=width*scale,dh=height*scale;return{dx:(1280-dw)/2,dy:(720-dh)/2,dw,dh};}
export const recordingTypes=Recorder=>['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'].filter(type=>Recorder.isTypeSupported(type));
export const VINTAGE_FILTER='sepia(0.24) saturate(0.72) contrast(0.94) brightness(1.06)';
export function frameLabels({name,prompt,elapsed=0,date=new Date()}){return{name,prompt,timer:formatTime(elapsed),clock:new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZone:'Asia/Manila'}).format(date),title:'LEFTOVERS FRIENDSGIVING 2026'};}

export class MemoryRecorder{
 constructor({video,canvas,name='',prompt='',maxSeconds=120,maxBytes=100*1024**2,onUpdate=()=>{},onAutoStop=()=>{},getMedia=constraints=>navigator.mediaDevices.getUserMedia(constraints),landscape=()=>matchMedia('(orientation: landscape)').matches}){
  Object.assign(this,{video,canvas,name,prompt,maxSeconds,maxBytes,onUpdate,onAutoStop,getMedia,landscape});this.state='idle';this.elapsed=0;this.frames=0;
  this.orientation=()=>{if(this.state==='ready'&&this.sourceLandscape()&&this.lastSize!==this.video.videoWidth+'x'+this.video.videoHeight)this.drawFrame();this.onUpdate(this);if(this.state==='recording'&&!this.canRecord())this.onAutoStop('Saved before the camera turned portrait.');};
  this.visibility=()=>{if(document.hidden&&this.state==='recording')this.onAutoStop('Saved before the page went into the background.');};
 }
 async open(){
  if(!globalThis.MediaRecorder||!this.canvas.captureStream)throw Error('In-page recording is unavailable here. Choose an existing video.');
  if(!navigator.mediaDevices?.getUserMedia)throw Error('Use the secure live website to enable recording.');
  this.state='opening';this.onUpdate(this);
  try{
   this.source=await this.getMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720},aspectRatio:{ideal:16/9},resizeMode:{ideal:'none'},frameRate:{ideal:24,max:30}},audio:true});
   if(this.released){this.source.getTracks().forEach(t=>t.stop());this.source=null;return;}
   this.video.srcObject=this.source;this.video.muted=true;await this.video.play();
   if(!this.video.videoWidth)await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Camera preview could not start.')),10000);this.video.addEventListener('loadedmetadata',()=>{clearTimeout(timer);resolve();},{once:true});});
   if(this.released)return;
   this.canvas.width=1280;this.canvas.height=720;this.context=this.canvas.getContext('2d',{alpha:false});
   this.hud=document.createElement('canvas');this.hud.width=1280;this.hud.height=720;this.hudContext=this.hud.getContext('2d');
   this.paintHUD();this.drawFrame();
   // Idle preview is the native video element. Composite only while recording.
   this.state='ready';window.addEventListener('resize',this.orientation);screen.orientation?.addEventListener('change',this.orientation);this.video.addEventListener('resize',this.orientation);document.addEventListener('visibilitychange',this.visibility);this.onUpdate(this);
  }catch(e){this.release();throw e;}
 }
 paintHUD(){
  const c=this.hudContext;if(!c)return;c.clearRect(0,0,1280,720);
  const shade=c.createRadialGradient(640,360,170,640,360,720);shade.addColorStop(0,'#0000');shade.addColorStop(1,'#1a100866');c.fillStyle=shade;c.fillRect(0,0,1280,720);
  c.fillStyle='#f7f1e1';c.strokeStyle='#f7f1e1';c.lineWidth=2;c.shadowColor='#000b';c.shadowBlur=4;c.font='24px monospace';c.fillText('HD',48,61);c.font='17px monospace';c.fillText('720 · 24 fps',48,86);c.font='20px monospace';c.fillText('16:9  VINTAGE',265,61);
  const labels=frameLabels({name:this.name,prompt:this.prompt,elapsed:this.elapsed});c.font='26px monospace';c.fillText(labels.timer,815,61);c.fillStyle='#c94537';c.beginPath();c.arc(1110,53,6,0,Math.PI*2);c.fill();c.fillStyle='#f7f1e1';c.fillText('REC',1130,62);
  c.beginPath();for(const[x,y,dx,dy]of [[30,30,1,1],[1250,30,-1,1],[30,690,1,-1],[1250,690,-1,-1]]){c.moveTo(x+dx*40,y);c.lineTo(x,y);c.lineTo(x,y+dy*40);}c.moveTo(622,360);c.lineTo(658,360);c.moveTo(640,342);c.lineTo(640,378);c.stroke();
  c.font='26px monospace';c.fillText(labels.name.toUpperCase(),48,526);c.font='23px monospace';c.fillText(labels.prompt,48,563,1080);c.font='19px monospace';c.fillText('LEFTOVERS FRIENDSGIVING 2026',48,656);c.textAlign='right';c.fillText(labels.clock,1232,656);c.textAlign='left';
 }
 sourceLandscape(){return isLandscapeSource(this.video.videoWidth,this.video.videoHeight);}
 canRecord(){return this.landscape()&&this.sourceLandscape();}
 drawFrame(){if(!this.source||!this.sourceLandscape()||!this.context)return;const{dx,dy,dw,dh}=landscapeFit(this.video.videoWidth,this.video.videoHeight),c=this.context;c.filter='none';c.fillStyle='#10120e';c.fillRect(0,0,1280,720);c.filter=VINTAGE_FILTER;c.drawImage(this.video,0,0,this.video.videoWidth,this.video.videoHeight,dx,dy,dw,dh);c.filter='none';c.fillStyle='rgba(154,111,61,.055)';c.fillRect(0,0,1280,720);c.drawImage(this.hud,0,0);this.frames++;this.lastSize=this.video.videoWidth+'x'+this.video.videoHeight;}
 scheduleFrame(){
  const draw=time=>{if(this.state!=='recording')return;const delta=time-(this.lastFrame||0),interval=1000/24;if(!this.lastFrame||delta>=interval-1){this.drawFrame();this.lastFrame=time-(delta%interval);}this.scheduleFrame();};
  if(this.video.requestVideoFrameCallback)this.videoFrame=this.video.requestVideoFrameCallback(draw);else this.frame=requestAnimationFrame(draw);
 }
 start(){
  if(document.hidden)throw Error('Keep the recorder visible while recording.');
  if(this.state!=='ready'||!this.canRecord()||!this.frames)throw Error(this.landscape()?'The camera feed is still portrait. Rotate your phone, then refresh the camera.':'Turn your phone sideways before recording.');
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
 release(){this.released=true;cancelAnimationFrame(this.frame);if(this.videoFrame)this.video.cancelVideoFrameCallback?.(this.videoFrame);clearInterval(this.timer);this.source?.getTracks().forEach(t=>t.stop());this.output?.getTracks().forEach(t=>t.stop());this.source=null;this.video.srcObject=null;window.removeEventListener('resize',this.orientation);screen.orientation?.removeEventListener('change',this.orientation);this.video.removeEventListener('resize',this.orientation);document.removeEventListener('visibilitychange',this.visibility);}
}
