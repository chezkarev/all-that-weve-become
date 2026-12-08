"""Download approved originals and archive metadata with a host session, never a guest code in URLs.

Usage: SITE_URL=https://... ORGANIZER_PASSWORD=... python3 renderer/backup.py /private/backup
Use a secret manager or environment injection for ORGANIZER_PASSWORD, never commit it.
"""
import http.cookiejar
import json
import os
from pathlib import Path
import sys
import urllib.request
base=os.environ['SITE_URL'].rstrip('/')
if not base.startswith('https://'):
    raise SystemExit('HTTPS is required.')
folder=Path(sys.argv[1])
folder.mkdir(parents=True,exist_ok=True)
opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
req=urllib.request.Request(base+'/api/login',data=json.dumps({'role':'admin','code':os.environ['ORGANIZER_PASSWORD']}).encode(),headers={'Content-Type':'application/json','Origin':base})
with opener.open(req) as r:
    json.load(r)
with opener.open(base+'/api/admin/export') as r:
    metadata=json.load(r)
(folder/'archive.json').write_text(json.dumps(metadata,indent=2),encoding='utf-8')
for v in metadata['videos']:
    if v['status']!='approved':
        continue
    target=folder/(v['id']+'.'+v['original'].split('.')[-1])
    if target.exists() and target.stat().st_size==v['size']:
        continue
    temp=target.with_suffix(target.suffix+'.partial')
    with opener.open(base+'/api/media/'+v['id']+'/original') as r,open(temp,'wb') as out:
        while chunk:=r.read(1024*1024):
            out.write(chunk)
    if temp.stat().st_size!=v['size']:
        raise RuntimeError('Backup size mismatch: '+v['id'])
    temp.replace(target)
print('Approved originals and archive metadata are backed up. Protect this private directory.')
