import test from 'node:test';
import assert from 'node:assert/strict';
import {landscapeFit,isLandscapeSource,MemoryRecorder,formatTime,recordingTypes,frameLabels,VINTAGE_FILTER} from '../public/recorder.js';
test('landscape framing preserves the entire source without cropping or stretching',()=>{for(const [w,h]of [[1920,1080],[2560,1080],[1280,960],[640,480]]){const f=landscapeFit(w,h);assert.ok(Math.abs(f.dw/f.dh-w/h)<1e-8);assert.ok(f.dx>=0&&f.dy>=0);assert.ok(f.dx+f.dw<=1280.01&&f.dy+f.dh<=720.01);assert.ok(Math.abs(f.dw-1280)<.01||Math.abs(f.dh-720)<.01);}});

test('a wide viewport cannot disguise a portrait camera feed',()=>{assert.equal(isLandscapeSource(720,1280),false);assert.equal(isLandscapeSource(1280,720),true);const video={videoWidth:720,videoHeight:1280},r=new MemoryRecorder({video,canvas:{},landscape:()=>true});assert.equal(r.canRecord(),false);video.videoWidth=1280;video.videoHeight=720;assert.equal(r.canRecord(),true);});

test('elapsed time uses readable minute and second indicators',()=>{assert.equal(formatTime(0),'00:00');assert.equal(formatTime(15.9),'00:15');assert.equal(formatTime(125),'02:05');});
test('recorder only chooses video containers the browser actually supports',()=>{const Recorder={isTypeSupported:type=>type==='video/webm'};assert.deepEqual(recordingTypes(Recorder),['video/webm']);});

test('camcorder labels include contributor, prompt, elapsed timer, event and Manila clock',()=>{const labels=frameLabels({name:'Pau',prompt:'Around the Table',elapsed:14,date:new Date('2026-12-09T05:16:30Z')});assert.equal(labels.name,'Pau');assert.equal(labels.prompt,'Around the Table');assert.equal(labels.timer,'00:14');assert.equal(labels.clock,'13:16:30');assert.equal(labels.title,'LEFTOVERS FRIENDSGIVING 2026');assert.match(VINTAGE_FILTER,/sepia/);});


test('fullscreen landscape geometry swaps portrait viewports and preserves wide ones',async()=>{const {landscapeViewport}=await import('../public/camera-viewport.js');assert.deepEqual(landscapeViewport(390,844),{width:844,height:390,rotated:true});assert.deepEqual(landscapeViewport(844,390),{width:844,height:390,rotated:false});});
test('automatic landscape requests native locking and handles unsupported phones',async()=>{const {requestLandscape}=await import('../public/camera-viewport.js');let requested;assert.equal(await requestLandscape({lock:async mode=>{requested=mode;}}),true);assert.equal(requested,'landscape');assert.equal(await requestLandscape({lock:async()=>{throw Error('Unsupported');}}),false);assert.equal(await requestLandscape({}),false);});
