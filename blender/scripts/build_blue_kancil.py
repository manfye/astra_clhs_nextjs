"""Photo-inspired blue Kancil hatchback prop; proportions are approximate."""
import bpy, math, json, sys
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/game/kancil';OUT.mkdir(exist_ok=True)
if (ROOT/'blender/chung-ling-campus-kancil.blend').exists() and '--replace-generated' not in sys.argv:raise RuntimeError('Kancil master exists; preserve manual edits before --replace-generated.')
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
collection=bpy.data.collections.new('Blue Kancil');scene.collection.children.link(collection)
helpers=(ROOT/'blender/scripts/build_detailed_cars.py').read_text();exec(helpers[helpers.index('def material('):helpers.index('# Continuous pressed-metal')])
paint.name='Kancil / cobalt blue metallic';paint.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.018,.065,.48,1)
amber=material('Kancil / amber indicator',(.64,.17,.01),.25)
def ellipsoid(name,loc,scale,mat):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=loc);o=register(bpy.context.object,name,mat);o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 for f in o.data.polygons:f.use_smooth=True
 return o
# Short bonnet and tall, near-vertical five-door hatch body.
sections=[(-1.67,.58,.84),(-1.61,.67,.93),(-1.35,.70,.98),(-.65,.71,.99),(.15,.71,.99),(.7,.70,.98),(1.12,.69,.92),(1.53,.65,.86),(1.68,.56,.82)]
vs=[];fs=[]
for x,w,h in sections:
 for y,z in [(-.85*w,.24),(-w,.34),(-w,.68),(-.96*w,h-.04),(-.78*w,h),(.78*w,h),(.96*w,h-.04),(w,.68),(w,.34),(.85*w,.24)]:vs.append((x,y,z))
for i in range(len(sections)-1):
 for j in range(10):a=i*10+j;b=i*10+(j+1)%10;fs.append((a,b,b+10,a+10))
fs.extend([tuple(reversed(range(10))),tuple((len(sections)-1)*10+j for j in range(10))]);body=mesh('Kancil / short hatchback body',vs,fs,paint,True)
for x in [-1.08,1.10]:
 bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.30,depth=2,location=(x,0,.268),rotation=(math.pi/2,0,0));cut=bpy.context.object;mod=body.modifiers.new('Wheel arch opening','BOOLEAN');mod.operation='DIFFERENCE';mod.object=cut;bpy.context.view_layer.objects.active=body;bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cut,do_unlink=True)
mod=body.modifiers.new('Soft pressed panels','BEVEL');mod.width=.025;mod.segments=3
body.modifiers.new('Panel normals','WEIGHTED_NORMAL')
vs=[];fs=[]
for i in range(9):
 x=-1.28+1.55*i/8
 for j in range(13):y=-.575+1.15*j/12;vs.append((x,y,1.355+.04*(1-(y/.575)**2)-.018*((x+.5)/.8)**2))
for i in range(8):
 for j in range(12):a=i*13+j;fs.append((a,a+1,a+14,a+13))
roof=mesh('Kancil / tall curved hatch roof',vs,fs,paint,True);roof.modifiers.new('Roof thickness','SOLIDIFY').thickness=.018
for side in [-1,1]:
 def sy(points):return [(x,side*y,z) for x,y,z in points]
 windows=[('Front door',[(.78,.669,.97),(.25,.575,1.34),(-.32,.581,1.355),(-.32,.698,.97)]),('Rear door',[(-.40,.698,.97),(-.40,.581,1.355),(-1.04,.585,1.34),(-1.04,.693,.97)]),('Rear quarter',[(-1.105,.69,.97),(-1.105,.58,1.335),(-1.25,.57,1.32),(-1.5,.65,.96)])]
 for name,points in windows:
  points=sy(points);mesh('Kancil / '+name+' glass',points,[(0,1,2,3)],glass);line('Kancil / window seal',points+[points[0]],.011,trim)
 for points,radius in [([(.84,.68,.94),(.28,.575,1.34)],.028),([(-.36,.702,.95),(-.36,.58,1.36)],.032),([(-1.56,.67,.92),(-1.28,.57,1.32)],.04)]:line('Kancil / painted window pillar',sy(points),radius,paint)
 for points in [[(.64,.708,.94),(.65,.716,.37),(-.35,.716,.37),(-.35,.716,.96)],[(-.40,.716,.96),(-.40,.716,.37),(-.94,.706,.37),(-1.02,.707,.57),(-1.04,.707,.96)]]:line('Kancil / door shut line',sy(points),.0025,trim)
 for x in [-.17,-.88]:box('Kancil / blue door handle',(x,side*.718,.89),(.13,.023,.047),paint,.018)
 line('Kancil / mirror stalk',sy([(.60,.68,1.01),(.55,.79,1.02)]),.015,trim);box('Kancil / blue mirror',(.51,side*.80,1.06),(.17,.12,.13),paint,.045);box('Kancil / mirror glass',(.423,side*.80,1.065),(.01,.095,.092),alloy,.01)
 line('Kancil / lower door moulding',sy([(-.93,.719,.45),(.78,.719,.45)]),.016,paint)
 ellipsoid('Kancil / wing indicator',(1.0,side*.698,.82),(.042,.01,.029),amber)
