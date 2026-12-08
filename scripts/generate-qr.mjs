import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const qr=require('../vendor/qrcode.cjs')(0,'M');
const url='https://all-that-weve-become.unhurriedmesa16.chatgpt.site';
qr.addData(url);qr.make();
writeFileSync('public/qr.svg',qr.createSvgTag({cellSize:8,margin:32,scalable:true,alt:'Scan to join our Friendsgiving gathering',title:"All That We've Become"}));
console.log('Generated the QR code for the production origin.');
