import http from 'node:http';
import {Readable} from 'node:stream';
import {readFileSync,existsSync} from 'node:fs';
import {localEnv} from './local-adapter.mjs';
import worker from '../dist/server/index.js';
const credentials=!process.env.LOCAL_TESTING&&existsSync('.local/credentials.json')?JSON.parse(readFileSync('.local/credentials.json','utf8')):{SESSION_SECRET:'development-only-session-key-never-deploy',ADMIN_PASSWORD:'local-organizer-only',GUEST_CODE:'local-gathering',WORKER_TOKEN:'local-worker-token'};
const {env}=localEnv(process.env.LOCAL_DATA_ROOT||'.local',credentials);
const server=http.createServer(async(req,res)=>{try{const request=new Request(`http://${req.headers.host}${req.url}`,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Readable.toWeb(req),duplex:'half'}:{})});const result=await worker.fetch(request,env,{});res.writeHead(result.status,Object.fromEntries(result.headers));if(result.body)Readable.fromWeb(result.body).pipe(res);else res.end();}catch(e){console.error(e.message);res.writeHead(500);res.end('Local server error');}});
server.listen(Number(process.env.PORT)||4173,'127.0.0.1',()=>console.log(`Local: http://127.0.0.1:${server.address().port}`));
