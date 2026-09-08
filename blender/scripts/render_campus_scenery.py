"""A coordinated 4K campus scenery set; photo-inspired source master stays untouched."""
import bpy,sys,json,math,shutil
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/renders/scenery';OUT.mkdir(exist_ok=True)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [];preview='preview' in args
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender/chung-ling-campus-kancil.blend'));s=bpy.context.scene;s.frame_set(1)
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=12 if preview else 32;s.cycles.use_denoising=True;s.render.use_persistent_data=True
s.render.resolution_x=3840;s.render.resolution_y=2160;s.render.resolution_percentage=25 if preview else 100;s.render.image_settings.file_format='PNG';s.view_settings.view_transform='AgX';s.view_settings.exposure=0
original_world=s.world
world=bpy.data.worlds.new('Scenery / afternoon sky');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.42,.57,.75,1);world.node_tree.nodes['Background'].inputs[1].default_value=.55
sun=bpy.data.objects['Penang daylight'];sun.data.energy=2.4;sun.data.color=(1,.85,.65);sun.data.angle=math.radians(1.2)
lights=[o for o in s.objects if o.type=='LIGHT' and o.data.type!='SUN'];light_states={o.name:o.hide_render for o in lights}
def camera(name,position,target,lens):
 data=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,data);s.collection.objects.link(o);o.location=position;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();data.lens=lens;data.clip_end=1600;return o
shots=[
 ('02-dewan','Dewan — toward the stage',bpy.data.objects['03 · Full dewan'],23,True),
 ('03-bell-courtyard','The bell courtyard',camera('Scenery / Bell',(-16,48,7),(-30,70,6),35),35,False),
 ('04-classroom','A quiet classroom',bpy.data.objects['06 · Yew napping'],26,True),
 ('05-front-gate','The front gate',camera('Scenery / Front gate',(-43,241,5),(-48,215,3.3),35),35,False),
 ('06-blue-kancil','Car park and blue Kancil',camera('Scenery / Parking',(-2,-70,5.5),(-16,-77,1.3),38),38,False),
]
manifest=[{'file':'01-frontage-4k.png','title':'Clock tower and frontage'}]
for key,title,cam,lens,interior in shots:
 s.camera=cam;cam.data.lens=lens;s.world=original_world if interior else world
 s.view_settings.exposure={'02-dewan':.05,'03-bell-courtyard':.8,'04-classroom':.65,'05-front-gate':.2,'06-blue-kancil':.6}[key]
 for o in lights:o.hide_render=light_states[o.name] if interior else True
 dest=OUT/(key+('-preview.png' if preview else '-4k.png'));s.render.filepath=str(dest)
 if not preview and dest.exists():print('SKIP_EXISTING',dest,flush=True)
 else:
  print('RENDER_SCENERY',key,flush=True);bpy.ops.render.render(write_still=True)
 manifest.append({'file':key+'-4k.png','title':title})
if not preview:
 shutil.copy2(ROOT/'blender/renders/cinematic/chung-ling-campus-4k.png',OUT/'01-frontage-4k.png')
 (OUT/'shots.json').write_text(json.dumps(manifest,indent=2))
 bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'scenery-cameras.blend'),compress=True)
print('SCENERY_COMPLETE',flush=True)
