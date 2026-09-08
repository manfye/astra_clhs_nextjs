"""Replace the two still-image segments with real Blender animation."""
import json,subprocess,struct,zipfile,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/renders/scenery-motion';OLD=ROOT/'blender/renders/scenery'
codec=['-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-an','-movflags','+faststart']
for f in range(1,193):
 p=OUT/f'frame-{f:04}.png';assert struct.unpack('>II',p.read_bytes()[16:24])==(1920,1080)
for name,start in [('bell-orbit',1),('yew-sleeping',97)]:
 subprocess.run(['ffmpeg','-y','-v','error','-framerate','24','-start_number',str(start),'-i',str(OUT/'frame-%04d.png'),'-frames:v','96','-vf','fade=t=in:st=0:d=0.18,fade=t=out:st=3.82:d=0.18',*codec,str(OUT/(name+'.mp4'))],check=True)
files=[OLD/'segments/00-scenery.mp4',OLD/'segments/walk.mp4',OLD/'segments/01-scenery.mp4',OUT/'bell-orbit.mp4',OUT/'yew-sleeping.mp4',OLD/'segments/04-scenery.mp4',OLD/'segments/05-scenery.mp4']
playlist=OUT/'concat.txt';playlist.write_text(''.join("file '"+str(p)+"'\n" for p in files));video=OUT/'chung-ling-scenes-updated.mp4'
subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',str(playlist),'-c','copy','-movflags','+faststart',str(video)],check=True)
probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(video)]));v=probe['streams'][0]
assert v['nb_frames']=='648' and v['width']==1920 and v['height']==1080 and v['avg_frame_rate']=='24/1';assert abs(float(probe['format']['duration'])-27)<.05
subprocess.run(['ffmpeg','-v','error','-i',str(video),'-f','null','-'],check=True)
(OUT/'validation.json').write_text(json.dumps({'resolution':[1920,1080],'fps':24,'frames':648,'duration_seconds':27,'decode_passed':True,'bell_orbit_degrees':85,'floating_sleep_letters':3,'sha256':hashlib.sha256(video.read_bytes()).hexdigest()},indent=2))
(OUT/'index.html').write_text('''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Chung Ling — Bell and Yew</title><style>body{margin:0;background:#f3f1e8;color:#203d31;font:16px/1.6 system-ui}main{max-width:1200px;margin:auto;padding:24px}h1{font:normal 40px Georgia}video{width:100%;background:#14231c;border-radius:6px}a{color:inherit}nav{display:flex;flex-wrap:wrap;gap:20px;margin:20px 0}.pair{display:grid;grid-template-columns:1fr 1fr;gap:24px}@media(max-width:700px){.pair{grid-template-columns:1fr}}</style><main><h1>Around the bell. A quiet nap.</h1><p>Updated 27-second campus montage · 1080p · silent</p><video controls preload="metadata" poster="preview-048.png" src="chung-ling-scenes-updated.mp4"></video><nav><a href="chung-ling-scenes-updated.mp4" download>Download updated video</a><a href="bell-courtyard-4k.png">New 4K bell view</a><a href="bell-and-yew-animation.blend" download>Editable Blender animation</a></nav><div class="pair"><section><h2>Bell courtyard orbit</h2><video controls loop preload="metadata" poster="preview-048.png" src="bell-orbit.mp4"></video></section><section><h2>Yew, taking a nap</h2><video controls loop preload="metadata" poster="preview-121.png" src="yew-sleeping.mp4"></video></section></div><p>The bell camera sweeps through 85 degrees. Three staggered sleep letters rise and gently shrink away above Yew. The full montage retains the student walk and the other campus views.</p></main></html>''')
print('PACKAGE_COMPLETE',flush=True)
