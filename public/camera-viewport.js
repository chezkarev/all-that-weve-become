// Rotate the camera display when the browser keeps a portrait viewport. Media pixels stay unchanged.
export function landscapeViewport(width,height){return{width:Math.max(width,height),height:Math.min(width,height),rotated:height>width};}
export async function requestLandscape(orientation){try{if(!orientation?.lock)return false;await orientation.lock('landscape');return true;}catch{return false;}}
export async function waitForLandscape(ready,{wait=ms=>new Promise(r=>setTimeout(r,ms)),attempts=24}={}){for(let i=0;i<attempts;i++){if(ready())return true;await wait(50);}return ready();}
export class CameraViewport{
 constructor(element,button,{onExit=()=>{},onChange=()=>{}}={}){
  Object.assign(this,{element,button,onExit,onChange});this.fullscreenTarget=element.parentElement;this.expanded=false;
  this.changed=()=>{const fullscreen=document.fullscreenElement||document.webkitFullscreenElement;if(this.mode==='native'&&(!fullscreen||(fullscreen!==this.fullscreenTarget&&!this.fullscreenTarget.contains(fullscreen))))this.exit();};
  this.resized=()=>this.sync();
  document.addEventListener('fullscreenchange',this.changed);document.addEventListener('webkitfullscreenchange',this.changed);
  window.addEventListener('resize',this.resized);window.visualViewport?.addEventListener('resize',this.resized);screen.orientation?.addEventListener('change',this.resized);
 }
 landscape(){return this.expanded||matchMedia('(orientation: landscape)').matches;}
 sync(){
  const view=landscapeViewport(window.visualViewport?.width||window.innerWidth,window.visualViewport?.height||window.innerHeight);
  this.element.classList.toggle('is-expanded',this.expanded);this.element.classList.toggle('is-rotated',this.expanded&&view.rotated);document.body.classList.toggle('camera-mode',this.expanded);
  this.element.style.setProperty('--camera-width',view.width+'px');this.element.style.setProperty('--camera-height',view.height+'px');
  this.element.dataset.viewport=this.mode||'inline';this.button.textContent=this.expanded?'Exit full screen':'Full screen';this.button.setAttribute('aria-label',this.expanded?'Exit full screen camera':'Full screen camera');this.button.setAttribute('aria-pressed',String(this.expanded));this.onChange();
 }
 enter(){if(this.expanded)return this.entering||Promise.resolve();this.expanded=true;this.mode='page';this.sync();this.entering=this.expand().finally(()=>{this.entering=null;});return this.entering;}
 async expand(){
  try{
   if(this.fullscreenTarget.requestFullscreen)await this.fullscreenTarget.requestFullscreen({navigationUI:'hide'});
   else if(this.fullscreenTarget.webkitRequestFullscreen)await this.fullscreenTarget.webkitRequestFullscreen();
   if(document.fullscreenElement===this.fullscreenTarget||document.webkitFullscreenElement===this.fullscreenTarget)this.mode='native';
  }catch{/* Keep a page-sized view if the browser denies native fullscreen. */}
  if(!this.expanded){await this.exit(false);return;}
  let timeout;
  const locking=requestLandscape(screen.orientation).then(locked=>{if(locked){if(this.expanded)this.orientationLocked=true;else screen.orientation?.unlock?.();}return locked;});
  await Promise.race([locking,new Promise(resolve=>{timeout=setTimeout(resolve,1800);})]);clearTimeout(timeout);
  if(this.expanded){await waitForLandscape(()=>!this.expanded||matchMedia('(orientation: landscape)').matches);this.sync();}
 }
 async exit(notify=true){
  const wasExpanded=this.expanded;this.expanded=false;this.mode=null;if(this.orientationLocked){screen.orientation?.unlock?.();this.orientationLocked=false;}this.sync();
  if(document.fullscreenElement===this.fullscreenTarget||document.webkitFullscreenElement===this.fullscreenTarget)try{await(document.exitFullscreen?.()||document.webkitExitFullscreen?.());}catch{}
  if(wasExpanded&&notify)this.onExit();
 }
 toggle(){return this.expanded?this.exit():this.enter();}
 destroy(){document.removeEventListener('fullscreenchange',this.changed);document.removeEventListener('webkitfullscreenchange',this.changed);window.removeEventListener('resize',this.resized);window.visualViewport?.removeEventListener('resize',this.resized);screen.orientation?.removeEventListener('change',this.resized);return this.exit(false);}
}
