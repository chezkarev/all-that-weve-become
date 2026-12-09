// Request permission once without retaining a camera or microphone stream.
export class CameraPermission{
 constructor(getMedia=constraints=>navigator.mediaDevices.getUserMedia(constraints)){this.getMedia=getMedia;this.state='idle';}
 request({retry=false}={}){
  if(this.pending)return this.pending;if(this.state==='granted'&&!retry)return Promise.resolve();if(this.state==='denied'&&!retry)return Promise.reject(this.error);
  this.state='requesting';this.pending=Promise.resolve().then(async()=>{let stream;try{stream=await this.getMedia({video:true,audio:true});this.state='granted';}catch(e){this.state='denied';this.error=e;throw e;}finally{stream?.getTracks().forEach(track=>track.stop());this.pending=null;}});return this.pending;
 }
}
export const cameraPermission=new CameraPermission();
export function mountCameraPermission(root,permission=cameraPermission){
 if(!root)return;root.innerHTML='<button type="button" class="button small" id="enable-camera">Allow camera</button><span role="status" id="camera-permission-status"></span>';
 const button=root.querySelector('button'),status=root.querySelector('[role=status]');
 const request=async retry=>{button.disabled=true;status.textContent='Allow camera and microphone.';try{await permission.request({retry});status.textContent='Camera ready';button.hidden=true;}catch(e){status.textContent=e.name==='NotAllowedError'?'Camera blocked. Allow it in your browser settings.':'Camera unavailable. You can still choose a video.';button.hidden=false;button.textContent='Try camera again';}finally{button.disabled=false;}};
 button.addEventListener('click',()=>request(true));request(false);
}
