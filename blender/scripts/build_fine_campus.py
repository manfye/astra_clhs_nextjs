"""Import the live Three.js snapshot and make a separate, detailed Blender master.
Never overwrites the earlier hand-editable study. Run from Blender in background.
"""
import bpy, math, json, random, sys, hashlib
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2]
# Reuse the established coordinate/material/geometry helpers only, not its old scene.
source=(ROOT/'blender/scripts/build_campus.py').read_text()
exec(compile(source[:source.index("site=collection(")],'campus_helpers','exec'))
OUT=ROOT/'blender'
target=OUT/'chung-ling-campus-fine.blend'
if target.exists() and '--replace-fine-generated' not in sys.argv:
 raise RuntimeError('Fine master exists; use --replace-fine-generated for a deliberate regeneration.')
print('IMPORTING_CURRENT_CAMPUS',flush=True)
bpy.ops.import_scene.gltf(filepath=str(OUT/'source/current-campus.glb'),import_pack_images=True)
core=collection('01 · Synced campus / current Three.js geometry')
hallcol=collection('02 · Dewan / connected hall and mirror')
peoplecol=collection('03 · People / Yew and uniformed student')
sportcol=collection('04 · Activities / football and basketball')
detailcol=collection('05 · Fine architecture / editable additions')
naturecol=collection('06 · Fine planting / leaf clusters')
camcol=collection('07 · Cameras and lighting')
animcol=collection('08 · Animation notes')
def ancestry(ob):
 names=[];p=ob
 while p:names.append(p.name);p=p.parent
 return ' / '.join(names)
for ob in list(scene.objects):
 chain=ancestry(ob)
 col=hallcol if 'Dewan' in chain else peoplecol if ('Yew taking' in chain or 'Student in white' in chain) else sportcol if ('Penalty football' in chain or 'Basketball activity' in chain) else core
 for c in list(ob.users_collection):c.objects.unlink(ob)
 col.objects.link(ob)
 ob['source']='Current Three.js campus snapshot, user-revised 7 September 2026'
scene['accuracy']='Photo-inspired and user-corrected; approximate dimensions, not surveyed.'
scene['source_glb_sha256']=hashlib.sha256((OUT/'source/current-campus.glb').read_bytes()).hexdigest()
scene['feature_parity']='Connected dewan/foyer/mirror; 16 front classrooms + Discipline Room; 10 wing classrooms; gates/roads/barriers; bell; Form 6; Yew; uniformed avatar; sports props.'
print('IMPORTED',len(scene.objects),flush=True)
# Materials retain exported signs and colours. Add small-scale roughness and bump.
for material in bpy.data.materials:
 if not material.use_nodes:continue
 nodes=material.node_tree.nodes;p=next((n for n in nodes if n.type=='BSDF_PRINCIPLED'),None)
 if not p:continue
 color=p.inputs['Base Color'].default_value
 metallic=p.inputs['Metallic'].default_value
 if not p.inputs['Normal'].is_linked:
  noise=nodes.new('ShaderNodeTexNoise');noise.name='Fine surface grain';noise.inputs['Scale'].default_value=85 if metallic>.4 else 38
  bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.08 if metallic>.4 else .16;bump.inputs['Distance'].default_value=.004 if metallic>.4 else .012
  material.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height']);material.node_tree.links.new(bump.outputs['Normal'],p.inputs['Normal'])
 if metallic>.4:p.inputs['Roughness'].default_value=.25
 elif p.inputs['Base Color'].is_linked:p.inputs['Roughness'].default_value=.68
 else:p.inputs['Roughness'].default_value=.72
# Bevel architectural edges without subdividing already smooth organic meshes.
bevel_count=0
for ob in list(scene.objects):
 if ob.type!='MESH' or len(ob.data.polygons)>25000:continue
 if 'mirror' in ob.name.lower():continue
 if len(ob.data.polygons)>=8:
  mod=ob.modifiers.new('Fine edge highlights / non-destructive','BEVEL');mod.width=.012;mod.segments=3;mod.limit_method='ANGLE';mod.angle_limit=.55
  bevel_count+=1
