"""Original, approximate student anatomy and uniform; not a scan or a real person's likeness.
Separate rigged game asset and editable source. Front is Blender -Y / glTF +Z.
"""
import bpy, math, json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/game/student';OUT.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene;collection=bpy.data.collections.new('Student / shaped uniform and anatomy');scene.collection.children.link(collection)
parts=[];bindings={}
def material(name,color,rough=.6,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
skin=material('Warm skin',(.48,.285,.17),.48);skin.node_tree.nodes.get('Principled BSDF').inputs['Subsurface Weight'].default_value=.08
shirt=material('White cotton poplin',(.84,.835,.79),.85);seam=material('Cotton seams',(.65,.65,.60),.88)
green=material('Forest green twill shorts',(.035,.095,.053),.84);hem=material('Folded green twill',(.026,.066,.038),.82)
hair=material('Short dark hair',(.012,.009,.007),.62);hairline=material('Hair strand highlights',(.024,.019,.013),.65)
leather=material('Black school shoes',(.018,.019,.017),.4);sole=material('Rubber sole',(.014,.014,.012),.91)
white=material('Sock cotton',(.71,.72,.68),.9);eye=material('Eyes',(.6,.57,.49),.3);iris=material('Brown iris',(.04,.018,.009),.25);lips=material('Natural lip tone',(.30,.135,.09),.67);steel=material('Belt buckle',(.27,.28,.24),.3,.8)
def mesh(name,verts,faces,mat,bone):
 data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.materials.append(mat);data.update();o=bpy.data.objects.new(name,data);collection.objects.link(o);parts.append(o);bindings[o.name]=bone
 for f in data.polygons:f.use_smooth=True
 return o
def loft(name,rings,mat,bone,segments=24,fold=0):
 # Rings: z, x radius, y radius, x centre, y centre.
 verts=[]
 for row,(z,rx,ry,cx,cy) in enumerate(rings):
  for j in range(segments):
   t=2*math.pi*j/segments;wrinkle=1+fold*math.sin(t*5+row*.85)*math.sin(math.pi*row/(len(rings)-1));verts.append((cx+rx*math.cos(t)*wrinkle,cy+ry*math.sin(t)*wrinkle,z))
 faces=[]
 for row in range(len(rings)-1):
  for j in range(segments):a=row*segments+j;b=row*segments+(j+1)%segments;faces.append((a,b,b+segments,a+segments))
 faces.extend([tuple(reversed(range(segments))),tuple((len(rings)-1)*segments+j for j in range(segments))]);return mesh(name,verts,faces,mat,bone)
def ellipsoid(name,center,scale,mat,bone,segments=24,rings=12):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=center);o=bpy.context.object;o.name=name;o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 for col in list(o.users_collection):col.objects.unlink(o)
 collection.objects.link(o);o.data.materials.append(mat);parts.append(o);bindings[o.name]=bone
 for face in o.data.polygons:face.use_smooth=True
 return o
def line(name,points,r,mat,bone):
 data=bpy.data.curves.new(name,'CURVE');data.dimensions='3D';data.resolution_u=2;data.bevel_depth=r;data.bevel_resolution=2
 spline=data.splines.new('POLY');spline.points.add(len(points)-1)
 for v,p in zip(spline.points,points):v.co=(*p,1)
 o=bpy.data.objects.new(name,data);collection.objects.link(o);o.data.materials.append(mat);bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False);parts.append(o);bindings[o.name]=bone;return o
