"""Private media worker. Python stdlib + FFmpeg/ffprobe; no media in Git."""
import argparse
import datetime as dt
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import textwrap
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
SANS = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
PART = 8 * 1024 * 1024

def fonts():
    if os.name == 'nt':
        shutil.copyfile(Path(os.environ['WINDIR'])/'Fonts/georgia.ttf', 'serif.ttf')
        shutil.copyfile(Path(os.environ['WINDIR'])/'Fonts/arial.ttf', 'sans.ttf')
        return 'serif.ttf', 'sans.ttf'
    return FONT, SANS

def run(args):
    p = subprocess.run([str(x) for x in args], capture_output=True, text=True)
    if p.returncode:
        raise RuntimeError(p.stderr[-7000:])
    return p.stdout

def probe(path):
    return json.loads(run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', path]))

def info(path):
    p = probe(path)
    video = next((s for s in p.get('streams', []) if s['codec_type'] == 'video'), None)
    if not video:
        raise ValueError('No decodable video stream was found.')
    # FFmpeg autorotates during decoding. Report display dimensions, not coded dimensions.
    rotation = float(video.get('tags', {}).get('rotate', 0))
    for side in video.get('side_data_list', []):
        if 'rotation' in side:
            rotation = float(side['rotation'])
    width, height = int(video['width']), int(video['height'])
    if round(rotation) % 180:
        width, height = height, width
    try:
        duration = float(p.get('format', {}).get('duration') or video.get('duration') or 0)
    except (TypeError, ValueError):
        duration = 0
    # Browser MediaRecorder WebM often omits a finalized container duration.
    # Read packet timestamps instead of rejecting otherwise valid recordings.
    if not math.isfinite(duration) or duration <= 0:
        packets = json.loads(run(['ffprobe', '-v', 'error', '-select_streams', 'v:0',
                                  '-show_entries', 'packet=pts_time,duration_time',
                                  '-of', 'json', path])).get('packets', [])
        times = []
        for packet in packets:
            try:
                stamp = float(packet['pts_time'])
                length = float(packet.get('duration_time') or 0)
                if math.isfinite(stamp) and math.isfinite(length):
                    times.append((stamp, length))
            except (KeyError, ValueError, TypeError):
                continue
        if times:
            duration = max(stamp+max(length,1/30) for stamp,length in times)-min(stamp for stamp,_ in times)
    if not math.isfinite(duration) or duration <= 0:
        raise ValueError('The video has no valid duration.')
    if width * height > 8192 * 8192 or duration > 601:
        raise ValueError('This video exceeds the worker safety limits.')
    return dict(width=width, height=height, duration=duration,
                audio=any(s['codec_type'] == 'audio' for s in p['streams']),
                probe={'codec': video.get('codec_name'), 'rotation': rotation,
                       'container': p.get('format', {}).get('format_name')})

def encode_args():
    return ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p',
            '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart']

def normalize(src, dst, resolution=720, crop=False, start=0, end=None, warm=False, grain=False, caption=None, original_volume=1):
    serif, sans = fonts()
    meta = info(src)
    seconds = (float(end) if end is not None else meta['duration']) - float(start)
    if seconds <= 0 or start < 0 or float(start) + seconds > meta['duration'] + .25:
        raise ValueError('The trim points are outside the source clip.')
    # Very short clips are padded, so crossfades always have a safe duration.
    target = max(.8, seconds)
    w, h = (1920, 1080) if resolution == 1080 else (1280, 720)
    vf = [f'scale={w}:{h}:force_original_aspect_ratio={"increase" if crop else "decrease"}',
          f'crop={w}:{h}' if crop else f'pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=0x24251a',
          'setsar=1', 'fps=30', 'settb=AVTB', 'format=yuv420p',
          f'tpad=stop_mode=clone:stop_duration={max(0,target-seconds):.4f}']
    if warm:
        vf += ['colorbalance=rs=.025:bs=-.02:rm=.015:bm=-.01']
    if grain:
        vf += ['noise=alls=2:allf=t+u']
    if caption:
        text_path = Path(dst).with_suffix('.caption.txt')
        text_path.write_text(textwrap.fill(caption, 65), encoding='utf-8')
        vf += [f"drawtext=fontfile={sans}:textfile={text_path.name}:expansion=none:fontsize={int(h*.027)}:fontcolor=0xf7f1e1:box=1:boxcolor=0x25251acc:boxborderw=16:x=(w-tw)/2:y=h-th-40:enable='between(t,0,4)'"]
    args = ['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-threads', '2', '-ss', start, '-i', src]
    if not meta['audio']:
        args += ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo']
    args += ['-t', target, '-vf', ','.join(vf), '-map', '0:v:0', '-map', '0:a:0' if meta['audio'] else '1:a:0',
             '-af', f'aresample=48000,apad,atrim=duration={target},asetpts=PTS-STARTPTS,volume={original_volume}',
             *encode_args(), dst]
    run(args)
    return target

