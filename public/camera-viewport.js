// Keep the complete recorder, including its controls, in view. A page-sized
// fallback works on browsers that do not fullscreen arbitrary elements.
export class CameraViewport{
 constructor(element,button,{onExit=()=>{}}={}){
  Object.assign(this,{element,button,onExit});this.expanded=false;
  this.changed=()=>{const fullscreen=document.fullscreenElement||document.webkitFullscreenElement;if(this.mode==='native'&&(!fullscreen||(fullscreen!==this.element&&!this.element.contains(fullscreen))))this.exit();};
  document.addEventListener('fullscreenchange',this.changed);document.addEventListener('webkitfullscreenchange',this.changed);
 }
 sync(){this.element.classList.toggle('is-expanded',this.expanded);document.body.classList.toggle('camera-mode',this.expanded);this.element.dataset.viewport=this.mode||'inline';this.button.textContent=this.expanded?'Exit full screen':'Full screen';this.button.setAttribute('aria-label',this.expanded?'Exit full screen camera':'Full screen camera');this.button.setAttribute('aria-pressed',String(this.expanded));}
 async enter(){
  if(this.expanded)return;this.expanded=true;this.mode='page';this.sync();
  try{
   if(this.element.requestFullscreen)await this.element.requestFullscreen({navigationUI:'hide'});
   else if(this.element.webkitRequestFullscreen)await this.element.webkitRequestFullscreen();
   if(document.fullscreenElement===this.element||document.webkitFullscreenElement===this.element)this.mode='native';
  }catch{/* The page-sized camera remains usable when native fullscreen is unavailable. */}
  if(this.expanded)this.sync();else if(document.fullscreenElement===this.element||document.webkitFullscreenElement===this.element)await this.exit(false);
 }
 async exit(notify=true){
  const wasExpanded=this.expanded;this.expanded=false;this.mode=null;this.sync();
  if(document.fullscreenElement===this.element||document.webkitFullscreenElement===this.element)try{await(document.exitFullscreen?.()||document.webkitExitFullscreen?.());}catch{}
  if(wasExpanded&&notify)this.onExit();
 }
 toggle(){return this.expanded?this.exit():this.enter();}
 destroy(){document.removeEventListener('fullscreenchange',this.changed);document.removeEventListener('webkitfullscreenchange',this.changed);return this.exit(false);}
}