# Softly tapered torso with a neck opening, shoulder slope and a tucked hem.
loft('Shirt / torso',[(.98,.132,.076,0,.012),(1.04,.145,.082,0,.01),(1.12,.153,.084,0,.004),(1.22,.163,.083,0,0),(1.32,.181,.087,0,0),(1.38,.184,.08,0,0),(1.416,.116,.060,0,0),(1.425,.057,.048,0,0)],shirt,'spine',32,.022)
loft('Neck',[(1.39,.043,.041,0,0),(1.45,.046,.04,0,0),(1.49,.05,.042,0,-.003)],skin,'head')
loft('Head / jaw cheeks temples',[(1.455,.028,.032,0,-.01),(1.47,.044,.047,0,-.01),(1.50,.063,.06,0,0),(1.54,.077,.071,0,.002),(1.58,.082,.077,0,.003),(1.62,.079,.077,0,.005),(1.66,.074,.07,0,.009),(1.69,.053,.052,0,.014),(1.704,.012,.012,0,.013)],skin,'head',40)
# Nose bridge/tip, nostrils, lips and inset almond-scale eyes.
loft('Nose',[(1.552,.014,.005,0,-.077),(1.56,.018,.009,0,-.082),(1.568,.012,.014,0,-.085),(1.588,.008,.010,0,-.079),(1.608,.006,.004,0,-.073)],skin,'head',16)
for s in [-1,1]:
 ellipsoid('Nostril', (s*.009,-.089,1.554),(.004,.002,.002),lips,'head',16,8)
 ellipsoid('Eye opening',(s*.033,-.070,1.603),(.0155,.005,.0048),eye,'head')
 ellipsoid('Iris',(s*.033,-.0745,1.603),(.0044,.0016,.0044),iris,'head',20,10)
 ellipsoid('Pupil',(s*.033,-.0760,1.603),(.0023,.0009,.0026),hair,'head',12,6)
 ellipsoid('Catchlight',(s*.033-.0013,-.0769,1.6043),(.0008,.0004,.0008),eye,'head',8,4)
 line('Lower eyelid',[(s*.019,-.0715,1.602),(s*.029,-.074,1.599),(s*.039,-.072,1.600),(s*.047,-.068,1.602)],.0012,skin,'head')
 line('Upper eyelid',[(s*.018,-.072,1.603),(s*.026,-.075,1.608),(s*.039,-.073,1.607),(s*.048,-.068,1.603)],.0018,skin,'head')
 line('Eyebrow',[(s*.018,-.072,1.619),(s*.028,-.075,1.622),(s*.04,-.072,1.621),(s*.05,-.067,1.617)],.0026,hair,'head')
 ellipsoid('Ear',(s*.081,.005,1.574),(.015,.013,.026),skin,'head')
 line('Ear helix',[(s*.087,-.006,1.553),(s*.094,-.007,1.567),(s*.094,-.005,1.591),(s*.085,-.007,1.597)],.003,skin,'head')
ellipsoid('Lower lip',(0,-.0702,1.527),(.016,.0048,.0031),lips,'head',20,8)
line('Closed lips',[(-.020,-.066,1.53),(-.009,-.073,1.531),(0,-.075,1.529),(.009,-.073,1.531),(.020,-.066,1.53)],.0026,lips,'head')
# A swept crown shares its silhouette with the visible forehead fringe and sideburns.
def scalp(t,f,offset=0):
 front=max(0,-math.sin(t));part=math.cos(t+.38)
 edge=1.92-.66*front+.115*part*front+.035*math.cos(5*t)
 phi=.012+(edge-.012)*f
 volume=.004*front*(1-f*.42)
 return ((.087+offset)*math.sin(phi)*math.cos(t)-.003*(1-f),
         .009+(.084+volume+offset)*math.sin(phi)*math.sin(t),
         1.622+(.090+volume+offset)*math.cos(phi))
n=60
verts=[scalp(2*math.pi*j/n,row/10) for row in range(11) for j in range(n)]
faces=[(row*n+j,(row+1)*n+j,(row+1)*n+(j+1)%n,row*n+(j+1)%n) for row in range(10) for j in range(n)]
mesh('Side-parted crown',verts,faces,hair,'head')
for j in range(42):
 angle=2*math.pi*j/42
 points=[];quads=[]
 for k in range(11):
  f=.17+.87*k/10
  t=angle+.54*(1-f)
  width=.047*math.sin(math.pi*(k+.15)/10.35)**.6
  for dt,h in [(-width,.0008),(0,.0021),(width,.0008)]:
   points.append(scalp(t+dt,f,h))
  if k:
   i=k*3
   quads.extend([(i-3,i,i+1,i-2),(i-2,i+1,i+2,i-1)])
 mesh('Swept locks',points,quads,hairline if j%5==0 else hair,'head')
