import test from 'node:test';
import assert from 'node:assert/strict';
import {landscapeCrop,formatTime,recordingTypes,frameLabels,VINTAGE_FILTER} from '../public/recorder.js';
test('landscape framing crops proportionally and never stretches portrait or wide footage',()=>{for(const [w,h]of [[360,640],[1920,1080],[2560,1080],[720,1280]]){const c=landscapeCrop(w,h);assert.ok(Math.abs(c.sw/c.sh-16/9)<1e-8);assert.ok(c.sx>=0&&c.sy>=0);assert.ok(c.sx+c.sw<=w+.01&&c.sy+c.sh<=h+.01);}});
test('elapsed time uses readable minute and second indicators',()=>{assert.equal(formatTime(0),'00:00');assert.equal(formatTime(15.9),'00:15');assert.equal(formatTime(125),'02:05');});
test('recorder only chooses video containers the browser actually supports',()=>{const Recorder={isTypeSupported:type=>type==='video/webm'};assert.deepEqual(recordingTypes(Recorder),['video/webm']);});

test('camcorder labels include contributor, prompt, elapsed timer, event and Manila clock',()=>{const labels=frameLabels({name:'Pau',prompt:'Around the Table',elapsed:14,date:new Date('2026-12-09T05:16:30Z')});assert.equal(labels.name,'Pau');assert.equal(labels.prompt,'Around the Table');assert.equal(labels.timer,'00:14');assert.equal(labels.clock,'13:16:30');assert.equal(labels.title,'LEFTOVERS FRIENDSGIVING 2026');assert.match(VINTAGE_FILTER,/sepia/);});
