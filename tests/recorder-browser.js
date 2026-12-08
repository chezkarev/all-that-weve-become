import {MemoryRecorder,formatTime} from '/recorder.js';
const output=document.querySelector('#result'),button=document.querySelector('#run');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function assert(value,message){if(!value)throw new Error(message);output.textContent+='PASS '+message+'\n';}
let contexts=[];
async function fakeCamera(){const canvas=document.createElement('canvas');canvas.width=360;canvas.height=640;const ctx=canvas.getContext('2d');const stream=canvas.captureStream(30),track=stream.getVideoTracks()[0];let t=0;const draw=()=>{if(track.readyState==='ended')return;ctx.fillStyle='#a4ac91';ctx.fillRect(0,0,360,640);ctx.fillStyle='#a45d40';ctx.fillRect((t++*5)%300,140,60,60);requestAnimationFrame(draw);};draw();const Audio=window.AudioContext||window.webkitAudioContext,audio=new Audio();contexts.push(audio);await audio.resume();const dest=audio.createMediaStreamDestination(),tone=audio.createOscillator(),gain=audio.createGain();tone.frequency.value=440;gain.gain.value=.08;tone.connect(gain).connect(dest);tone.start();dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));return stream;}
button.addEventListener('click',async()=>{button.disabled=true;output.textContent='';let recorder;try{
 let horizontal=false,autoStop=false;
 recorder=new MemoryRecorder({video:document.querySelector('#source'),canvas:document.querySelector('#frame'),getMedia:fakeCamera,landscape:()=>horizontal,maxSeconds:5,onAutoStop:()=>{autoStop=true;recorder.stop();}});
 await recorder.open();let blocked=false;try{recorder.start();}catch{blocked=true;}assert(blocked,'Portrait recording is blocked.');
 horizontal=true;recorder.start();await sleep(1400);assert(recorder.elapsed>=1,'Elapsed recording timer advances.');assert(recorder.frames>5,'Preview receives live video frames.');
 horizontal=false;recorder.orientation();const clip=await recorder.done;assert(autoStop,'Rotation stops recording safely.');assert(clip.file.size>500,'A real video file was recorded.');assert(clip.meta.width===1280&&clip.meta.height===720,'Recorded output frame is 16:9.');assert(formatTime(clip.meta.duration)==='00:01','Recorded clip includes its duration.');const source=recorder.source;recorder.release();assert(source.getTracks().every(t=>t.readyState==='ended'),'Camera and audio tracks are released.');
 const saved=await fetch('/__test/recorded',{method:'POST',headers:{'Content-Type':clip.file.type},body:clip.file});assert(saved.ok,'Synthetic browser recording saved for FFmpeg verification.');
 const denied=new MemoryRecorder({video:document.querySelector('#source'),canvas:document.querySelector('#frame'),getMedia:()=>Promise.reject(new DOMException('Permission denied','NotAllowedError')),landscape:()=>true});let rejected=false;try{await denied.open();}catch(e){rejected=e.name==='NotAllowedError';}assert(rejected,'Denied device permission is handled without opening a camera.');
 output.textContent+='ALL RECORDER TESTS PASSED\n';
 }catch(e){output.textContent+='FAIL '+e.message+'\n';}finally{recorder?.release();await Promise.all(contexts.map(c=>c.close()));contexts=[];button.disabled=false;}});
