import importlib.util
import json
import os
from pathlib import Path
import shutil
import tempfile
import unittest
spec=importlib.util.spec_from_file_location('renderer',Path(__file__).parents[1]/'renderer/worker.py')
r=importlib.util.module_from_spec(spec)
spec.loader.exec_module(r)

@unittest.skipUnless(shutil.which('ffmpeg') and shutil.which('ffprobe'),'FFmpeg and ffprobe are required')
class RendererTest(unittest.TestCase):
    def test_mixed_sources_crossfades_titles_music_and_rotation(self):
        with tempfile.TemporaryDirectory() as td:
            folder=Path(td)
            previous=Path.cwd()
            os.chdir(folder)
            try:
                # Different frame rates, dimensions, audio presence and containers.
                r.run(['ffmpeg','-y','-v','error','-f','lavfi','-i','testsrc2=size=640x360:rate=24','-f','lavfi','-i','sine=frequency=440:sample_rate=44100','-t','1.6','-c:v','libx264','-c:a','aac','landscape.mp4'])
                r.run(['ffmpeg','-y','-v','error','-f','lavfi','-i','testsrc2=size=360x640:rate=25','-t','1.2','-c:v','libvpx-vp9','-an','portrait.webm'])
                r.run(['ffmpeg','-y','-v','error','-display_rotation:v:0','90','-i','landscape.mp4','-c','copy','rotated.mov'])
                self.assertGreater(r.info('rotated.mov')['height'],r.info('rotated.mov')['width'])
                sources=['landscape.mp4','portrait.webm','rotated.mov']
                for i,s in enumerate(sources):
                    r.normalize(s,folder/f'n{i}.mp4',resolution=720,crop=i==1,warm=True,grain=True,caption='A friend · Our little moment')
                    meta=r.info(folder/f'n{i}.mp4')
                    self.assertEqual((meta['width'],meta['height']),(1280,720))
                    self.assertTrue(meta['audio'])
                r.title_card(folder/'title.mp4',"ALL THAT WE'VE BECOME\n\nA little collection of us.",1.5,720)
                r.join([folder/'title.mp4']+[folder/f'n{i}.mp4' for i in range(3)],folder/'joined.mp4',folder)
                r.run(['ffmpeg','-y','-v','error','-f','lavfi','-i','sine=frequency=220:sample_rate=48000','-t','2','music.wav'])
                r.mix_music(folder/'joined.mp4',folder/'music.wav',folder/'film.mp4',.15)
                p=r.probe(folder/'film.mp4')
                v=next(s for s in p['streams'] if s['codec_type']=='video')
                a=next(s for s in p['streams'] if s['codec_type']=='audio')
                self.assertEqual(v['codec_name'],'h264')
                self.assertEqual(v['r_frame_rate'],'30/1')
                self.assertEqual(a['codec_name'],'aac')
                self.assertEqual(a['sample_rate'],'48000')
                self.assertGreater(float(p['format']['duration']),3)
                # Actually decode the final output instead of trusting metadata alone.
                r.run(['ffmpeg','-v','error','-i',folder/'film.mp4','-f','null','-'])
                # HEVC in an iPhone-style MOV container, then decode and normalize.
                r.run(['ffmpeg','-y','-v','error','-f','lavfi','-i','testsrc2=size=320x180:rate=30','-t','0.8','-c:v','libx265','-x265-params','pools=1:frame-threads=1','-tag:v','hvc1','hevc.mov'])
                r.normalize('hevc.mov',folder/'hevc.mp4',resolution=1080)
                self.assertEqual(r.info(folder/'hevc.mp4')['width'],1920)
            finally:
                os.chdir(previous)

    def test_invalid_source_is_rejected(self):
        with tempfile.TemporaryDirectory() as td:
            p=Path(td)/'not-a-video.mp4'
            p.write_text('not a media file')
            with self.assertRaises(RuntimeError):
                r.info(p)

    def test_preview_renders_documentary_chapters_and_a_playable_mp4(self):
        with tempfile.TemporaryDirectory() as td:
            folder=Path(td)
            previous=Path.cwd()
            os.chdir(folder)
            try:
                r.run(['ffmpeg','-y','-v','error','-f','lavfi','-i','testsrc2=size=640x360:rate=24','-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','1.2','-c:v','libx264','-c:a','aac','sample.mp4'])
                config=dict(resolution=720,title='All That We Have Become',opening='A little of today, kept forever.',closing='May we always find our way back.',showCaptions=True,warmGrade=True,grain=True,originalVolume=1,credits=True,musicPath=None)
                clip=dict(original='source',contributor='Chezka',caption='Our little moment',category='Around the Table',crop=0,trim_start=0,trim_end=1.2)
                class PreviewClient:
                    job={'snapshot':{'config':config,'clips':[clip,{**clip,'category':'The Little Things'}],'notes':[],'preview':True}}
                    def update(self,*args): pass
                    def download(self,key,target): shutil.copyfile(folder/'sample.mp4',target)
                    def upload(self,source,kind):
                        self.output=folder/'result.mp4'
                        shutil.copyfile(source,self.output)
                    def endpoint(self,action): return action
                    def request(self,path,data,method): self.duration=data['duration']
                client=PreviewClient()
                r.render_film(client,folder)
                self.assertTrue((folder/'chapter-0.mp4').exists())
                self.assertTrue((folder/'chapter-1.mp4').exists())
                self.assertTrue((folder/'credits-0.mp4').exists())
                metadata=r.info(client.output)
                self.assertEqual((metadata['width'],metadata['height']),(1280,720))
                self.assertTrue(metadata['audio'])
                self.assertGreater(client.duration,15)
                r.run(['ffmpeg','-v','error','-i',client.output,'-f','null','-'])
            finally:
                os.chdir(previous)

    def test_live_webm_without_container_duration(self):
        with tempfile.TemporaryDirectory() as td:
            previous=Path.cwd()
            os.chdir(td)
            try:
                r.run(['ffmpeg','-y','-v','error','-f','lavfi','-i','testsrc2=size=360x640:rate=30','-t','1.1','-c:v','libvpx-vp9','-live','1','recorded.webm'])
                self.assertFalse(r.probe('recorded.webm')['format'].get('duration'))
                self.assertGreater(r.info('recorded.webm')['duration'],1)
                r.normalize('recorded.webm',Path(td)/'prepared.mp4',crop=True)
                self.assertEqual(r.info('prepared.mp4')['width'],1280)
                r.run(['ffmpeg','-v','error','-i','prepared.mp4','-f','null','-'])
            finally:
                os.chdir(previous)

if __name__=='__main__':
    unittest.main()
