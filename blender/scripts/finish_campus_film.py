"""Validate the complete frame sequence, encode H.264, and decode-check the result."""
import json,struct,subprocess,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/renders/cinematic';frames=OUT/'video-frames'
def dimensions(p):
 data=p.read_bytes();assert data[:8]==b'\x89PNG\r\n\x1a\n',p
 return struct.unpack('>II',data[16:24])
for n in range(1,241):
 p=frames/f'frame-{n:04}.png';assert p.exists(),f'Missing frame {n}';assert dimensions(p)==(1920,1080)
assert dimensions(OUT/'chung-ling-campus-4k.png')==(3840,2160)
video=OUT/'chung-ling-campus-walk.mp4'
subprocess.run(['ffmpeg','-y','-v','error','-framerate','24','-i',str(frames/'frame-%04d.png'),'-frames:v','240','-vf','fade=t=in:st=0:d=0.35,fade=t=out:st=9.5:d=0.5,format=yuv420p','-c:v','libx264','-preset','slow','-crf','18','-movflags','+faststart','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-an',str(video)],check=True)
probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(video)]));stream=probe['streams'][0]
assert stream['width']==1920 and stream['height']==1080 and stream['nb_frames']=='240' and stream['avg_frame_rate']=='24/1';assert abs(float(probe['format']['duration'])-10)<.01
subprocess.run(['ffmpeg','-v','error','-i',str(video),'-f','null','-'],check=True)
subprocess.run(['ffmpeg','-y','-v','error','-i',str(video),'-vf','fps=1,scale=384:216,tile=5x2','-frames:v','1',str(OUT/'video-contact-sheet.jpg')],check=True)
report={'still':[3840,2160],'video':[1920,1080],'fps':24,'frames':240,'duration_seconds':10,'audio':False,'codec':stream['codec_name'],'full_decode_passed':True,'sha256':hashlib.sha256(video.read_bytes()).hexdigest(),'video_bytes':video.stat().st_size}
(OUT/'delivery-validation.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
