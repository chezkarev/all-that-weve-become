import {readFileSync,writeFileSync,mkdirSync,cpSync,readdirSync} from 'node:fs';
import path from 'node:path';
const assets={};
for(const name of readdirSync('public')) {
 const bytes=readFileSync(path.join('public',name));
 const type={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',png:'image/png',svg:'image/svg+xml',webmanifest:'application/manifest+json'}[name.split('.').pop()]||'application/octet-stream';
 assets['/'+name]={body:bytes.toString('base64'),type};
}
const source=readFileSync('worker/index.js','utf8').replace('/* ASSET_MAP */',`const ASSETS = ${JSON.stringify(assets)};`);
mkdirSync('dist/server',{recursive:true}); mkdirSync('dist/.openai',{recursive:true});
writeFileSync('dist/server/index.js',source);
cpSync('.openai/hosting.json','dist/.openai/hosting.json');
console.log(`Built Worker and ${Object.keys(assets).length} assets (${(Buffer.byteLength(source)/1024/1024).toFixed(2)} MB).`);
