"""Refine the saved campus without rebuilding or overwriting the earlier masters."""
import bpy,math,random,json,hashlib
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender'
target=OUT/'chung-ling-campus-refined.blend'
if target.exists():raise RuntimeError('Refined master exists: preserve manual work before rebuilding.')
bpy.ops.wm.open_mainfile(filepath=str(OUT/'chung-ling-campus-fine.blend'))
scene=bpy.context.scene
source=(OUT/'scripts/build_campus.py').read_text()
exec(compile(source[source.index('C=None;'):source.index('site=collection(')],'campus_helpers','exec'))
refined=collection('10 · Refinement / September 8')
use(refined)
# Replace coarse tree crowns with shared, individually folded leaf geometry.
rng=random.Random(80926);leafmesh=bpy.data.meshes.new('Tropical canopy / 3600 folded leaves')
for i,c in enumerate([(.075,.16,.026),(.115,.215,.042),(.18,.29,.065),(.23,.34,.085)]):leafmesh.materials.append(mat('Living foliage shade %d'%i,c,.76))
verts=[];faces=[]
for i in range(3600):
 a=rng.uniform(0,math.tau);u=rng.uniform(-1,1);r=rng.uniform(.35,1)**(1/3)
 centre=Vector((math.sqrt(1-u*u)*math.cos(a),math.sqrt(1-u*u)*math.sin(a),u))*r
 direction=Vector((math.cos(a+.7),math.sin(a+.7),rng.uniform(-.6,.6))).normalized();across=direction.cross(Vector((0,0,1))).normalized()
 length=rng.uniform(.038,.075);width=length*.43;k=len(verts)
 verts.extend(tuple(v) for v in [centre-direction*length,centre-across*width,centre+Vector((0,0,.009)),centre+direction*length,centre+across*width])
 faces.extend([(k,k+1,k+2),(k+1,k+3,k+2),(k+3,k+4,k+2),(k+4,k,k+2)])
leafmesh.from_pydata(verts,[],faces);leafmesh.update()
for p in leafmesh.polygons:p.material_index=rng.randrange(4)
canopies=[o for o in scene.objects if o.name.startswith('Fine tropical canopy')]
centres={tuple(round(v,3) for v in o.location) for o in canopies}
hidden=0
for o in bpy.data.collections['01 · Synced campus / current Three.js geometry'].objects:
 if o.type=='MESH' and tuple(round(v,3) for v in o.matrix_world.translation) in centres:
  o.hide_render=True;o.hide_set(True);o['refinement']='Coarse crown preserved, replaced by folded leaf canopy';hidden+=1
for o in canopies:o.data=leafmesh
print('FOLIAGE',len(canopies),'CROWNS_REPLACED',hidden,flush=True)
# Real folds on the long hall curtains, with a restrained teal fabric material.
cloth=mat('Dewan woven teal fabric',(.045,.16,.145),.94,noise=.08)
cloth.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.3
curtains=collection('Dewan / folded fabric curtains',refined);use(curtains,(7,-78),math.pi)
for side in [-1,1]:
 for z in range(-22,16,4):
  for edge in [-1,1]:
   vv=[];ff=[];cols=28;rows=12
   for j in range(rows+1):
    h=.65+j*4.15/rows
    for i in range(cols+1):
     zz=z+edge*1.48+(i/cols-.5)*.52
     xx=side*(11.32+.065*math.sin(i/cols*math.tau*4)+.018*math.sin(j*.6))
     vv.append(xyz(xx,h+.4,zz))
   for j in range(rows):
    for i in range(cols):a=j*(cols+1)+i;ff.append((a,a+1,a+cols+2,a+cols+1))
   ob=mesh('Pleated teal curtain',vv,ff,cloth)
   for p in ob.data.polygons:p.use_smooth=True
   solid=ob.modifiers.new('Fabric thickness','SOLIDIFY');solid.thickness=.006