def title_card(dst, text, seconds, resolution):
    serif, sans = fonts()
    w, h = (1920, 1080) if resolution == 1080 else (1280, 720)
    text_path = Path(dst).with_suffix('.txt')
    # Explicit wrap keeps title cards within the frame at both output sizes.
    text = '\n\n'.join(textwrap.fill(p, 51) for p in text.split('\n\n'))
    text_path.write_text(text, encoding='utf-8')
    vf = f"drawtext=fontfile={serif}:textfile={text_path.name}:expansion=none:fontsize={int(h*.037)}:fontcolor=0xf7f1e1:line_spacing=15:x=(w-tw)/2:y=(h-th)/2,fade=t=in:d=0.5,fade=t=out:st={seconds-.5}:d=0.5"
    run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', f'color=c=0x3f402a:s={w}x{h}:r=30',
         '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', seconds, '-vf', vf, *encode_args(), dst])
    return seconds

def join_group(paths, dst):
    if len(paths) == 1:
        shutil.copyfile(paths[0], dst)
        return
    lengths = [info(p)['duration'] for p in paths]
    args = ['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-filter_complex_threads', '1']
    for p in paths:
        args += ['-i', p]
    filters = []
    for i in range(len(paths)):
        filters += [f'[{i}:v]settb=AVTB,setpts=PTS-STARTPTS[v{i}]',
                    f'[{i}:a]aresample=48000,asetpts=PTS-STARTPTS[a{i}]']
    video, audio, total = 'v0', 'a0', lengths[0]
    for i in range(1, len(paths)):
        transition = min(.4, lengths[i]/3, total/3)
        filters += [f'[{video}][v{i}]xfade=transition=fade:duration={transition:.6f}:offset={total-transition:.6f}[vx{i}]',
                    f'[{audio}][a{i}]acrossfade=d={transition:.6f}:c1=tri:c2=tri[ax{i}]']
        total += lengths[i] - transition
        video, audio = f'vx{i}', f'ax{i}'
    args += ['-filter_complex', ';'.join(filters), '-map', f'[{video}]', '-map', f'[{audio}]', *encode_args(), dst]
    run(args)

def join(paths, dst, folder):
    # Bound simultaneous decoders/filter frames instead of opening every guest clip at once.
    generation = 0
    while len(paths) > 4:
        grouped = []
        for i in range(0, len(paths), 4):
            out = folder / f'group-{generation}-{i}.mp4'
            join_group(paths[i:i+4], out)
            grouped.append(out)
        paths, generation = grouped, generation+1
    join_group(paths, dst)

def mix_music(src, music, dst, volume):
    length = info(src)['duration']
    # Sidechain ducking is driven by the original audio, which remains audible in the mix.
    filters = f'[0:a]asplit=2[voice][side];[1:a]aresample=48000,volume={volume},afade=t=in:d=2,afade=t=out:st={max(0,length-3)}:d=3[m];[m][side]sidechaincompress=threshold=.025:ratio=8:attack=25:release=650[duck];[voice][duck]amix=inputs=2:duration=first:normalize=0,alimiter=limit=.95[out]'
    run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', src, '-stream_loop', '-1', '-i', music,
         '-filter_complex', filters, '-map', '0:v', '-map', '[out]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
         '-t', length, '-movflags', '+faststart', dst])

