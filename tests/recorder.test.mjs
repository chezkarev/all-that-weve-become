import test from 'node:test';
import assert from 'node:assert/strict';
import {landscapeCrop,formatTime,recordingTypes} from '../public/recorder.js';
test('landscape framing crops proportionally and never stretches portrait or wide footage',()=>{for(const [w,h]of [[360,640],[1920,1080],[2560,1080],[720,1280]]){const c=landscapeCrop(w,h);assert.ok(Math.abs(c.sw/c.sh-16/9)<1e-8);assert.ok(c.sx>=0&&c.sy>=0);assert.ok(c.sx+c.sw<=w+.01&&c.sy+c.sh<=h+.01);}});
test('elapsed time uses readable minute and second indicators',()=>{assert.equal(formatTime(0),'00:00');assert.equal(formatTime(15.9),'00:15');assert.equal(formatTime(125),'02:05');});
test('recorder only chooses video containers the browser actually supports',()=>{const Recorder={isTypeSupported:type=>type==='video/webm'};assert.deepEqual(recordingTypes(Recorder),['video/webm']);});
