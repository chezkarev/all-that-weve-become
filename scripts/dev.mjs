import http from 'node:http';
import {Readable} from 'node:stream';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {localEnv} from './local-adapter.mjs';
import worker from '../worker/index.js';
import path from 'node:path';
const credentials=!process.env.LOCAL_TESTING&&existsSync('.local/credentials.json')?JSON.parse(readFileSync('.local/credentials.json','utf8')):{SESSION_SECRET:'development-only-session-key-never-deploy',ADMIN_PASSWORD:'local-organizer-only',PREMIERE_CODE:'local-premiere-only',WORKER_TOKEN:'local-worker-token'};
const {env}=localEnv(process.env.LOCAL_DATA_ROOT||'.local',credentials);
const server=http.createServer(async(req,res)=>{try{
 if(process.env.LOCAL_TESTING&&req.url==='/__test/recorder.html'){res.writeHead(200,{'Content-Type':'text/html'});res.end(readFileSync('tests/recorder-browser.html'));return;}
 if(process.env.LOCAL_TESTING&&req.url==='/__test/recorder-test.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(readFileSync('tests/recorder-browser.js'));return;}
 if(process.env.LOCAL_TESTING&&req.url==='/__test/camera-controls.html'){res.writeHead(200,{'Content-Type':'text/html'});res.end(readFileSync('tests/camera-controls.html'));return;}
 if(process.env.LOCAL_TESTING&&req.url==='/__test/camera-controls.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(readFileSync('tests/camera-controls.js'));return;}
 if(process.env.LOCAL_TESTING&&req.url?.split('?')[0]==='/__test/recorded'&&req.method==='POST'){const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>8*1024**2)throw new Error('Test recording too large.');chunks.push(chunk);}mkdirSync('.local/test-results',{recursive:true});const ext=String(req.headers['content-type']).includes('mp4')?'mp4':'webm';writeFileSync('.local/test-results/'+(new URL(req.url,'http://127.0.0.1').searchParams.get('camera')==='rear'?'rear-recording':'browser-recording')+'.'+ext,Buffer.concat(chunks));res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({saved:true,size,ext}));return;}
 const url=new URL(req.url,'http://127.0.0.1');
 if(!url.pathname.startsWith('/api/')){const name=url.pathname==='/'||!url.pathname.includes('.')?'index.html':decodeURIComponent(url.pathname).slice(1),publicRoot=path.resolve('public'),file=path.resolve(publicRoot,name);if(!file.startsWith(publicRoot+path.sep)||!existsSync(file)){res.writeHead(404);res.end('Not found');return;}const type={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',svg:'image/svg+xml',webmanifest:'application/manifest+json'}[file.split('.').pop()]||'application/octet-stream';res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','Permissions-Policy':'camera=(self), microphone=(self)'});res.end(readFileSync(file));return;}
 const request=new Request(`http://${req.headers.host}${req.url}`,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Readable.toWeb(req),duplex:'half'}:{})});const result=await worker.fetch(request,env,{});res.writeHead(result.status,Object.fromEntries(result.headers));if(result.body)Readable.fromWeb(result.body).pipe(res);else res.end();}catch(e){console.error(e.message);res.writeHead(500);res.end('Local server error');}});
server.listen(Number(process.env.PORT)||4173,'127.0.0.1',()=>console.log(`Local: http://127.0.0.1:${server.address().port}`));