class Client:
    def __init__(self):
        self.base = os.environ['SITE_URL'].rstrip('/')
        if not self.base.startswith('https://') and not os.environ.get('ALLOW_LOCAL_HTTP'):
            raise ValueError('The worker requires an HTTPS Site URL.')
        self.token = os.environ['WORKER_TOKEN']
        self.job = None
        self.progress = 0
        self.log = 'Starting the processing worker.'
        self.stop = threading.Event()

    def request(self, path, data=None, method=None, raw=False):
        headers = {'Authorization': f'Bearer {self.token}', 'User-Agent': 'Friendsgiving-renderer/1'}
        if self.job:
            headers['X-Job-Lease'] = self.job['lease_token']
        if os.environ.get('OAI_SITES_SERVICE_TOKEN'):
            headers['OAI-Sites-Authorization'] = 'Bearer ' + os.environ['OAI_SITES_SERVICE_TOKEN']
        if data is not None and not isinstance(data, bytes):
            data = json.dumps(data).encode()
            headers['Content-Type'] = 'application/json'
        req = urllib.request.Request(self.base+path, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return r.read() if raw else json.load(r)
        except urllib.error.HTTPError as e:
            # Error bodies may contain private details; never put request headers in logs.
            raise RuntimeError(f'Site request failed ({e.code}): {e.read(2000).decode(errors="replace")}') from None

    def endpoint(self, action):
        return f'/api/worker/jobs/{self.job["id"]}/{action}'

    def heartbeat(self):
        while not self.stop.wait(30):
            try:
                self.request(self.endpoint('heartbeat'), {'progress': self.progress, 'log': self.log}, 'POST')
            except Exception:
                self.log += '\nA heartbeat failed; the next heartbeat will retry.'

    def update(self, progress, log):
        self.progress, self.log = progress, log
        self.request(self.endpoint('heartbeat'), {'progress': progress, 'log': log}, 'POST')

    def download(self, key, target):
        # Stream originals to disk. No single large file is held in worker memory.
        path = self.endpoint('source')+'?'+urllib.parse.urlencode({'key': key})
        headers = {'Authorization': 'Bearer '+self.token, 'X-Job-Lease': self.job['lease_token'], 'User-Agent': 'Friendsgiving-renderer/1'}
        if os.environ.get('OAI_SITES_SERVICE_TOKEN'):
            headers['OAI-Sites-Authorization'] = 'Bearer '+os.environ['OAI_SITES_SERVICE_TOKEN']
        try:
            with urllib.request.urlopen(urllib.request.Request(self.base+path, headers=headers), timeout=180) as response, open(target, 'wb') as f:
                shutil.copyfileobj(response, f)
        except urllib.error.HTTPError as e:
            raise RuntimeError(f'Private source retrieval failed ({e.code}): {e.read(2000).decode(errors="replace")}') from None

    def upload(self, path, kind):
        init = self.request(self.endpoint(f'assets/{kind}/init'), {}, 'POST')
        parts = []
        with open(path, 'rb') as f:
            number = 1
            while chunk := f.read(PART):
                query = urllib.parse.urlencode({'uploadId': init['uploadId'], 'part': number})
                for attempt in range(3):
                    try:
                        part = self.request(self.endpoint(f'assets/{kind}/part')+'?'+query, chunk, 'PUT')
                        break
                    except Exception:
                        if attempt == 2:
                            raise
                        time.sleep(2**attempt)
                parts.append(part)
                number += 1
        return self.request(self.endpoint(f'assets/{kind}/complete')+'?'+urllib.parse.urlencode({'uploadId': init['uploadId']}), {'parts': parts}, 'POST')['key']

def process_video(client, folder):
    snapshot = client.job['snapshot']
    video, config = snapshot['video'], snapshot['config']
    src = folder/'original'
    client.update(5, 'Retrieving the private original.')
    client.download(video['original'], src)
    meta = info(src)
    if not any(x in (meta['probe']['container'] or '').split(',') for x in ['mov', 'mp4', 'webm', 'matroska']):
        raise ValueError('Unsupported media container. Please upload MP4, MOV or WebM.')
    if meta['duration'] > config['maxDuration']+.2:
        raise ValueError(f'This clip exceeds the {config["maxDuration"]}-second event limit.')
    if src.stat().st_size != video['size']:
        raise ValueError('The original size does not match the completed upload.')
    client.update(20, f'Preparing {meta["probe"]["codec"]} footage with rotation-aware landscape framing.')
    normalize(src, folder/'processed.mp4', crop=bool(video['crop']))
    run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-ss', min(.5, meta['duration']/2), '-i', folder/'processed.mp4',
         '-frames:v', '1', '-vf', 'scale=640:-2', '-update', '1', folder/'thumbnail.jpg'])
    client.update(80, 'Saving the playback copy and thumbnail; the original remains untouched.')
    client.upload(folder/'processed.mp4', 'processed')
    client.upload(folder/'thumbnail.jpg', 'thumbnail')
    client.request(client.endpoint('complete'), meta, 'POST')