# A physically reflective mirror, rather than the WebGL reflection render texture.
mirror=next(o for o in scene.objects if o.name.startswith('Dewan foyer mirror'))
mirrormat=mat('True silver mirror',(.93,.95,.94),.025,1)
mirror.data.materials.clear();mirror.data.materials.append(mirrormat)
mirror['description']='Physically reflective in Cycles; uniformed student placed in front.'
# Finer roof sheets: repeated tile courses on the mapped academic wings.
roofdetails=collection('Roof tile courses / hide independently',detailcol);use(roofdetails)
for x,z,w,d,h in [(7,-71,26,47,12.3),(-25,-43,39,11,12.3),(40,-42,44,12,12.3),(3,-15,124,11,8.5),(-37,16,50,9,8.5)]:
 if w>d:ww,dd=d,w;rot=math.pi/2
 else:ww,dd=w,d;rot=0
 use(roofdetails,(x,z),rot);rise=min(ww*.24,3.4)
 for side in [-1,1]:
  for row in range(1,max(2,int(ww/2/.42))):
   xx=side*row*.42;yy=h+rise*(1-abs(xx)/(ww/2))+.045
   tube('Overlapping tile course',[(xx,yy,-dd/2),(xx,yy,dd/2)],.027,rooflight)
  for j in range(int(dd/.48)+1):
   zz=-dd/2+j*.48;tube('Individual tile roll',[(side*ww/2,h+.06,zz),(0,h+rise+.06,zz)],.035,roofmat)
  tube('Rain gutter',[(side*(ww/2+.1),h-.1,-dd/2),(side*(ww/2+.1),h-.1,dd/2)],.1,steel)
  for zz in [-dd/2+.5,dd/2-.5]:tube('Rain downpipe',[(side*(ww/2+.1),h-.1,zz),(side*(ww/2+.2),.6,zz)],.055,steel)
use(detailcol)
# A single non-overlapping asphalt surface avoids coplanar road faces at junctions.
roads=[(-48,-214,10,8),(7,-212,142,6),(-62,-169.5,7,87),(-56,-128,19,6),(-50,-121,6,16),(66,-216.5,9,11)]
xs=sorted(set(x+side*w/2 for x,z,w,d in roads for side in [-1,1]))
zs=sorted(set(z+side*d/2 for x,z,w,d in roads for side in [-1,1]))
rv=[];rf=[]
for a,b in zip(xs,xs[1:]):
 for c,d in zip(zs,zs[1:]):
  if any(abs((a+b)/2-x)<w/2 and abs((c+d)/2-z)<depth/2 for x,z,w,depth in roads):
   i=len(rv);rv += [xyz(a,.487,c),xyz(a,.487,d),xyz(b,.487,d),xyz(b,.487,c)];rf.append((i,i+1,i+2,i+3))
mesh('Continuous asphalt / resolved road junctions',rv,rf,asphalt)
for x in range(-58,76,8):box('Road centre dash',3,.012,.09,x,.5,-212,white)
for z in range(-203,-132,8):box('Road centre dash',.09,.012,3,-62,.5,z,white)
# Fine flooring, thresholds and room fixtures in each front bay, keeping door openings clear.
front=[(left+2.2+i*4.6,wing*9+i+1) for wing,left in enumerate([-54,27]) for i in range(9 if wing==0 else 8)]
for x,n in front:
 room=collection(('Discipline Room' if n==10 else 'Front Classroom %02d'%n)+' / fine fixtures',detailcol);use(room)
 for xx in [x-2.17,x+2.17]:box('Interior plaster finish',.025,3.42,9.3,xx,2.24,-97.5,trim)
 for xx in [x-2.14,x+2.14]:box('Timber skirting',.025,.12,9.3,xx,.6,-97.5,wood,bevel=.005)
 for z in [-102.18,-92.82]:box('Skirting end',3.5,.12,.025,x-.4,.6,z,wood,bevel=.005)
 for j in range(16):box('Floor tile grout',4.4,.004,.009,x,.508,-102.1+j*.58,paving)
 for j in range(8):box('Floor tile grout',.009,.004,9.3,x-2.15+j*.58,.508,-97.5,paving)
 box('Light switch plate',.035,.14,.09,x+2.18,1.5,-101.8,white,bevel=.012)
 box('Power socket',.035,.085,.14,x-2.18,.8,-96.3,white,bevel=.008)
 for z in [-99,-95]:
  box('Fluorescent diffuser',.26,.08,1.1,x,3.93,z,white,bevel=.015)
  tube('Ceiling fan drop',[(x,3.94,z+.5),(x,3.65,z+.5)],.018,steel)
  sphere('Fan motor',x,3.6,z+.5,(.11,.11,.07),trim)
  for a in [0,2.094,4.189]:box('Fan blade',.66,.025,.13,x+.3*math.cos(a),3.58,z+.5+.3*math.sin(a),trim,angle=-a,bevel=.009)
 if n!=10:
  for dz in [-99.5,-97.5,-95.5]:
   for dx in [-.9,.9]:
    box('Exercise book',.25,.018,.32,x+dx,1.22,dz,white,angle=.12)
    box('Pencil',.006,.006,.17,x+dx+.18,1.22,dz,yellow)
 else:
  for k in range(7):box('Discipline filing folder',.055,.26,.2,x-1.75+k*.06,2.68,-93.15,[wood,glass,roofmat][k%3],bevel=.002)
