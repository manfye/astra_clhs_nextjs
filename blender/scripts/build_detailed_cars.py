"""Original generic compact sedan, instanced into the seven existing parking bays."""
import bpy,math,json,sys
from pathlib import Path
from mathutils import Vector,Matrix
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/game/cars';OUT.mkdir(exist_ok=True)
if (ROOT/'blender/chung-ling-campus-cars.blend').exists() and '--replace-generated' not in sys.argv:raise RuntimeError('Car master exists. Preserve manual edits before --replace-generated.')
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
collection=bpy.data.collections.new('Detailed compact sedan');scene.collection.children.link(collection)
def material(name,color,rough=.5,metal=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
paint=material('Car / metallic slate blue',(.095,.19,.245),.25,.48);p=paint.node_tree.nodes['Principled BSDF'];p.inputs['Coat Weight'].default_value=.65;p.inputs['Coat Roughness'].default_value=.15
rubber=material('Car / tyre rubber',(.013,.015,.016),.88);trim=material('Car / satin black trim',(.014,.02,.023),.5);alloy=material('Car / machined alloy',(.43,.46,.47),.25,.85);brake=material('Car / brake steel',(.17,.18,.18),.56,.75)
glass=material('Car / tinted glazing',(.065,.095,.105),.13,.05);glass.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=.38;glass.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=1.45
tail=material('Car / red lamp lens',(.35,.014,.012),.24);lens=material('Car / headlamp lens',(.66,.73,.73),.19,.25);upholstery=material('Car / charcoal upholstery',(.027,.034,.038),.92)
parts=[]
def register(o,name,mat):
 o.name=name
 for col in list(o.users_collection):col.objects.unlink(o)
 collection.objects.link(o);o.data.materials.append(mat);parts.append(o);return o
def mesh(name,verts,faces,mat,smooth=False):
 d=bpy.data.meshes.new(name);d.from_pydata(verts,[],faces);d.update();o=bpy.data.objects.new(name,d);collection.objects.link(o);d.materials.append(mat);parts.append(o)
 for f in d.polygons:f.use_smooth=smooth
 return o
def box(name,location,scale,mat,bevel=.015):
 bpy.ops.mesh.primitive_cube_add(size=1,location=location);o=register(bpy.context.object,name,mat);o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:mod=o.modifiers.new('Pressed edge radius','BEVEL');mod.width=bevel;mod.segments=3
 return o
def line(name,points,radius,mat):
 d=bpy.data.curves.new(name,'CURVE');d.dimensions='3D';d.bevel_depth=radius;d.bevel_resolution=2;s=d.splines.new('POLY');s.points.add(len(points)-1)
 for a,p in zip(s.points,points):a.co=(*p,1)
 o=bpy.data.objects.new(name,d);collection.objects.link(o);d.materials.append(mat);parts.append(o);return o
def cylinder(name,location,radius,depth,mat):
 bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=radius,depth=depth,location=location,rotation=(math.pi/2,0,0));o=register(bpy.context.object,name,mat)
 for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
 return o
# Continuous pressed-metal shoulder/bonnet/trunk profile with real wheel openings.
sections=[(-2.10,.71,.72),(-2.04,.82,.84),(-1.80,.86,.89),(-1.45,.875,.91),(-1.10,.88,.94),(-.55,.885,.95),(.15,.885,.95),(.70,.88,.94),(1.06,.875,.91),(1.60,.86,.87),(1.98,.82,.81),(2.12,.72,.72)]
verts=[];faces=[]
for x,w,h in sections:
 for y,z in [(-.8*w,.27),(-w,.35),(-w,.65),(-.94*w,h-.06),(-.76*w,h),(.76*w,h),(.94*w,h-.06),(w,.65),(w,.35),(.8*w,.27)]:verts.append((x,y,z))
for i in range(len(sections)-1):
 for j in range(10):a=i*10+j;b=i*10+(j+1)%10;faces.append((a,b,b+10,a+10))
faces.extend([tuple(reversed(range(10))),tuple((len(sections)-1)*10+j for j in range(10))]);body=mesh('Sedan / sculpted body shell',verts,faces,paint,True)
for x in [-1.30,1.30]:
 bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.375,depth=2.4,location=(x,0,.335),rotation=(math.pi/2,0,0));cutter=bpy.context.object;mod=body.modifiers.new('Open wheel arch','BOOLEAN');mod.operation='DIFFERENCE';mod.object=cutter;bpy.context.view_layer.objects.active=body;bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cutter,do_unlink=True)
