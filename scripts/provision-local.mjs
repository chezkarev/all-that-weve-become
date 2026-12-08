import {randomBytes} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
mkdirSync('.local',{recursive:true});
let credentials;
if(existsSync('.local/credentials.json'))credentials=JSON.parse(readFileSync('.local/credentials.json','utf8'));
else{
 credentials={SESSION_SECRET:randomBytes(48).toString('base64url'),ADMIN_PASSWORD:randomBytes(24).toString('base64url'),GUEST_CODE:'together-'+randomBytes(6).toString('hex'),WORKER_TOKEN:randomBytes(48).toString('base64url'),GITHUB_REPOSITORY:'chezkarev/all-that-weve-become'};
 writeFileSync('.local/credentials.json',JSON.stringify(credentials,null,2));
 writeFileSync('organizer-access.txt',`PRIVATE — do not commit or share this file.\n\nWebsite: https://all-that-weve-become.unhurriedmesa16.chatgpt.site\nOrganizer: https://all-that-weve-become.unhurriedmesa16.chatgpt.site/#/admin\n\nOrganizer password: ${credentials.ADMIN_PASSWORD}\n\nGuest code: ${credentials.GUEST_CODE}\n\nShare ONLY the guest code with friends. Change it under Our gathering.\nThe organizer password is a production secret; rotate it in Sites environment settings if compromised.\nKeep this file in a secure password manager and remove this copy when no longer needed.\n`);
}
if(process.argv.includes('--export-for-provisioning'))process.stdout.write(JSON.stringify(credentials));
else console.log('Local secret files are ready and excluded from Git.');
