from pathlib import Path
import subprocess
folder=Path('.local/fixtures')
folder.mkdir(parents=True,exist_ok=True)
def run(args):
    subprocess.run(['ffmpeg','-y','-v','error',*map(str,args)],check=True)
run(['-f','lavfi','-i','testsrc2=size=640x360:rate=24','-f','lavfi','-i','sine=frequency=440:sample_rate=44100','-t','2.6','-c:v','libx264','-c:a','aac',folder/'landscape.mp4'])
run(['-f','lavfi','-i','testsrc2=size=360x640:rate=25','-t','2.2','-c:v','libvpx-vp9','-an',folder/'portrait.webm'])
run(['-i',folder/'landscape.mp4','-c','copy','-metadata:s:v:0','rotate=90',folder/'rotated.mov'])
run(['-f','lavfi','-i','testsrc2=size=320x180:rate=30','-t','1.2','-c:v','libx265','-x265-params','pools=1:frame-threads=1','-tag:v','hvc1',folder/'hevc.mov'])
run(['-f','lavfi','-i','sine=frequency=220:sample_rate=48000','-t','3',folder/'music.wav'])
print('Created synthetic mixed-format test clips and an original sine-wave soundtrack.')