# Timber stage boards, grain, podium trim, cable and microphone foot.
use(refined,(7,-78),math.pi)
boards=[]
for i in range(5):
 m=mat('Stage oak / board tone '+str(i),(.30+i*.015,.15+i*.009,.064+i*.004),.44)
 n=m.node_tree.nodes;links=m.node_tree.links;p=n['Principled BSDF'];coord=n.new('ShaderNodeTexCoord');scale=n.new('ShaderNodeVectorMath');scale.operation='MULTIPLY';scale.inputs[1].default_value=(3,85,6);noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=2
 links.new(coord.outputs['Generated'],scale.inputs[0]);links.new(scale.outputs[0],noise.inputs['Vector']);bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.15;bump.inputs['Distance'].default_value=.009;links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs[0],p.inputs['Normal']);boards.append(m)
for row in range(24):
 for col in range(8):box('Individual stage floorboard',2.91,.025,.241,-10.25+col*2.93,1.277,-25.85+row*.25,boards[(row+col)%5],bevel=.006)
for x in [-.59,.59]:box('Lectern edge trim',.035,1.05,.035,x,1.8,-22.32,gold,bevel=.008)
tube('Microphone flexible cable',[(.2,2.65,-22.8),(.35,2.2,-22.9),(.4,1.3,-23),(.9,1.3,-23.5),(1.4,1.3,-24)],.008,dark)
# Roof ridge caps have physical overlap and warm ceramic material.
use(refined)
for x,z,w,d,h in [(7,-71,26,47,12.3),(-25,-43,39,11,12.3),(40,-42,44,12,12.3),(3,-15,124,11,8.5),(-37,16,50,9,8.5)]:
 ww,dd,rot=(d,w,math.pi/2) if w>d else (w,d,0);use(refined,(x,z),rot)
 for k in range(int(dd/.5)):
  zz=-dd/2+k*.5
  tube('Ceramic overlapping ridge cap',[(-.16,h+min(ww*.24,3.4)+.025,zz),(0,h+min(ww*.24,3.4)+.15,zz),(.16,h+min(ww*.24,3.4)+.025,zz)],.075,rooflight)
# Warm late-afternoon exterior; interior fill retains detail in the shade.
sun=bpy.data.objects['Penang daylight'];sun.rotation_euler=(math.radians(58),math.radians(-20),math.radians(-32));sun.data.energy=2.5;sun.data.color=(1,.77,.49);sun.data.angle=.065
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.70,.79,.91,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.55
for o in scene.objects:
 if o.type=='LIGHT' and o.data.type=='AREA':o.data.energy*=1.35
scene.view_settings.exposure=.45;scene.cycles.samples=64;scene.cycles.use_denoising=True;scene.cycles.device='CPU';scene.render.resolution_percentage=100
scene['refinement_date']='2026-09-08';scene['refinement_scope']='Folded foliage replaces coarse crowns; physical curtain folds; individual timber stage boards; ceramic ridge caps; warm exterior and balanced interiors. Photo-inspired, not surveyed.'
scene.camera=bpy.data.objects['01 · Whole school from front'];scene.frame_set(1)
notes=bpy.data.texts.new('REFINEMENT · September 8');notes.write(scene['refinement_scope']+'\nOriginal fine master preserved. New work in collection 10. Coarse tree crowns are hidden but retained. Existing geometry, people and animations preserved.\n')
bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
report={'file':str(target),'objects':len(scene.objects),'canopies':len(canopies),'folded_leaves_per_canopy':3600,'coarse_crowns_hidden':hidden,'source_sha256':hashlib.sha256((OUT/'chung-ling-campus-fine.blend').read_bytes()).hexdigest()}
(OUT/'refinement-report.json').write_text(json.dumps(report,indent=2));print('SAVED_REFINED',flush=True)
renders=OUT/'renders/refined';renders.mkdir(exist_ok=True)
for key,name in [('campus','01 · Whole school from front'),('dewan','03 · Full dewan'),('bell','07 · Bell monument'),('frontage','02 · Front corridors and clock')]:
 scene.camera=bpy.data.objects[name];scene.render.resolution_percentage=75;scene.cycles.samples=20;scene.render.filepath=str(renders/(key+'.png'));print('RENDER',key,flush=True);bpy.ops.render.render(write_still=True)
print('REFINEMENT_COMPLETE',flush=True)