# Collar leaves, front placket, pocket, buttons, sleeves.
for s in [-1,1]:
 mesh('Point collar',[(s*.008,-.057,1.42),(s*.045,-.042,1.444),(s*.087,-.064,1.397),(s*.042,-.091,1.351)],[(0,1,2,3)],shirt,'spine')
 line('Collar topstitch',[(s*.01,-.06,1.419),(s*.043,-.089,1.358),(s*.082,-.066,1.397)],.001,seam,'spine')
# A raised pocket welt and a pen clip break up the flat white shirt front.
line('Pocket welt',[(.048,-.089,1.294),(.081,-.092,1.295),(.114,-.083,1.294)],.0018,seam,'spine')
line('Pocket pen',[(.092,-.086,1.292),(.093,-.085,1.310)],.0026,hair,'spine')
line('Pocket clip',[(.093,-.088,1.308),(.093,-.090,1.284)],.0011,steel,'spine')
line('Shirt placket',[(0,-.087,1.04),(0,-.089,1.20),(0,-.09,1.33),(0,-.079,1.40)],.007,shirt,'spine')
for z in [1.07,1.135,1.20,1.265,1.33,1.393]:ellipsoid('Shirt button',(0,-.096,z),(.003,.0018,.003),white,'spine',12,6)
mesh('Chest pocket',[(.048,-.087,1.295),(.115,-.081,1.295),(.111,-.088,1.223),(.082,-.092,1.212),(.05,-.092,1.223)],[(0,1,2,3,4)],shirt,'spine')
line('Pocket seam',[(.048,-.089,1.292),(.05,-.094,1.223),(.082,-.094,1.214),(.11,-.09,1.224),(.115,-.083,1.292)],.001,seam,'spine')
loft('Shorts / waist and seat',[(.87,.080,.040,0,.014),(.92,.143,.093,0,.014),(.95,.145,.096,0,.01),(1.005,.137,.083,0,.01),(1.025,.13,.078,0,.01)],green,'pelvis',32,.014)
loft('Waist belt',[(1.001,.14,.086,0,.01),(1.023,.135,.082,0,.01)],leather,'pelvis',32)
line('Belt buckle',[(-.013,-.077,1.004),(.013,-.077,1.004),(.013,-.077,1.021),(-.013,-.077,1.021),(-.013,-.077,1.004)],.002,steel,'pelvis')
for s in [-1,1]:
 suffix='L' if s==1 else 'R';thigh='thigh.'+suffix;shin='shin.'+suffix;foot='foot.'+suffix;upper='upper_arm.'+suffix;fore='forearm.'+suffix;hand='hand.'+suffix
 loft('Shorts / leg '+suffix,[(.68,.074,.077,s*.079,.008),(.71,.076,.079,s*.079,.009),(.79,.077,.084,s*.076,.01),(.89,.081,.091,s*.074,.013),(.94,.075,.088,s*.074,.014)],green,thigh,24,.028)
 loft('Shorts / turned hem '+suffix,[(.682,.075,.078,s*.079,.008),(.703,.077,.080,s*.079,.009)],hem,thigh)
 line('Trouser side seam '+suffix,[(s*.153,.016,.705),(s*.154,.018,.8),(s*.153,.016,.9)],.0012,hem,thigh)
 line('Slant pocket '+suffix,[(s*.112,-.067,.985),(s*.144,-.057,.902)],.002,hem,'pelvis')
 loft('Thigh '+suffix,[(.49,.047,.048,s*.083,-.008),(.54,.052,.052,s*.082,-.009),(.60,.062,.062,s*.08,-.001),(.7,.067,.067,s*.079,.005),(.79,.067,.068,s*.077,.007)],skin,thigh)
 loft('Calf and ankle '+suffix,[(.13,.026,.03,s*.083,.016),(.20,.028,.033,s*.083,.019),(.28,.039,.043,s*.083,.025),(.36,.046,.05,s*.084,.024),(.43,.039,.042,s*.083,.008),(.49,.047,.048,s*.083,-.008),(.52,.047,.048,s*.083,-.009)],skin,shin)
 loft('Sock '+suffix,[(.09,.03,.036,s*.083,.012),(.18,.03,.035,s*.083,.019),(.205,.031,.036,s*.083,.020),(.214,.032,.037,s*.083,.021)],white,shin)
 for z in [.203,.209]:loft('Sock rib '+suffix,[(z,.032,.037,s*.083,.02),(z+.0015,.032,.037,s*.083,.02)],white,shin,20)
 loft('Shoe upper '+suffix,[(.028,.048,.105,s*.083,-.033),(.044,.048,.104,s*.083,-.034),(.064,.046,.094,s*.083,-.03),(.083,.038,.069,s*.083,-.008),(.108,.030,.036,s*.083,.012),(.119,.028,.030,s*.083,.015)],leather,foot,32)
 loft('Shoe sole '+suffix,[(.006,.046,.103,s*.083,-.033),(.012,.05,.108,s*.083,-.033),(.028,.05,.108,s*.083,-.033),(.033,.048,.105,s*.083,-.033)],sole,foot,32)
 for j in range(4):line('Shoe lace '+suffix,[(s*.083-.022,-.04+j*.011,.106-j*.001),(s*.083+.022,-.034+j*.011,.107-j*.001)],.0018,leather,foot)
 loft('Shirt sleeve '+suffix,[(1.16,.063,.061,s*.22,0),(1.18,.064,.062,s*.22,0),(1.27,.071,.071,s*.205,0),(1.36,.068,.074,s*.175,0),(1.39,.047,.063,s*.15,0)],shirt,upper,24,.024)
 loft('Sleeve folded edge '+suffix,[(1.16,.064,.062,s*.22,0),(1.177,.065,.063,s*.22,0)],shirt,upper)
 loft('Upper arm '+suffix,[(1.09,.035,.037,s*.225,0),(1.16,.046,.045,s*.22,0),(1.25,.05,.049,s*.211,0)],skin,upper)
 loft('Forearm '+suffix,[(.86,.024,.025,s*.233,-.006),(.93,.03,.032,s*.231,-.004),(1.01,.039,.04,s*.229,0),(1.08,.037,.039,s*.225,0),(1.11,.035,.036,s*.225,0)],skin,fore)
 loft('Hand / palm '+suffix,[(.775,.026,.013,s*.235,-.012),(.805,.032,.017,s*.234,-.009),(.84,.028,.019,s*.233,-.007),(.865,.023,.024,s*.233,-.006)],skin,hand,20)
 for f in range(4):
  fx=s*(.214+f*.014);length=[.052,.065,.06,.046][f]
  loft('Finger '+suffix+str(f),[(.777-length,.005,.005,fx,-.021),(.787-length,.0065,.007,fx,-.020),(.762,.007,.008,fx,-.013),(.79,.0075,.009,fx,-.010)],skin,hand,12)
 loft('Thumb '+suffix,[(.784,.007,.008,s*.197,-.023),(.802,.010,.011,s*.194,-.018),(.825,.013,.014,s*.209,-.009)],skin,hand,12)
