// Invoke getUserMedia during the user's tap; close every permission-check stream.
export class CameraPermission{
 constructor(getMedia=constraints=>navigator.mediaDevices.getUserMedia(constraints)){this.getMedia=getMedia;this.state='idle';this.version=0;}
 request({retry=false}={}){
  if(this.pending&&!retry)return this.pending;if(this.state==='granted'&&!retry)return Promise.resolve();if(this.state==='denied'&&!retry)return Promise.reject(this.error);
  const version=++this.version;this.state='requesting';let result;
  try{result=this.getMedia({video:true,audio:true});}catch(e){result=Promise.reject(e);}
  const pending=Promise.resolve(result).then(stream=>{stream.getTracks().forEach(track=>track.stop());if(version===this.version)this.state='granted';},e=>{if(version===this.version){this.state='denied';this.error=e;}throw e;}).finally(()=>{if(version===this.version)this.pending=null;});this.pending=pending;return pending;
 }
}
export const cameraPermission=new CameraPermission();
export function requestCameraFromGesture(permission=cameraPermission){const request=permission.request({retry:permission.state==='denied'||permission.state==='requesting'});request.catch(()=>{});return request;}
export function mountCameraPermission(root,permission=cameraPermission){
 if(!root)return;root.innerHTML='<button type="button" class="button small" id="enable-camera">Allow camera</button><span role="status" id="camera-permission-status"></span>';
 const button=root.querySelector('button'),status=root.querySelector('[role=status]');let version=0,lastTap=0;
 const request=async retry=>{const current=++version,nativeRequest=permission.request({retry});button.disabled=false;status.textContent='Check the camera prompt in your browser.';try{await nativeRequest;if(current!==version)return;status.textContent='Camera and microphone allowed';button.hidden=true;}catch(e){if(current!==version)return;status.textContent=e.name==='NotAllowedError'?'Camera blocked. Allow it in your browser’s site settings.':'Camera unavailable. You can still choose a video.';button.hidden=false;button.textContent='Allow camera';}};
 button.addEventListener('click',()=>{if(Date.now()-lastTap<750)return;lastTap=Date.now();request(true);});request(false);
}