# Dewan high-detail fittings and wood floor joints.
hallfine=collection('Dewan / acoustic panels, fittings, stage detail',detailcol);use(hallfine,(7,-78),math.pi)
for side in [-1,1]:
 for z in range(-22,17,4):
  for xx in [-.22,.22]:
   tube('Curtain tieback',[(side*11.44,1.8,z+1.45+xx),(side*11.36,1.8,z+1.55+xx)],.02,gold)
  for row in range(5):
   for col in range(9):
    box('Acoustic perforation',.01,.018,.018,side*11.66,5.8+row*.4,z-1.35+col*.3,dark)
  box('Exit wall plaque',.025,.18,.48,side*11.4,3.35,z,glass)
for x in [-10,-5,0,5,10]:
 for z in [-25,-23.5,-22,-20.5]:box('Stage timber joint',.009,.006,1.45,x,.865,z,dark)
for side in [-1,1]:
 for i in range(5):box('Stage access stair nosing',2,.025,.035,side*10.4,.23*(i+1),-19.5-i*.32,steel)
# Shared mesh foliage: finer leaf silhouettes, not more giant polygonal blobs.
use(naturecol);rng=random.Random(1407)
leafmat=mat('Fine tropical leaves',(.15,.29,.075),.8)
leafmesh=bpy.data.meshes.new('Leaf cluster / reusable mesh')
verts=[];faces=[]
for i in range(1200):
 a=rng.uniform(0,math.tau);u=rng.uniform(-1,1);r=rng.random()**(1/3)
 centre=Vector((math.sqrt(1-u*u)*math.cos(a),math.sqrt(1-u*u)*math.sin(a),u))*r
 tangent=Vector((math.cos(a),math.sin(a),.3)).normalized()*.04
 cross=Vector((-math.sin(a),math.cos(a),.4)).normalized()*.018
 j=len(verts);verts += [tuple(centre-tangent),tuple(centre+cross),tuple(centre+tangent),tuple(centre-cross)];faces.append((j,j+1,j+2,j+3))
leafmesh.from_pydata(verts,[],faces);leafmesh.materials.append(leafmat);leafmesh.update()
foliage_count=0
for ob in list(core.objects):
 if ob.type!='MESH' or len(ob.data.polygons)>2500:continue
 loc=ob.matrix_world.translation;dims=ob.dimensions
 if not(5<loc.z<18 and 2<max(dims)<15 and min(dims)>1.8):continue
 m=ob.active_material
 if not m or not m.use_nodes:continue
 bs=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
 if not bs:continue
 c=bs.inputs['Base Color'].default_value
 if c[1]<c[0]*1.05 or c[1]<c[2]*1.1:continue
 leavesob=bpy.data.objects.new('Fine tropical canopy %03d'%foliage_count,leafmesh);naturecol.objects.link(leavesob)
 leavesob.location=loc;leavesob.scale=Vector(dims)*.57;ob.scale*=.90;foliage_count+=1
 if foliage_count>=900:break