# Named deform rig with bone-based weights and a subtle looping idle.
arm=bpy.data.armatures.new('Student game skeleton');rig=bpy.data.objects.new('Student rig',arm);collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
bones={}
def bone(name,head,tail,parent=None):
 b=arm.edit_bones.new(name);b.head=head;b.tail=tail
 if parent:b.parent=arm.edit_bones[parent]
 bones[name]=[list(head),list(tail)];return b
bone('root',(0,0,0),(0,0,.2));bone('pelvis',(0,0,.88),(0,0,1.03),'root');bone('spine',(0,0,1.03),(0,0,1.4),'pelvis');bone('head',(0,0,1.4),(0,0,1.70),'spine')
for s in [-1,1]:
 suffix='L' if s==1 else 'R';bone('thigh.'+suffix,(s*.08,0,.94),(s*.083,-.008,.50),'pelvis');bone('shin.'+suffix,(s*.083,-.008,.50),(s*.083,.016,.13),'thigh.'+suffix);bone('foot.'+suffix,(s*.083,.016,.13),(s*.083,-.12,.04),'shin.'+suffix);bone('upper_arm.'+suffix,(s*.175,0,1.36),(s*.225,0,1.10),'spine');bone('forearm.'+suffix,(s*.225,0,1.10),(s*.233,-.006,.86),'upper_arm.'+suffix);bone('hand.'+suffix,(s*.233,-.006,.86),(s*.235,-.012,.77),'forearm.'+suffix)