bevel=body.modifiers.new('Body panel softened edges','BEVEL');bevel.width=.025;bevel.segments=3
weighted=body.modifiers.new('Body panel weighted normals','WEIGHTED_NORMAL');weighted.keep_sharp=True
# Roof is bowed across the width and slopes down toward both windscreens.
roof=[];faces=[]
for i in range(9):
 x=-.79+i*1.18/8
 for j in range(13):y=-.70+j*1.4/12;z=1.414+.045*(1-(y/.70)**2)-.018*((x+.2)/.65)**2;roof.append((x,y,z))
for i in range(8):
 for j in range(12):a=i*13+j;faces.append((a,a+1,a+14,a+13))
o=mesh('Sedan / curved roof',roof,faces,paint,True);o.modifiers.new('Roof metal thickness','SOLIDIFY').thickness=.024
for side in [-1,1]:
 def sy(points):return [(x,side*y,z) for x,y,z in points]
 front=sy([(.98,.826,.94),(.37,.688,1.39),(-.19,.703,1.397),(-.19,.843,.94)])
 rear=sy([(-.28,.843,.94),(-.28,.703,1.397),(-.76,.693,1.388),(-1.38,.822,.94)])
 for name,points in [('front door glass',front),('rear door glass',rear)]:
  mesh('Sedan / '+name,points,[(0,1,2,3)],glass);line('Window rubber seal',points+[points[0]],.014,trim)
 line('Painted A pillar',sy([(1.04,.83,.91),(.39,.69,1.39)]),.025,paint)
 line('Painted rear pillar',sy([(-1.48,.83,.91),(-.78,.685,1.38)]),.040,paint)
 mesh('Sedan / B pillar',sy([(-.195,.85,.93),(-.195,.71,1.418),(-.275,.71,1.418),(-.275,.85,.93)]),[(0,1,2,3)],trim)
 line('Window belt trim',sy([(-1.44,.858,.928),(-.7,.895,.947),(.3,.895,.947),(1.01,.862,.927)]),.012,alloy)
 for points in [[(-.24,.89,.92),(-.24,.896,.40),(.63,.89,.40),(.80,.88,.85)], [(-.30,.891,.92),(-.30,.896,.40),(-.87,.89,.40),(-1.07,.88,.75)]]:line('Door panel shut line',sy(points),.0035,trim)
 for x in [.0,-.93]:box('Door pull handle',(x,side*.894,.83),(.16,.032,.027),alloy,.012)
 line('Side mirror stalk',sy([(.71,.82,1.03),(.68,1.00,1.01)]),.018,trim)
 box('Wing mirror housing',(.64,side*1.025,1.035),(.20,.14,.11),paint,.05)
 box('Wing mirror glass',(.543,side*1.025,1.04),(.012,.10,.074),alloy,.015)
 line('Side sill skirt',sy([(-.85,.89,.29),(.86,.89,.29)]),.025,trim)
# Slightly curved front and rear glass surfaces, framed all around.
for name,a,b in [('Windscreen',(.99,.827,.946),(.37,.684,1.391)),('Rear windscreen',(-1.41,.823,.945),(-.775,.686,1.388))]:
 vs=[];fs=[]
 for row in range(6):
  t=row/5;x=a[0]*(1-t)+b[0]*t;w=a[1]*(1-t)+b[1]*t;z=a[2]*(1-t)+b[2]*t
  for j in range(13):q=-1+2*j/12;vs.append((x+(1-q*q)*(.025 if name=='Windscreen' else -.02),w*q,z+.014*(1-q*q)))
 for row in range(5):
  for j in range(12):k=row*13+j;fs.append((k,k+1,k+14,k+13))
 mesh(name,vs,fs,glass,True)
 for row in [0,5]:line(name+' seal',vs[row*13:(row+1)*13],.013,trim)