# Windscreens: large front screen and compact nearly upright rear hatch glazing.
for name,a,b in [('Front windscreen',(.81,.674,.978),(.255,.57,1.343)),('Rear hatch glass',(-1.61,.638,.96),(-1.27,.564,1.327))]:
 vs=[];fs=[]
 for i in range(6):
  t=i/5;x=a[0]*(1-t)+b[0]*t;w=a[1]*(1-t)+b[1]*t;z=a[2]*(1-t)+b[2]*t
  for j in range(13):q=-1+j/6;vs.append((x+(1-q*q)*(.012 if x>0 else -.012),q*w,z+.008*(1-q*q)))
 for i in range(5):
  for j in range(12):k=i*13+j;fs.append((k,k+1,k+14,k+13))
 mesh('Kancil / '+name,vs,fs,glass,True)
 for row in [0,5]:line('Kancil / glazing edge',vs[row*13:(row+1)*13],.012,trim)
for side in [-1,1]:line('Kancil / front wiper',[(.80,side*.10,.99),(.74,side*.32,1.045),(.72,side*.50,1.06)],.006,trim)
line('Kancil / rear wiper',[(-1.62,0,.99),(-1.48,.23,1.13)],.007,trim)
box('Kancil / cabin floor',(-.35,0,.37),(2.25,1.20,.12),trim)
box('Kancil / dashboard',(.53,0,.94),(.28,1.16,.13),upholstery,.05)
for x in [-.15,-.93]:
 for side in [-1,1]:
  box('Kancil / seat base',(x,side*.30,.52),(.40,.42,.13),upholstery,.05);box('Kancil / seat back',(x-.17,side*.30,.79),(.12,.42,.52),upholstery,.05);box('Kancil / headrest',(x-.17,side*.30,1.08),(.1,.25,.14),upholstery,.035)
line('Kancil / right-hand steering wheel',[(.36,.31+.12*math.cos(i*math.tau/32),1.0+.12*math.sin(i*math.tau/32)) for i in range(33)],.014,trim)
# Small tyres and original-style silver wheel covers with dark ventilation slots.
for x in [-1.08,1.10]:
 for side in [-1,1]:
  y=side*.664;z=.268;vs=[];fs=[];profile=[(-.075,.18),(-.082,.225),(-.060,.264),(.06,.264),(.082,.225),(.075,.18)]
  for offset,r in profile:
   for j in range(48):a=j*math.tau/48;vs.append((x+r*math.cos(a),y+offset,z+r*math.sin(a)))
  for row in range(len(profile)):
   for j in range(48):a=row*48+j;b=row*48+(j+1)%48;c=((row+1)%len(profile))*48+(j+1)%48;d=((row+1)%len(profile))*48+j;fs.append((a,b,c,d))
  mesh('Kancil / tyre',vs,fs,rubber,True)
  outer=y+side*.084;cylinder('Kancil / silver wheel cover',(x,outer,z),.184,.014,alloy)
  for i in range(10):
   a=i*math.tau/10;o=ellipsoid('Kancil / wheel ventilation',(x+.137*math.cos(a),outer+side*.009,z+.137*math.sin(a)),(.023,.007,.037),trim);o.rotation_euler.y=-a
  cylinder('Kancil / centre cap',(x,outer+side*.018,z),.05,.014,alloy)
  for i in range(4):a=i*math.tau/4;cylinder('Kancil / wheel bolt',(x+.068*math.cos(a),outer+side*.019,z+.068*math.sin(a)),.009,.01,brake)