bpy.ops.object.mode_set(mode='OBJECT')
for o in parts:
 group=o.vertex_groups.new(name=bindings[o.name]);group.add(list(range(len(o.data.vertices))),1,'REPLACE');mod=o.modifiers.new('Student skeleton','ARMATURE');mod.object=rig;o.parent=rig
# Consolidate by material while retaining skin weights: low draw-call cost.
for mat in [skin,shirt,seam,green,hem,hair,hairline,leather,sole,white,eye,iris,lips,steel]:
 batch=[o for o in collection.objects if o.type=='MESH' and o.data.materials[0]==mat]
 if not batch:continue
 bpy.ops.object.select_all(action='DESELECT')
 for o in batch:o.select_set(True)
 bpy.context.view_layer.objects.active=batch[0];bpy.ops.object.join();batch[0].name='Student / '+mat.name
# Unify overlapping skin volumes, smooth the joints, then restore deform weights
# from the original surface. This removes the toy-like separate limb caps.
skin_object=bpy.data.objects['Student / Warm skin']
source_skin=skin_object.copy();source_skin.data=skin_object.data.copy();collection.objects.link(source_skin);source_skin.name='Temporary skin weight source'
for mod in list(skin_object.modifiers):skin_object.modifiers.remove(mod)
bpy.ops.object.select_all(action='DESELECT');skin_object.select_set(True);bpy.context.view_layer.objects.active=skin_object
remesh=skin_object.modifiers.new('Continuous skin surface','REMESH');remesh.mode='VOXEL';remesh.voxel_size=.0025;remesh.use_smooth_shade=True;bpy.ops.object.modifier_apply(modifier=remesh.name)
smooth=skin_object.modifiers.new('Soften anatomical joins','SMOOTH');smooth.factor=.7;smooth.iterations=6;bpy.ops.object.modifier_apply(modifier=smooth.name)
decimate=skin_object.modifiers.new('Game topology budget','DECIMATE');decimate.ratio=.06;bpy.ops.object.modifier_apply(modifier=decimate.name)
transfer=skin_object.modifiers.new('Restore skeletal weights','DATA_TRANSFER');transfer.object=source_skin;transfer.use_vert_data=True;transfer.data_types_verts={'VGROUP_WEIGHTS'};transfer.vert_mapping='POLYINTERP_NEAREST';bpy.ops.object.modifier_apply(modifier=transfer.name)
modifier=skin_object.modifiers.new('Student skeleton','ARMATURE');modifier.object=rig
bpy.data.objects.remove(source_skin,do_unlink=True)
for frame,amount in [(1,0),(31,1),(61,0),(91,-.5),(121,0)]:
 for name in ['spine','head']:
  p=rig.pose.bones[name];p.rotation_mode='XYZ';p.rotation_euler.x=amount*(.006 if name=='spine' else -.004);p.rotation_euler.z=amount*(.036 if name=='head' else .009)
  p.keyframe_insert('rotation_euler',frame=frame)
 for suffix,side in [('L',1),('R',-1)]:
  p=rig.pose.bones['forearm.'+suffix];p.rotation_mode='XYZ'
  p.rotation_euler.x=.050+side*.024+amount*.014;p.keyframe_insert('rotation_euler',frame=frame)