print('ADDED_DETAIL',bevel_count,'bevels',foliage_count,'fine canopies',flush=True)
# Real text labels and gentle snore animation replace browser-only sprites.
use(peoplecol)
yewname=text('Yew name','Yew',-58,2.05,-80.15,.2,dark)
for i in range(3):
 ob=text('Yew floating Z '+str(i),'z' if i<2 else 'Z',-57.8+i*.12,1.65+i*.22,-80.53,.11+i*.025,glass)
 base=ob.location.copy()
 for f,offset in [(1,0),(45,.14),(90,0),(135,.14),(180,0),(240,.14)]:
  ob.location=base+Vector((.06*offset,0,offset));ob.keyframe_insert('location',frame=f)
# Bell swings around its existing pivot (hang geometry remains independently editable).
pivot=next((o for o in scene.objects if o.name.startswith('Bell swing pivot')),None)
if pivot:
 pivot.rotation_mode='XYZ';base=pivot.rotation_euler.copy()
 for f,a in [(1,0),(8,.16),(18,-.13),(29,.1),(41,-.07),(54,.04),(70,0),(240,0)]:
  pivot.rotation_euler=base.copy();pivot.rotation_euler.y+=a;pivot.keyframe_insert('rotation_euler',frame=f)
# Animate the imported balls and goalkeeper themselves, preserving their materials.
penalty=next(o for o in scene.objects if o.name=='Penalty football and goalkeeper')
ball=next(o for o in penalty.children if o.type=='EMPTY' and len(o.children)==13)
keeper=next(o for o in penalty.children if o.type=='EMPTY' and len(o.children)==12)
ball.name='Penalty football / animated original'
keeper.name='Goalkeeper / animated original'
for f,pos in [(1,(0,.11,11)),(119,(0,.11,11)),(135,(1.2,1.8,5)),(155,(2,1,-.75)),(175,(2,.11,-.75)),(240,(2,.11,-.75))]:
 ball.location=(pos[0],-pos[2],pos[1]);ball.keyframe_insert('location',frame=f)
for f,x,a in [(1,0,0),(119,0,0),(135,-1.3,.25),(150,-2.5,.55),(175,-2.5,.55),(240,-2.5,.55)]:
 keeper.location=(x,-.15,0);keeper.rotation_euler.y=a;keeper.keyframe_insert('location',frame=f);keeper.keyframe_insert('rotation_euler',frame=f)
basketroot=next(o for o in scene.objects if o.name=='Basketball activity')
basket=next(o for o in basketroot.children if o.type=='EMPTY' and len(o.children)==4)
basket.name='Basketball / animated original'
for f,pos in [(1,(-6.3,.59,-9)),(179,(-6.3,.59,-9)),(180,(-6.3,1.8,-9)),(202,(-9.8,4.7,-9)),(220,(-13.34,3.05,-9)),(235,(-13.34,.59,-9)),(240,(-13.34,.59,-9))]:
 basket.location=(pos[0],-pos[2],pos[1]);basket.keyframe_insert('location',frame=f)
scene.frame_start=1;scene.frame_end=240;scene.render.fps=30
for name,frame in [('BELL RING',1),('FOOTBALL DEMO',120),('THREE POINT DEMO',180)]:scene.timeline_markers.new(name,frame=frame)
# Lighting and useful eye-level cameras.
use(camcol)
def camera(name,pos,target,lens=32):
 data=bpy.data.cameras.new(name);ob=bpy.data.objects.new(name,data);C.objects.link(ob);ob.location=xyz(*pos)
 ob.rotation_euler=(Vector(xyz(*target))-ob.location).to_track_quat('-Z','Y').to_euler();data.lens=lens;data.clip_end=3000;return ob
cameras={
 'campus':camera('01 · Whole school from front',(310,320,-430),(0,0,-20),38),
 'frontage':camera('02 · Front corridors and clock',(7,12,-170),(7,8,-105),36),
 'dewan':camera('03 · Full dewan',(7,2.15,-90),(7,3.2,-55),20),
 'mirror':camera('04 · Mirror and uniformed student',(9.2,2.08,-106),(7,1.5,-100),27),
 'discipline':camera('05 · Discipline Room',(29.2,2,-101.2),(29.2,1.6,-95),24),
 'yew':camera('06 · Yew napping',(-54.3,2.1,-78.2),(-58,1.4,-80.45),38),
 'bell':camera('07 · Bell monument',(-19,5,-53),(-30,5,-70),40),
 'gates':camera('08 · Front gates and road',(-48,10,-244),(-48,3,-215),30),
 'court':camera('09 · Covered court',(-7,2,151),(-25,3,129),22)}