def render_film(client, folder):
    snapshot = client.job['snapshot']
    c, clips, notes = snapshot['config'], snapshot['clips'], snapshot['notes']
    resolution = int(c['resolution'])
    trial = bool(snapshot.get('preview'))
    segments = []
    previous_category = None
    event_date = dt.datetime.fromisoformat(c['eventStart'].replace('Z', '+00:00')).astimezone(dt.timezone(dt.timedelta(hours=8))).strftime('%B %d, %Y') if c.get('eventStart') else 'Our Friendsgiving'
    title_card(folder/'opening.mp4', c['opening'], 3 if trial else 5, resolution)
    title_card(folder/'title.mp4', c['title'].upper()+'\n\nA collection of little moments, shared lives, and growing together.\n\n'+event_date, 4 if trial else 6, resolution)
    segments += [folder/'opening.mp4', folder/'title.mp4']
    for i, clip in enumerate(clips):
        if trial and clip.get('category') != previous_category:
            chapter = folder/f'chapter-{i}.mp4'
            title_card(chapter, clip.get('category') or 'Our little moments', 2, resolution)
            segments.append(chapter)
            previous_category = clip.get('category')
        client.update(5+60*i/max(1,len(clips)), f'Preparing memory {i+1} of {len(clips)} for the film.')
        src, out = folder/f'original-{i}', folder/f'clip-{i}.mp4'
        client.download(clip['original'], src)
        # Render from original sources; gallery compression never reduces film source quality.
        caption = ' · '.join(x for x in [clip['contributor'], clip['caption']] if x) if c.get('showCaptions') else None
        normalize(src, out, resolution=resolution, crop=bool(clip['crop']), start=clip['trim_start'], end=clip['trim_end'],
                  warm=bool(c.get('warmGrade')), grain=bool(c.get('grain')), caption=caption, original_volume=float(c.get('originalVolume',1)))
        segments.append(out)
    for i,note in enumerate(notes):
        # Bound per-card content to keep every word inside the frame. Long notes span cards.
        wrapped = textwrap.wrap(note['body'], 45)
        for part in range(0,len(wrapped),7):
            out=folder/f'note-{i}-{part}.mp4'
            title_card(out, '\n'.join(wrapped[part:part+7])+'\n\n— '+note['contributor'], 8, resolution)
            segments.append(out)
    title_card(folder/'closing.mp4', c['closing'], 4 if trial else 7, resolution)
    title_card(folder/'beyond.mp4', "To all that we were.\n\nTo all that we are.\n\nTo all that we're yet to become.", 4 if trial else 7, resolution)
    segments += [folder/'closing.mp4',folder/'beyond.mp4']
    if c.get('credits'):
        people=sorted({v['contributor'] for v in clips},key=str.casefold)
        for start in range(0,len(people),8):
            out=folder/f'credits-{start}.mp4'
            title_card(out, 'With love, and a little of each of us\n\n'+' · '.join(people[start:start+8]), 4 if trial else 6, resolution)
            segments.append(out)
    client.update(70, 'Joining our memories with gentle picture and audio crossfades.')
    join(segments, folder/'joined.mp4', folder)
    output=folder/'joined.mp4'
    if c.get('musicPath') and float(c.get('musicVolume',0))>0:
        client.update(88,'Mixing our soundtrack beneath the original conversations.')
        client.download(c['musicPath'],folder/'soundtrack')
        mix_music(output,folder/'soundtrack',folder/'film.mp4',float(c['musicVolume']))
        output=folder/'film.mp4'
    client.update(95,'Saving the final film to private persistent storage.')
    client.upload(output,'film')
    client.request(client.endpoint('complete'),{'duration':info(output)['duration']},'POST')

def work():
    client=Client()
    count=0
    deadline=time.monotonic()+45*60
    while count<100 and time.monotonic()<deadline:
        result=client.request('/api/worker/claim',{},'POST')
        if not result['job']:
            break
        client.job=result['job']
        client.stop.clear()
        beat=threading.Thread(target=client.heartbeat,daemon=True)
        beat.start()
        try:
            with tempfile.TemporaryDirectory(prefix='friendsgiving-') as temp:
                folder=Path(temp)
                previous=Path.cwd()
                os.chdir(folder)
                try:
                    (process_video if client.job['kind']=='video' else render_film)(client,folder)
                finally:
                    os.chdir(previous)
            print(f'Completed {client.job["kind"]} job.')
        except Exception as error:
            client.request(client.endpoint('fail'),{'error':str(error)[-14000:]},'POST')
            print(f'A {client.job["kind"]} job failed; details are available privately in the organizer dashboard.')
        finally:
            client.stop.set()
            beat.join(timeout=5)
        count+=1
    print(f'Worker finished: {count} jobs handled.')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('command',choices=['work'])
    parser.parse_args()
    work()
