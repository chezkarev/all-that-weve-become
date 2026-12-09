import { DatabaseSync } from 'node:sqlite';
import {mkdirSync,readFileSync,writeFileSync,existsSync,rmSync,statSync,createReadStream} from 'node:fs';
import {Readable} from 'node:stream';
import path from 'node:path';
import {randomUUID} from 'node:crypto';

export function localEnv(root,credentials={}){
 mkdirSync(root,{recursive:true});
 const sqlite=new DatabaseSync(path.join(root,'data.sqlite'));
 sqlite.exec('PRAGMA journal_mode=WAL');
 if(!sqlite.prepare("SELECT name FROM sqlite_master WHERE name='settings'").get())sqlite.exec(readFileSync('drizzle/0000_memory_capsule.sql','utf8'));
 sqlite.exec(readFileSync('drizzle/0001_current_takes.sql','utf8'));
 const DB={prepare(sql){return{bind(...args){const stmt=sqlite.prepare(sql);return{async first(){return stmt.get(...args)||null;},async all(){return{results:stmt.all(...args)};},async run(){return stmt.run(...args);},_run(){return stmt.run(...args);}};}};},async batch(statements){sqlite.exec('BEGIN IMMEDIATE');try{const r=statements.map(x=>x._run());sqlite.exec('COMMIT');return r;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
 const mediaRoot=path.join(root,'media'),uploadRoot=path.join(root,'multipart');mkdirSync(mediaRoot,{recursive:true});mkdirSync(uploadRoot,{recursive:true});
 const safe=(base,key)=>{if(key.includes('..')||key.startsWith('/')||key.includes('\\'))throw new Error('Unsafe key');return path.join(base,key);};
 const consume=async data=>{if(data instanceof ReadableStream)return Buffer.from(await new Response(data).arrayBuffer());if(typeof data==='string')return Buffer.from(data);return Buffer.from(data);};
 const BUCKET={async put(key,data,options={}){const dst=safe(mediaRoot,key);mkdirSync(path.dirname(dst),{recursive:true});writeFileSync(dst,await consume(data));writeFileSync(dst+'.meta',JSON.stringify(options));},async head(key){const dst=safe(mediaRoot,key);return existsSync(dst)?{size:statSync(dst).size}:null;},async get(key,options={}){const dst=safe(mediaRoot,key);if(!existsSync(dst))return null;const size=statSync(dst).size,meta=JSON.parse(readFileSync(dst+'.meta','utf8'));const rangeHeader=options.range?.get?.('range');let range=null;if(rangeHeader){const m=rangeHeader.match(/^bytes=(\d+)-(\d*)$/);if(m){const offset=Number(m[1]),end=m[2]?Math.min(Number(m[2]),size-1):size-1;range={offset,length:end-offset+1};}}return{size,range,httpEtag:'"local"',body:Readable.toWeb(createReadStream(dst,range?{start:range.offset,end:range.offset+range.length-1}:{})),writeHttpMetadata(h){h.set('Content-Type',meta.httpMetadata?.contentType||'application/octet-stream');}};},async delete(key){const dst=safe(mediaRoot,key);rmSync(dst,{force:true});rmSync(dst+'.meta',{force:true});},async createMultipartUpload(key,options={}){const uploadId=randomUUID();const folder=safe(uploadRoot,uploadId);mkdirSync(folder);writeFileSync(path.join(folder,'info.json'),JSON.stringify({key,options}));return{uploadId};},resumeMultipartUpload(key,uploadId){const folder=safe(uploadRoot,uploadId);const info=()=>{const x=JSON.parse(readFileSync(path.join(folder,'info.json'),'utf8'));if(x.key!==key)throw new Error('Multipart key mismatch');return x;};return{async uploadPart(n,data){info();writeFileSync(path.join(folder,String(n)),await consume(data));return{partNumber:n,etag:'local-'+n};},async complete(parts){const x=info();const chunks=parts.map(p=>readFileSync(path.join(folder,String(p.partNumber))));await BUCKET.put(key,Buffer.concat(chunks),x.options);rmSync(folder,{recursive:true,force:true});},async abort(){info();rmSync(folder,{recursive:true,force:true});}};}};
 return{env:{DB,BUCKET,...credentials},close:()=>sqlite.close(),sqlite};
}