def area(name,x,h,z,power,size,target=None):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;ob=bpy.data.objects.new(name,d);camcol.objects.link(ob);ob.location=xyz(x,h,z)
 if target:ob.rotation_euler=(Vector(xyz(*target))-ob.location).to_track_quat('-Z','Y').to_euler()
 return ob
for z in [-87,-75,-62]:area('Dewan ceiling soft light',7,9.3,z,950,7)
area('Stage front wash',7,6,-63,700,6,target=(7,3,-54))
area('Mirror foyer light',7,4,-102,150,3)
for x,n in front:area('Front room %02d light'%n,x,3.8,-97.5,90,2)
for x in [-57,68]:
 for z in [-82,-70,-58,-46,-34]:area('Wing classroom light',x,4,z,130,3)
sun_data=bpy.data.lights.new('Penang daylight','SUN');sun=bpy.data.objects.new('Penang daylight',sun_data);camcol.objects.link(sun)
sun.rotation_euler=(math.radians(24),math.radians(-25),math.radians(-35));sun_data.energy=2.1;sun_data.angle=.12
scene.world=bpy.data.worlds.new('Penang sky');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.64,.75,.86,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.45
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.cycles.device='CPU'  # Portable default; enable Metal interactively if available.
scene.render.resolution_x=1280;scene.render.resolution_y=800;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=.65;scene.camera=cameras['campus'];scene.frame_set(1)
scene['animations']='Frames 1-70 bell; Yew Zs across timeline; 120-175 football demo; 180-235 three-point demo. Game controls remain in Three.js.'
notes=bpy.data.texts.new('START HERE · detailed campus')
notes.write('CHUNG LING — CURRENT CAMPUS / FINE BLENDER MASTER\n\nImported from the current Three.js reconstruction, including all user corrections through Discipline Room and Yew.\nCollections separate source geometry, dewan, characters, games, fine detail, planting, cameras and animation.\nMirror uses physical metallic reflection. Render with Cycles.\n9 cameras are available. Timeline: bell 1-70; football demo 120-175; basketball 180-235; floating Zs throughout.\nThese are animation previews, not browser game logic. Blender Walk Navigation is available; no game collision controller is provided.\nThe source includes connected ground-floor rooms and hall. Upper floors and unreferenced blocks remain exterior studies, not invented surveyed interiors.\nBevels are non-destructive; procedural surface grain and additional tile courses, skirting, sockets, fans, foliage and fixtures increase close-up detail.\nDimensions and details remain interpretations. Existing original .blend preserved.\n')
for screen in bpy.data.screens:
 for ar in screen.areas:
  if ar.type=='VIEW_3D':
   ar.spaces.active.region_3d.view_distance=300;ar.spaces.active.region_3d.view_location=Vector((0,20,4));ar.spaces.active.clip_end=3000;ar.spaces.active.shading.type='MATERIAL'
# Validate the saved geometry before writing the new master.
mesh_count=0
for ob in scene.objects:
 if ob.type=='MESH':
  assert len(ob.data.vertices)>0,ob.name
  mesh_count+=1
assert mirror.active_material==mirrormat
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
report={'file':str(target),'objects':len(scene.objects),'meshes':mesh_count,'fine_canopies':foliage_count,'bevel_objects':bevel_count,'cameras':list(cameras),'source_sha256':scene['source_glb_sha256'],'blender':bpy.app.version_string,'animations':scene['animations'],'scope':'Current full-campus model with detailed known areas; unknown upper interiors remain exterior studies.'}
(OUT/'fine-build-report.json').write_text(json.dumps(report,indent=2))
print('FINE_MASTER_SAVED',json.dumps(report),flush=True)
renders=OUT/'renders/fine';renders.mkdir(parents=True,exist_ok=True)
for name in ['campus','dewan','mirror','discipline','yew','bell','gates','frontage','court']:
 scene.render.resolution_percentage=75;scene.cycles.samples=12
 scene.camera=cameras[name];scene.render.filepath=str(renders/(name+'.png'));print('RENDER_START',name,flush=True)
 bpy.ops.render.render(write_still=True);print('RENDER_DONE',name,flush=True)
print('FINE_BUILD_COMPLETE',flush=True)