for side in [-1,1]:line('Windscreen wiper',[(.98,side*.13,.966),(.88,side*.40,1.04),(.83,side*.59,1.07)],.007,trim)
# Cabin furnishings remain visible behind real tinted glazing.
box('Interior floor',(0,0,.45),(2.65,1.44,.14),trim,.02)
box('Dashboard',(.68,0,.92),(.37,1.48,.20),upholstery,.07)
for x in [-.17,-.86]:
 for side in [-1,1]:
  box('Seat cushion',(x,side*.38,.63),(.48,.51,.15),upholstery,.07)
  seat=box('Seat backrest',(x-.22,side*.38,.91),(.13,.51,.56),upholstery,.065);seat.rotation_euler.y=-.12
  box('Seat head restraint',(x-.24,side*.38,1.21),(.12,.28,.17),upholstery,.04)
line('Steering wheel',[(.57,.39+.14*math.cos(i*math.tau/32),1.01+.14*math.sin(i*math.tau/32)) for i in range(33)],.017,trim)
# Lathed tyre profiles, open alloy spokes, brake discs, studs and tread grooves.
for x in [-1.30,1.30]:
 for side in [-1,1]:
  y=side*.84;z=.335;profile=[(-.10,.23),(-.113,.285),(-.09,.324),(-.065,.335),(.065,.335),(.09,.324),(.113,.285),(.10,.23)];vs=[];fs=[]
  for offset,r in profile:
   for j in range(48):a=j*math.tau/48;vs.append((x+r*math.cos(a),y+offset,z+r*math.sin(a)))
  for row in range(len(profile)):
   for j in range(48):a=row*48+j;b=row*48+(j+1)%48;c=((row+1)%len(profile))*48+(j+1)%48;d=((row+1)%len(profile))*48+j;fs.append((a,b,c,d))
  mesh('Tyre / shaped sidewall and tread',vs,fs,rubber,True)
  for offset in [-.045,.045]:line('Tyre circumferential groove',[(x+.336*math.cos(i*math.tau/64),y+offset,z+.336*math.sin(i*math.tau/64)) for i in range(65)],.0045,trim)
  cylinder('Brake disc',(x,y+side*.080,z),.198,.02,brake)
  outer=y+side*.119
  line('Alloy rim lip',[(x+.224*math.cos(i*math.tau/48),outer,z+.224*math.sin(i*math.tau/48)) for i in range(49)],.015,alloy)
  cylinder('Wheel centre hub',(x,outer,z),.055,.028,alloy)
  for spoke in range(5):
   a=spoke*math.tau/5;vs=[]
   for r,angle in [(.045,a-.3),(.212,a-.10),(.214,a+.10),(.05,a+.3)]:vs.append((x+r*math.cos(angle),outer,z+r*math.sin(angle)))
   o=mesh('Alloy swept spoke',vs,[(0,1,2,3)],alloy);o.modifiers.new('Spoke depth','SOLIDIFY').thickness=.018
   cylinder('Wheel nut',(x+.033*math.cos(a),outer+side*.018,z+.033*math.sin(a)),.007,.01,brake)
# Front/rear fascias with individual grille slats and lamp elements.
box('Front lower air intake',(2.105,0,.48),(.052,1.18,.22),trim,.045)
for i in range(7):box('Grille horizontal slat',(2.139,0,.415+i*.025),(.012,1.07,.008),brake,.003)
for side in [-1,1]:
 box('Headlamp surround',(2.105,side*.53,.675),(.04,.35,.13),trim,.04)
 box('Headlamp lens',(2.13,side*.53,.675),(.012,.31,.085),lens,.025)
 line('Daylight running strip',[(2.14,side*.39,.699),(2.14,side*.67,.699)],.01,lens)
 box('Tail lamp surround',(-2.09,side*.53,.67),(.04,.33,.125),trim,.035)
 box('Red tail lamp',(-2.116,side*.53,.67),(.014,.285,.085),tail,.028)
 box('Rear bumper reflector',(-2.10,side*.68,.44),(.02,.17,.035),tail,.01)
for x in [-2.11,2.145]:
 box('Registration plate mount',(x,0,.64),(.019,.49,.112),trim,.009)
 for yy in [-.20,.20]:box('Plate fixing',(x+(.012 if x>0 else -.012),yy,.665),(.008,.01,.01),alloy,.002)
