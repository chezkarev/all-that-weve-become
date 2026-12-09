import {randomBytes} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
mkdirSync('.local',{recursive:true});
let credentials;
if(existsSync('.local/credentials.json'))credentials=JSON.parse(readFileSync('.local/credentials.json','utf8'));
else{
 credentials={SESSION_SECRET:randomBytes(48).toString('base64url'),ADMIN_PASSWORD:randomBytes(24).toString('base64url'),PREMIERE_CODE:'together-'+randomBytes(6).toString('hex'),WORKER_TOKEN:randomBytes(48).toString('base64url'),GITHUB_REPOSITORY:'chezkarev/all-that-weve-become'};

}
credentials.PREMIERE_CODE ||= credentials.GUEST_CODE || 'together-'+randomBytes(6).toString('hex');
delete credentials.GUEST_CODE;
writeFileSync('.local/credentials.json',JSON.stringify(credentials,null,2));
writeFileSync('organizer-access.txt',`PRIVATE — do not commit or share this file.\n\nWebsite: https://all-that-weve-become.unhurriedmesa16.chatgpt.site\nChezka’s private review: https://all-that-weve-become.unhurriedmesa16.chatgpt.site/review\n\nOrganizer access code: ${credentials.ADMIN_PASSWORD}\n\nPremiere code: ${credentials.PREMIERE_CODE}\n\nUploads and the public checklist need no code. Share only the premiere code with friends.\nUse the organizer access code on the private review page to view/delete current videos and approve compilation.\nKeep this file in a secure password manager.\n`);
if(process.argv.includes('--export-for-provisioning'))process.stdout.write(JSON.stringify(credentials));
else console.log('Local secret files are ready and excluded from Git.');
