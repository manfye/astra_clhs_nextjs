"""Package six 4K images and a 25-second montage that retains the student walk."""
import json,struct,subprocess,zipfile,hashlib,html
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/renders/scenery';shots=json.loads((OUT/'shots.json').read_text());segments=OUT/'segments';segments.mkdir(exist_ok=True)
for shot in shots:
 data=(OUT/shot['file']).read_bytes();assert data[:8]==b'\x89PNG\r\n\x1a\n';assert struct.unpack('>II',data[16:24])==(3840,2160)
codec=['-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-an','-movflags','+faststart']
files=[]
for i,shot in enumerate(shots):
 dest=segments/f'{i:02}-scenery.mp4'
 vf="zoompan=z='1+0.0007*on':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=72:s=1920x1080:fps=24,fade=t=in:st=0:d=0.18,fade=t=out:st=2.82:d=0.18"
 subprocess.run(['ffmpeg','-y','-v','error','-i',str(OUT/shot['file']),'-vf',vf,'-frames:v','72',*codec,str(dest)],check=True);files.append(dest)
 if i==0:
  dest=segments/'walk.mp4';subprocess.run(['ffmpeg','-y','-v','error','-framerate','24','-start_number','73','-i',str(ROOT/'blender/renders/cinematic/video-frames/frame-%04d.png'),'-frames:v','168','-vf','fade=t=in:st=0:d=0.18,fade=t=out:st=6.82:d=0.18',*codec,str(dest)],check=True);files.append(dest)
playlist=segments/'concat.txt';playlist.write_text(''.join(f"file '{p.name}'\n" for p in files));video=OUT/'chung-ling-scenes.mp4'
subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',str(playlist),'-c','copy','-movflags','+faststart',str(video)],check=True)
probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(video)]));stream=probe['streams'][0]
assert stream['width']==1920 and stream['height']==1080 and stream['avg_frame_rate']=='24/1' and stream['nb_frames']=='600';assert abs(float(probe['format']['duration'])-25)<.05
subprocess.run(['ffmpeg','-v','error','-i',str(video),'-f','null','-'],check=True)
with zipfile.ZipFile(OUT/'chung-ling-4k-scenery.zip','w',compression=zipfile.ZIP_STORED) as archive:
 for shot in shots:archive.write(OUT/shot['file'],shot['file'])
 archive.writestr('README.txt','Six 3840 x 2160 renders of the photo-inspired Chung Ling campus model.\n'+ '\n'.join(s['file']+' — '+s['title'] for s in shots))
command=['ffmpeg','-y','-v','error']
for shot in shots:command+=['-i',str(OUT/shot['file'])]
filters=';'.join(f'[{i}:v]scale=640:360[v{i}]' for i in range(6))+';'+''.join(f'[v{i}]' for i in range(6))+'xstack=inputs=6:layout=0_0|640_0|1280_0|0_360|640_360|1280_360[out]'
subprocess.run(command+['-filter_complex',filters,'-map','[out]','-frames:v','1',str(OUT/'scenery-overview.jpg')],check=True)
report={'images':len(shots),'image_dimensions':[3840,2160],'video_dimensions':[1920,1080],'video_frames':600,'fps':24,'duration_seconds':25,'includes_student_walking':True,'full_video_decode_passed':True,'video_bytes':video.stat().st_size,'video_sha256':hashlib.sha256(video.read_bytes()).hexdigest()};(OUT/'delivery-validation.json').write_text(json.dumps(report,indent=2))
figures=''.join(f'<figure><a href="{s["file"]}" target="_blank"><img loading="lazy" src="{s["file"]}" alt="{html.escape(s["title"])}"></a><figcaption>{html.escape(s["title"])} · <a href="{s["file"]}" download>4K PNG</a></figcaption></figure>' for s in shots)
page='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Chung Ling — Six campus scenes</title><style>body{margin:0;background:#f3f1e8;color:#203d31;font:16px/1.5 system-ui}main{max-width:1280px;margin:auto;padding:32px 24px}h1{font:normal clamp(32px,5vw,52px) Georgia,serif;margin:0 0 10px}p{color:#506357}video,img{display:block;width:100%;border-radius:6px}video{aspect-ratio:16/9;background:#14231c}nav{display:flex;gap:12px;flex-wrap:wrap;margin:20px 0 36px}a{color:inherit}nav a{padding:12px 18px;border:1px solid #a0aca1;border-radius:5px;text-decoration:none}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}figure{margin:0}figcaption{margin:8px 0 16px}@media(max-width:700px){.grid{grid-template-columns:1fr}}</style><main><h1>Six scenes from Chung Ling.</h1><p>Six 4K renders · 25-second video, including the student walk</p><video controls preload="metadata" poster="scenery-overview.jpg"><source src="chung-ling-scenes.mp4" type="video/mp4"></video><nav><a href="chung-ling-4k-scenery.zip" download>Download all 4K renders</a><a href="chung-ling-scenes.mp4" download>Download video</a><a href="scenery-cameras.blend" download>Blender camera scene</a></nav><div class="grid">'''+figures+'''</div><p>A photo-inspired reconstruction. Silent video with gentle movement across the still renders and the animated student-walking segment.</p></main></html>'''
(OUT/'index.html').write_text(page);print(json.dumps(report))
