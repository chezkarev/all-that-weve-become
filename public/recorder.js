export const formatTime=seconds=>`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
export function landscapeCrop(width,height){const aspect=16/9;let sw=width,sh=height;if(width/height>aspect)sw=height*aspect;else sh=width/aspect;return{sx:(width-sw)/2,sy:(height-sh)/2,sw,sh};}
export const recordingTypes=Recorder=>['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'].filter(type=>Recorder.isTypeSupported(type));

export class MemoryRecorder{
 constructor({video,canvas,maxSeconds=120,maxBytes=100*1024**2,onUpdate=()=>{},onAutoStop=()=>{},getMedia=constraints=>navigator.mediaDevices.getUserMedia(constraints),landscape=()=>matchMedia('(orientation: landscape)').matches}){
  Object.assign(this,{video,canvas,maxSeconds,maxBytes,onUpdate,onAutoStop,getMedia,landscape});this.state='idle';this.elapsed=0;this.frames=0;
  this.orientation=()=>{this.onUpdate(this);if(this.state==='recording'&&!this.landscape())this.onAutoStop('Recording stopped. Keep your phone sideways.');};
  this.visibility=()=>{if(document.hidden&&this.state==='recording')this.onAutoStop('Recording saved before the page went into the background.');};
 }
 async open(){
  if(!globalThis.MediaRecorder||!this.canvas.captureStream)throw new Error('In-page recording is unavailable in this browser. Choose an existing video instead.');
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('Open the secure live website to enable video recording.');
  this.state='opening';this.onUpdate(this);
  try{
   this.source=await this.getMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720},aspectRatio:{ideal:16/9}},audio:true});
   this.video.srcObject=this.source;this.video.muted=true;await this.video.play();
   if(!this.video.videoWidth)await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Camera preview could not start.')),10000);this.video.addEventListener('loadedmetadata',()=>{clearTimeout(timer);resolve();},{once:true});});
   this.canvas.width=1280;this.canvas.height=720;
   const draw=()=>{if(!this.source)return;const {sx,sy,sw,sh}=landscapeCrop(this.video.videoWidth,this.video.videoHeight);if(sw>0&&sh>0){this.canvas.getContext('2d',{alpha:false}).drawImage(this.video,sx,sy,sw,sh,0,0,1280,720);this.frames++;}this.frame=requestAnimationFrame(draw);};draw();
   this.state='ready';window.addEventListener('resize',this.orientation);screen.orientation?.addEventListener('change',this.orientation);document.addEventListener('visibilitychange',this.visibility);this.onUpdate(this);
  }catch(e){this.release();throw e;}
 }
 async landscapeView(){try{if(!document.fullscreenElement)await this.canvas.closest('.camera-stage').requestFullscreen?.();await screen.orientation?.lock?.('landscape');}catch{}this.orientation();}
 start(){
  if(document.hidden)throw new Error('Keep the recorder visible while recording.');
  if(this.state!=='ready'||!this.landscape()||!this.frames)throw new Error('Turn your phone sideways before recording.');
  const output=this.canvas.captureStream(30);for(const track of this.source.getAudioTracks())output.addTrack(track);this.output=output;
  let last;for(const mimeType of recordingTypes(MediaRecorder)){try{this.recorder=new MediaRecorder(output,{mimeType,videoBitsPerSecond:3000000,audioBitsPerSecond:128000});break;}catch(e){last=e;}}
  if(!this.recorder)throw new Error(last?.message||'This browser cannot record a supported video format.');
  this.chunks=[];this.bytes=0;this.elapsed=0;this.started=performance.now();this.state='recording';
  this.done=new Promise((resolve,reject)=>{this.resolve=resolve;this.reject=reject;});
  this.done.catch(()=>{});
  this.recorder.ondataavailable=e=>{if(e.data.size){this.chunks.push(e.data);this.bytes+=e.data.size;if(this.bytes>this.maxBytes*.9&&this.state==='recording')this.onAutoStop('Clip saved at the file-size limit.');}};
  this.recorder.onerror=e=>{clearInterval(this.timer);this.state='error';this.reject(new Error(e.error?.message||'Recording was interrupted. Please try again.'));this.onUpdate(this);this.onAutoStop('Recording interrupted.');};
  this.recorder.onstop=()=>{clearInterval(this.timer);this.elapsed=Math.min(this.maxSeconds,(performance.now()-this.started)/1000);this.state='saved';const type=this.recorder.mimeType||this.chunks[0]?.type||'video/webm';const file=new File(this.chunks,`memory-${new Date().toISOString().replace(/[:.]/g,'-')}.${type.includes('mp4')?'mp4':'webm'}`,{type});this.resolve({file,meta:{width:1280,height:720,duration:this.elapsed,recorded:true}});this.onUpdate(this);};
  this.recorder.start(500);this.timer=setInterval(()=>{this.elapsed=(performance.now()-this.started)/1000;this.onUpdate(this);if(this.elapsed>=this.maxSeconds)this.onAutoStop('Your clip is ready.');},100);this.onUpdate(this);
 }
 async stop(){if(this.state==='recording'){this.state='stopping';this.recorder.stop();this.onUpdate(this);}return this.done;}
 release(){cancelAnimationFrame(this.frame);clearInterval(this.timer);this.source?.getTracks().forEach(t=>t.stop());this.output?.getVideoTracks().forEach(t=>t.stop());this.source=null;this.video.srcObject=null;window.removeEventListener('resize',this.orientation);screen.orientation?.removeEventListener('change',this.orientation);document.removeEventListener('visibilitychange',this.visibility);if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});try{screen.orientation?.unlock?.();}catch{}}
}