scene.frame_start=1;scene.frame_end=121;scene.render.fps=30;scene.frame_set(1)
# Packed tangent normal weave shared by cotton and twill materials. A 4 cm
# repeating tile keeps fibres small; world-projected UVs avoid stretching.
image=bpy.data.images.new('Uniform fabric weave normal',width=256,height=256,alpha=False);image.colorspace_settings.name='Non-Color';pixels=[]
for iy in range(256):
 for ix in range(256):
  u=2*math.pi*64*ix/256;v=2*math.pi*64*iy/256
  nx=.1*math.cos(u)*(.7+.3*math.sin(v));ny=.1*math.cos(v)*(.7+.3*math.sin(u));normal=Vector((nx,ny,1)).normalized();pixels.extend((normal.x*.5+.5,normal.y*.5+.5,normal.z*.5+.5,1))
image.pixels=pixels;image.filepath_raw=str(OUT/'uniform-weave-normal.png');image.file_format='PNG';image.save();image.pack()
for mat in [shirt,seam,green,hem,white]:
 nodes=mat.node_tree.nodes;links=mat.node_tree.links;tex=nodes.new('ShaderNodeTexImage');tex.image=image;normal=nodes.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.35;links.new(tex.outputs['Color'],normal.inputs['Color']);links.new(normal.outputs[0],nodes.get('Principled BSDF').inputs['Normal'])
for obj in collection.objects:
 if obj.type!='MESH' or obj.data.materials[0] not in [shirt,seam,green,hem,white]:continue
 uv=obj.data.uv_layers.new(name='Uniform surface UV')
 for polygon in obj.data.polygons:
  dominant=max(range(3),key=lambda axis:abs(polygon.normal[axis]));axes=[axis for axis in range(3) if axis!=dominant]
  for index in polygon.loop_indices:
   point=obj.matrix_world@obj.data.vertices[obj.data.loops[index].vertex_index].co;uv.data[index].uv=(point[axes[0]]*25,point[axes[1]]*25)
rig.animation_data.action.name='Student breathing idle'

rig['character']='Generic fictional student. White short-sleeved shirt, green shorts, white socks and black school shoes.'
rig['rig_limitations']='Segment weights suit gentle idle; elbow, knee and shoulder deformation still needs dedicated animation cleanup.'
scene['scale']='metres; height approximately 1.71 m';scene['provenance']='Original procedural mesh study. No scanned or identified person.'
bpy.ops.object.select_all(action='DESELECT')
for o in collection.objects:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'student-game.glb'),export_format='GLB',use_selection=True,export_animations=True,export_extras=True,export_skins=True)
# Neutral studio setup is excluded from the GLB selection above.
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.use_denoising=True
scene.world=bpy.data.worlds.new('Student studio');scene.world.use_nodes=True;scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.3,.32,.34,1);scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.5
for name,location,power,size in [('Key',(-2,-3,4),400,3),('Fill',(2,-1,2),120,2),('Rim',(0,2,3),300,2)]:
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=location;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=200);floor=bpy.context.object;floor.name='Studio ground';floor.data.materials.append(material('Studio warm grey',(.18,.19,.18),.9))
d=bpy.data.cameras.new('Student inspection');camera=bpy.data.objects.new(d.name,d);scene.collection.objects.link(camera);camera.location=(2.5,-5,2.1);camera.rotation_euler=(Vector((0,0,.91))-camera.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=1.95;scene.camera=camera
scene.render.resolution_x=720;scene.render.resolution_y=960;scene.render.resolution_percentage=100
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':area.spaces.active.overlay.show_overlays=False;area.spaces.active.region_3d.view_perspective='CAMERA'
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'student-character.blend'),compress=True)
scene.render.filepath=str(OUT/'student-preview.png');bpy.ops.render.render(write_still=True)
report={'height_m':1.71,'bones':len(bones),'mesh_batches':sum(o.type=='MESH' for o in collection.objects),'triangles':sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in collection.objects if o.type=='MESH'),'glb_bytes':(OUT/'student-game.glb').stat().st_size,'limitations':'Generic original anatomy; segment weights need deformation cleanup for vigorous animations.'};(OUT/'report.json').write_text(json.dumps(report,indent=2));print(report)
