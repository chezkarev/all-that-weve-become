import test from 'node:test';
import assert from 'node:assert/strict';
import {CameraViewport} from '../public/camera-viewport.js';
test('fullscreen waits for native landscape lock before camera startup and unlocks on exit',async()=>{
 const originals=new Map(['window','document','screen','matchMedia'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const events={addEventListener(){},removeEventListener(){}},classes={toggle(){}},element={classList:classes,style:{setProperty(){}},dataset:{}},button={setAttribute(){}};
 let releaseLock,wide=false,unlocks=0,entered=false;
 const lock=new Promise(resolve=>{releaseLock=resolve;});
 const document={...events,body:{classList:classes},fullscreenElement:null,exitFullscreen:async()=>{document.fullscreenElement=null;}};
 const shell={contains:()=>false,requestFullscreen:async()=>{document.fullscreenElement=shell;}};document.documentElement=shell;element.parentElement={requestFullscreen:()=>{throw Error('Do not fullscreen only the camera shell');}};
 const window={...events,innerWidth:390,innerHeight:844};
 const screen={orientation:{...events,lock:async mode=>{assert.equal(mode,'landscape');await lock;wide=true;window.innerWidth=844;window.innerHeight=390;},unlock(){unlocks++;}}};
 for(const [key,value]of Object.entries({window,document,screen,matchMedia:()=>({matches:wide})}))Object.defineProperty(globalThis,key,{value,configurable:true});
 let view;
 try{view=new CameraViewport(element,button);const opening=view.enter().then(()=>{entered=true;});await Promise.resolve();await Promise.resolve();assert.equal(entered,false);assert.equal(view.landscape(),false);releaseLock();await opening;assert.equal(view.landscape(),true);assert.equal(view.orientationLocked,true);assert.equal(document.fullscreenElement,document.documentElement);await view.exit();assert.equal(unlocks,1);assert.equal(document.fullscreenElement,null);}
 finally{await view?.destroy();for(const[key,descriptor]of originals){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}}
});