box('Rear bumper lower trim',(-2.08,0,.39),(.045,1.25,.105),trim,.026)
line('Bonnet panel gap',[(1.05,-.75,.915),(1.80,-.71,.864),(1.95,0,.83),(1.80,.71,.864),(1.05,.75,.915)],.003,trim)
mesh('Roof antenna fin',[(-.70,-.025,1.45),(-.55,-.025,1.45),(-.64,-.012,1.55),(-.70,.025,1.45),(-.55,.025,1.45),(-.64,.012,1.55)],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)],paint)
# Convert and apply geometric modifiers once, shared by every parked instance.
bpy.ops.object.select_all(action='DESELECT')
for o in list(collection.objects):
 o.select_set(True);bpy.context.view_layer.objects.active=o
 if o.type=='CURVE':bpy.ops.object.convert(target='MESH')
 else:
  for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
 o.select_set(False)
for o in collection.objects:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'compact-sedan.glb'),export_format='GLB',use_selection=True,export_animations=False,export_extras=True)
# Neutral studio render for silhouette and construction inspection.
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.use_denoising=True
scene.world=bpy.data.worlds.new('Car studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.3,.32,.34,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.5
for location,power,size in [((1,-4,6),700,5),((-4,2,4),500,4),((4,3,3),300,3)]:
 d=bpy.data.lights.new('Studio area','AREA');d.energy=power;d.shape='DISK';d.size=size;o=bpy.data.objects.new(d.name,d);scene.collection.objects.link(o);o.location=location;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=200);bpy.context.object.data.materials.append(material('Studio ground',(.16,.17,.17),.9))
d=bpy.data.cameras.new('Car detail');camera=bpy.data.objects.new(d.name,d);scene.collection.objects.link(camera);camera.location=(6,-6,3.5);camera.rotation_euler=(Vector((0,0,.7))-camera.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=5.7;scene.camera=camera;scene.render.resolution_x=1100;scene.render.resolution_y=720;scene.render.resolution_percentage=100
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'compact-sedan.blend'),compress=True);scene.render.filepath=str(OUT/'car-preview.png');bpy.ops.render.render(write_still=True)
# Place linked geometry at the original seven parking transforms.
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender/chung-ling-campus-hall-finishes.blend'))
with bpy.data.libraries.load(str(OUT/'compact-sedan.blend'),link=False) as (src,dst):dst.collections=['Detailed compact sedan']
asset=dst.collections[0];cars=bpy.data.collections.new('17 · Detailed parked cars');bpy.context.scene.collection.children.link(cars)
old_names=['Node_471','Node_480','Node_489','Node_498','Node_507','Node_516','Node_525'];colors=[(.66,.65,.59),(.10,.19,.24),(.28,.065,.042),(.43,.47,.44),(.7,.69,.64),(.08,.10,.115),(.18,.28,.32)];placements=[]
for index,(name,color) in enumerate(zip(old_names,colors)):
 old=bpy.data.objects[name];assert old.parent.name=='Node_467' and len(old.children)==8, 'Source car hierarchy changed';matrix=old.matrix_world.copy();matrix.translation.z=.37
 for obj in old.children_recursive:obj.hide_render=True;obj.hide_set(True)
 root=bpy.data.objects.new('Detailed parked sedan '+str(index+1),None);cars.objects.link(root);root.matrix_world=matrix
 vehicle_paint=bpy.data.materials['Car / metallic slate blue'].copy();vehicle_paint.name='Car paint / parked '+str(index+1);vehicle_paint.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*color,1)
 for part in asset.objects:
  clone=part.copy();clone.data=part.data
  if any(m and m.name.startswith('Car / metallic slate blue') for m in part.data.materials):clone.data=part.data.copy();clone.data.materials[0]=vehicle_paint
  cars.objects.link(clone);clone.parent=root;clone.matrix_basis=part.matrix_basis.copy()
 placements.append({'old_root':name,'position':[matrix.translation.x,matrix.translation.z,-matrix.translation.y]})
bpy.context.scene['car_pass']='Seven generic compact sedans, preserving existing parking bay transforms. Curved panels, cut wheel wells, alloy spokes, tyres, tinted glazing, seats, lamps, mirrors and seams. Original design, not surveyed vehicle models.'
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender/chung-ling-campus-cars.blend'),compress=True)
(OUT/'report.json').write_text(json.dumps({'vehicles':7,'placements':placements,'source':'Original generic sedan design','glb_bytes':(OUT/'compact-sedan.glb').stat().st_size},indent=2));print('CARS_COMPLETE')