# Facelift identity: rounded upright lamps and two small split upper grilles.
for side in [-1,1]:
 ellipsoid('Kancil / oval lamp surround',(1.713,side*.48,.737),(.067,.164,.21),trim)
 ellipsoid('Kancil / oval headlamp lens',(1.744,side*.48,.739),(.039,.148,.193),lens)
 # The continuous silver lens remains clear of the body shell.
 box('Kancil / split upper grille',(1.677,side*.205,.754),(.018,.30,.14),trim,.028)
 for i in range(5):line('Kancil / upper grille mesh',[(1.692,side*.205-.125+i*.06,.698),(1.692,side*.205-.1+i*.06,.805)],.003,brake)
 ellipsoid('Kancil / lower oval lamp',(1.715,side*.48,.435),(.028,.089,.051),lens)
 box('Kancil / rear lamp',(-1.643,side*.608,.78),(.032,.093,.29),tail,.023)
box('Kancil / lower air inlet',(1.67,0,.437),(.033,.70,.21),trim,.045)
for z in [.375,.425,.475]:box('Kancil / lower grille slat',(1.692,0,z),(.018,.65,.012),brake,.003)
box('Kancil / blue bumper lower lip',(1.61,0,.28),(.15,1.10,.07),paint,.03)
box('Kancil / rear bumper',(-1.655,0,.34),(.09,1.15,.15),paint,.035)
for x in [-1.708,1.719]:
 box('Kancil / number plate',(x,0,.48),(.014,.31,.095),trim,.005)
line('Kancil / bonnet shut line',[(.83,-.61,.978),(1.47,-.53,.89),(1.57,0,.863),(1.47,.53,.89),(.83,.61,.978)],.0025,trim)
# Apply modifiers and export the reusable prop, without studio extras.
bpy.ops.object.select_all(action='DESELECT')
for o in list(collection.objects):
 o.select_set(True);bpy.context.view_layer.objects.active=o
 if o.type=='CURVE':bpy.ops.object.convert(target='MESH')
 else:
  for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
 o.select_set(False)
for o in collection.objects:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'blue-kancil.glb'),export_format='GLB',use_selection=True,export_animations=False)
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.use_denoising=True
scene.world=bpy.data.worlds.new('Kancil studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.3,.32,.34,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.5
for loc,power,size in [((3,-4,6),700,5),((-4,2,4),500,4),((4,3,3),300,3)]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.size=size;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=200);bpy.context.object.data.materials.append(material('Kancil studio floor',(.16,.17,.17),.9))
bpy.ops.object.camera_add(location=(5,-5,2.8));camera=bpy.context.object;camera.rotation_euler=(Vector((0,0,.65))-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.type='ORTHO';camera.data.ortho_scale=4.7;scene.camera=camera
scene.render.resolution_x=1100;scene.render.resolution_y=760;scene.render.resolution_percentage=100;scene.render.filepath=str(OUT/'blue-kancil-preview.png')
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'blue-kancil.blend'),compress=True);bpy.ops.render.render(write_still=True)
# Add an eighth car in an empty marked bay, preserving every existing sedan.
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender/chung-ling-campus-sports.blend'))
with bpy.data.libraries.load(str(OUT/'blue-kancil.blend'),link=False) as (src,dst):dst.collections=['Blue Kancil']
col=dst.collections[0];bpy.context.scene.collection.children.link(col)
a=math.atan2(16.12,43.12);x=-22+8*math.cos(a)-math.sin(a);z=76-8*math.sin(a)-math.cos(a)
root=bpy.data.objects.new('Blue Kancil / parking bay',None);col.objects.link(root);root.location=(x,-z,.37);root.rotation_euler.z=a
for o in list(col.objects):
 if o!=root:o.parent=root
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender/chung-ling-campus-kancil.blend'),compress=True)
(OUT/'placement.json').write_text(json.dumps({'position':[x,.37,z],'rotation_y':a,'collision':{'x':x,'z':z,'w':3.9,'d':2.9},'approximate_photo_inspired':True,'bay_local':[8,-1]},indent=2))
print('BLUE_KANCIL_COMPLETE')
