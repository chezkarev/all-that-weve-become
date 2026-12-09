import test from 'node:test';
import assert from 'node:assert/strict';
import {landscapeFit,isLandscapeSource,MemoryRecorder,formatTime,recordingTypes,frameLabels,VINTAGE_FILTER} from '../public/recorder.js';
test('landscape framing preserves the entire source without cropping or stretching',()=>{for(const [w,h]of [[1920,1080],[2560,1080],[1280,960],[640,480]]){const f=landscapeFit(w,h);assert.ok(Math.abs(f.dw/f.dh-w/h)<1e-8);assert.ok(f.dx>=0&&f.dy>=0);assert.ok(f.dx+f.dw<=1280.01&&f.dy+f.dh<=720.01);assert.ok(Math.abs(f.dw-1280)<.01||Math.abs(f.dh-720)<.01);}});

test('a wide viewport cannot disguise a portrait camera feed',()=>{assert.equal(isLandscapeSource(720,1280),false);assert.equal(isLandscapeSource(1280,720),true);const video={videoWidth:720,videoHeight:1280},r=new MemoryRecorder({video,canvas:{},landscape:()=>true});assert.equal(r.canRecord(),false);video.videoWidth=1280;video.videoHeight=720;assert.equal(r.canRecord(),true);});

test('elapsed time uses readable minute and second indicators',()=>{assert.equal(formatTime(0),'00:00');assert.equal(formatTime(15.9),'00:15');assert.equal(formatTime(125),'02:05');});
test('recorder only chooses video containers the browser actually supports',()=>{const Recorder={isTypeSupported:type=>type==='video/webm'};assert.deepEqual(recordingTypes(Recorder),['video/webm']);});

test('camcorder labels include contributor, prompt, elapsed timer, event and Manila clock',()=>{const labels=frameLabels({name:'Pau',prompt:'Around the Table',elapsed:14,date:new Date('2026-12-09T05:16:30Z')});assert.equal(labels.name,'Pau');assert.equal(labels.prompt,'Around the Table');assert.equal(labels.timer,'00:14');assert.equal(labels.clock,'13:16:30');assert.equal(labels.title,'LEFTOVERS FRIENDSGIVING 2026');assert.match(VINTAGE_FILTER,/sepia/);});


test('fullscreen uses actual viewport dimensions instead of faking sensor rotation',async()=>{const {landscapeViewport}=await import('../public/camera-viewport.js');assert.deepEqual(landscapeViewport(390,844),{width:390,height:844,rotated:false});assert.deepEqual(landscapeViewport(844,390),{width:844,height:390,rotated:false});});
test('automatic landscape requests native locking and handles unsupported phones',async()=>{const {requestLandscape}=await import('../public/camera-viewport.js');let requested;assert.equal(await requestLandscape({lock:async mode=>{requested=mode;}}),true);assert.equal(requested,'landscape');assert.equal(await requestLandscape({lock:async()=>{throw Error('Unsupported');}}),false);assert.equal(await requestLandscape({}),false);});


test('camera startup waits for the real landscape viewport',async()=>{const {waitForLandscape}=await import('../public/camera-viewport.js');let turns=0;assert.equal(await waitForLandscape(()=>turns>=3,{wait:async()=>{turns++;}}),true);assert.equal(turns,3);assert.equal(await waitForLandscape(()=>false,{wait:async()=>{},attempts:2}),false);});
test('Android portrait stream is stopped and reacquired when constraints cannot fix it',async()=>{let stopped=0,applied=0,opened=0;const video={videoWidth:720,videoHeight:1280,play:async()=>{video.videoWidth=1280;video.videoHeight=720;}},r=new MemoryRecorder({video,canvas:{},landscape:()=>true,wait:async()=>{},getMedia:async constraints=>{opened++;assert.equal(constraints.video.resizeMode,undefined);return{getTracks:()=>[]};}});r.source={getVideoTracks:()=>[{applyConstraints:async()=>{applied++;}}],getTracks:()=>[{stop:()=>{stopped++;}}]};await r.repairLandscape();assert.equal(applied,1);assert.equal(stopped,1);assert.equal(opened,1);assert.equal(r.canRecord(),true);});
test('camera recovery does not reopen a released stream',async()=>{let opened=0;const r=new MemoryRecorder({video:{videoWidth:720,videoHeight:1280},canvas:{},landscape:()=>true,getMedia:async()=>{opened++;},wait:async()=>{r.released=true;}});await r.repairLandscape();assert.equal(opened,0);});
