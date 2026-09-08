"""Architectural hall rebuild with real window openings; previous masters preserved."""
import bpy,math,random,json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender';target=OUT/'chung-ling-campus-architectural.blend'
if target.exists():raise RuntimeError('Architectural master already exists; preserve it before rerunning.')
bpy.ops.wm.open_mainfile(filepath=str(OUT/'chung-ling-campus-refined.blend'))
scene=bpy.context.scene
source=(OUT/'scripts/build_campus.py').read_text();exec(compile(source[source.index('C=None;'):source.index('site=collection(')],'helpers','exec'))
# Retain old hall components but exclude them from the new architectural presentation.
for col in bpy.data.collections:
 if 'Dewan' in col.name or 'dewan' in col.name:
  for o in col.objects:
   if o.type!='EMPTY':o.hide_render=True;o.hide_set(True)
for o in scene.objects:
 if any(o.name.startswith(n) for n in ['Individual stage floorboard','Lectern edge trim','Microphone flexible cable','Stage timber joint','Stage access stair nosing']):o.hide_render=True;o.hide_set(True)
 if o.type=='LIGHT' and any(n in o.name for n in ['Dewan','Stage front','Mirror foyer']):o.hide_render=True
hall=collection('11 · Rebuilt dewan / photographic architectural study');use(hall,(7,-78),math.pi)
# All values are physical-scale procedural surfaces, not painted-on lighting.
def surface(name,color,rough,scale=35,strength=.12):
 m=mat(name,color,rough);n=m.node_tree.nodes;l=m.node_tree.links;p=n['Principled BSDF']
 coord=n.new('ShaderNodeNewGeometry');noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=scale;l.new(coord.outputs['Position'],noise.inputs['Vector'])
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=.006;l.new(noise.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs[0],p.inputs['Normal']);return m
plaster=surface('Hall / warm white painted plaster',(.76,.75,.69),.78)
panel=surface('Hall / pale honey acoustic panels',(.40,.31,.20),.67,28,.1)
joint=mat('Hall / panel shadow joints',(.095,.076,.047),.9)
floor=surface('Hall / polished green sports floor',(.055,.24,.17),.3,65,.045)
line=mat('Hall / aged ivory court paint',(.70,.71,.58),.55)
wood=surface('Hall / warm oak stage',(.36,.22,.105),.4,22,.08)
velvet=surface('Hall / theatre black velvet',(.009,.014,.012),.95,100,.06)
curtain=surface('Hall / woven teal curtains',(.08,.22,.20),.93,180,.14)
curtain.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.35
metal=mat('Hall / brushed aluminium',(.55,.58,.55),.28,.78)
clear=mat('Hall / actual transparent window glass',(.88,.94,.91),.07)
clear.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=1
clear.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=1.45
lamp=mat('Hall / fluorescent diffuser',(.84,.87,.8),.4);pp=lamp.node_tree.nodes['Principled BSDF'];pp.inputs['Emission Color'].default_value=(.93,.97,.86,1);pp.inputs['Emission Strength'].default_value=3
font=bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Arial Unicode.ttf')
def label(name,words,x,y,z,size,material,reverse=False):
 ob=text(name,words,x,y,z,size,material);ob.data.font=font;ob.data.extrude=.001
 if reverse:ob.rotation_euler.z+=math.pi
 return ob
# Floor with three parallel playing areas, transverse timber bands and thin painted lines.
box('Green assembly floor',24,.16,44,0,.30,-5,floor)
for z in [-18,-1,16]:box('Timber floor circulation band',23.6,.015,.8,0,.392,z,wood)
for x in [-7,0,7]:
 for zc in [-9.5,7.5]:
  for dx in [-3.05,3.05]:box('Badminton sideline',.035,.008,15.4,x+dx,.4,zc,line)
  for dz in [-7.7,-5.8,0,5.8,7.7]:box('Badminton cross line',6.1,.008,.035,x,.4,zc+dz,line)
  box('Service centre line',.035,.008,15.4,x,.4,zc,line)
# Genuine openings between structural piers: daylight and courtyard are visible through glass.
for side in [-1,1]:
 for z in range(-24,19,4):
  box('Full-height structural pier',.44,8.4,.36,side*11.9,4.6,z,plaster,bevel=.025)
 for z in range(-22,16,4):
  box('Window sill wall',.26,.48,3.6,side*11.94,.62,z,plaster,bevel=.012)
  box('Upper wall backing',.25,3.8,3.6,side*12,6.9,z,panel)
  box('Window sill',.52,.1,3.66,side*11.83,.91,z,plaster,bevel=.016)
  box('Glass pane / clear daylight opening',.018,3.45,3.52,side*11.97,2.7,z,clear)
  for dz in [-1.76,0,1.76]:box('Window aluminium upright',.13,3.52,.052,side*11.82,2.7,z+dz,plaster,bevel=.006)
  for yy in [1,2.15,3.3,4.45]:box('Window aluminium transom',.13,.052,3.56,side*11.82,yy,z,plaster,bevel=.006)
  for yy in [5.25,5.85,6.45,7.05,7.65,8.25]:box('Horizontal acoustic panel seam',.014,.018,3.52,side*11.855,yy,z,joint)
  # Fluid pleats with a slightly irregular lower hem.
  for edge in [-1,1]:
   vv=[];ff=[];cols=32;rows=18
   for j in range(rows+1):
    for i in range(cols+1):
     yy=.65+3.94*j/rows+.02*math.cos(i*.6)*(1-j/rows)
     zz=z+edge*1.56+(i/cols-.5)*.43
     xx=side*(11.57+.075*math.sin(i/cols*math.tau*5))
     vv.append(xyz(xx,yy,zz))
   for j in range(rows):
    for i in range(cols):k=j*(cols+1)+i;ff.append((k,k+1,k+cols+2,k+cols+1))
   ob=mesh('Hanging fabric / soft pleats',vv,ff,curtain)
   for f in ob.data.polygons:f.use_smooth=True
   mod=ob.modifiers.new('Fabric edge thickness','SOLIDIFY');mod.thickness=.004
  # Wall-mounted fan cage, motor and blades, with real circular wire geometry.
  cx=side*11.46;yy=6.05
  for rr in [.12,.21,.30]:tube('Fan concentric guard',[(cx,yy+rr*math.cos(a*math.tau/48),z+rr*math.sin(a*math.tau/48)) for a in range(49)],.008,metal)
  for a in range(12):
   th=a*math.tau/12;tube('Fan radial guard',[(cx,yy,z),(cx,yy+.30*math.cos(th),z+.30*math.sin(th))],.006,metal)
  sphere('Fan hub',cx,yy,z,(.08,.08,.08),metal)
  box('Speaker cabinet',.3,.6,.32,side*11.46,3.9,z-1.95,velvet,bevel=.035)
 box('Continuous gallery fascia',.5,.52,44,side*11.76,4.95,-5,plaster,bevel=.015)
 box('Continuous fluorescent luminaire',.10,.045,42,side*11.48,4.63,-5,lamp)
# A taller vaulted ceiling with narrow panel joints, not a flat slab.
for side in [-1,1]:
 for i in range(20):
  x=side*(.3+i*.6);height=10.65-abs(x)*.155
  ob=box('Vaulted ceiling panel',.602,.10,44,x,height,-5,plaster);ob.rotation_euler.y=side*math.atan(.155)
 for x0 in [0,4.5,9]:
  x=side*x0;box('Ceiling longitudinal beam',.13,.19,44,x,10.54-abs(x)*.155,-5,plaster)
for z in range(-24,18,2):
 for side in [-1,1]:tube('Ceiling panel cross joint',[(0,10.59,z),(side*11.8,8.76,z)],.006,joint)
for z in range(-22,17,4):
 ring('Recessed ceiling light trim',.16,10.49,0,z,metal,.025);sphere('Ceiling opal lens',0,10.48,z,(.135,.135,.032),lamp)
# Stage and proscenium, retaining the stage-facing photo's warm timber and dark backdrop.
box('Stage platform',23.5,.85,6,0,.805,-23,wood)
for row in range(24):
 for col in range(8):box('Stage oak floorboard',2.922,.025,.242,-10.25+col*2.93,1.245,-25.85+row*.25,wood,bevel=.004)
box('Stage rear wall',24,9.5,.25,0,5.1,-26.2,panel)
box('Black theatre backdrop',16.7,5.8,.12,0,4.2,-26,velvet)
for x in [-9.5,9.5]:box('Proscenium side',2.7,6.6,.65,x,4.65,-23.9,wood,bevel=.045)
box('Proscenium header',22,1.35,.75,0,7.45,-23.9,wood,bevel=.045)
label('Hall title','懷 澤 堂',0,7.24,-23.50,.65,gold)
for side in [-1,1]:
 for i in range(18):tube('Stage curtain folded velvet',[(side*(7.45+i*.045),1.25,-25.65),(side*(7.45+i*.045),6.8,-25.65)],.032,velvet)
 box('Stage display surround',1.95,1.3,.17,side*10.4,5.75,-23.51,velvet,bevel=.04)
 for j in range(3):box('Stage access tread',2,.22*(j+1),.55,side*10.4,.4+.11*(j+1),-19.35-j*.48,wood,bevel=.013)
box('Timber lectern',.92,1.03,.55,0,1.77,-22.55,wood,bevel=.025)
tube('Gooseneck microphone',[(.15,2.28,-22.55),(.15,2.56,-22.6),(.04,2.61,-22.53)],.012,dark)
# Rear gallery, lettering and two real side routes around the mirror foyer.
box('Rear acoustic gallery',24,4.6,.25,0,6.8,17,panel)
for yy in [4.6,5.2,5.8,6.4,7,7.6,8.2,8.8]:box('Rear gallery seam',23.7,.02,.012,0,yy,16.855,joint)
label('School motto','愛  吾  鍾  靈',0,5.02,16.82,.64,dark,True)
for x,w in [(-8.7,6.5),(0,4.5),(8.7,6.5)]:box('Rear entrance wall',w,4.2,.25,x,2.5,17,plaster)
for x in [-3.75,3.75]:box('Door opening lintel',2.8,.6,.3,x,4.3,17,plaster)
box('Foyer floor',10.6,.15,10,0,.31,22,plaster)
for side in [-1,1]:box('Foyer side wall',.24,4.2,10,side*5.3,2.5,22,plaster)
box('Foyer ceiling',10.6,.15,10,0,4.65,22,plaster)
box('Mirror partition',4.6,3.3,.35,0,2.05,22,wood)
mirror=bpy.data.objects['Dewan foyer mirror'];mirror.hide_render=False;mirror.hide_set(False)
for x in [-2.2,2.2]:box('Mirror timber upright',.085,2.85,.07,x,2.15,22.24,wood,bevel=.008)
for yy in [.73,3.57]:box('Mirror timber rail',4.5,.085,.07,0,yy,22.24,wood,bevel=.008)
# Directed daylight through window apertures; these are soft photographic fills.
lights=collection('12 · Architectural lighting')
def area(name,x,y,z,power,size,target):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);lights.objects.link(o);o.location=xyz(x,y,z);o.rotation_euler=(Vector(xyz(*target))-o.location).to_track_quat('-Z','Y').to_euler()
for side in [-1,1]:
 for z in [-18,-6,6]:area('Daylight through glazing',side*11.7,3.1,z,260,3,(0,1,z))
for z in [-20,-8,4,14]:area('Ceiling indirect fill',0,10,z,450,5,(0,0,z))
area('Stage wash',0,6.5,-20,420,5,(0,3,-25));area('Foyer fill',0,4.3,24,90,2,(0,1,22))
# Remove modelling overlays and relationship lines from saved workspaces.
for screen in bpy.data.screens:
 for ar in screen.areas:
  if ar.type=='VIEW_3D':
   space=ar.spaces.active;space.overlay.show_overlays=False;space.overlay.show_relationship_lines=False;space.shading.type='MATERIAL';space.region_3d.view_perspective='CAMERA'
scene.camera=bpy.data.objects['03 · Full dewan'];scene.camera.data.lens=23
scene.cycles.samples=64;scene.cycles.use_denoising=True;scene.cycles.device='CPU';scene.render.resolution_x=1600;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=.1
scene['architectural_pass']='Hall rebuilt with real window apertures, transparent glass, vaulted ceiling, fabric curtains, stage and foyer. Photo-inspired proportions, not a survey. Exterior remains an approximate campus reconstruction.'
notes=bpy.data.texts.new('ARCHITECTURAL PASS · read first');notes.write(scene['architectural_pass']+'\nViewport overlays disabled. F12 for a Cycles render. Original hall is retained hidden; new hall in collection 11. Original files preserved.\n')
exec(compile((OUT/'scripts/architectural_finishes.py').read_text(),'architectural_finishes','exec'))
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
print('ARCHITECTURAL_SAVED',flush=True)
r=OUT/'renders/architectural';r.mkdir(exist_ok=True)
for key,cam in [('hall','03 · Full dewan'),('hall-rear','10 · Hall looking back from stage'),('frontage','02 · Front corridors and clock')]:
 scene.camera=bpy.data.objects[cam];scene.cycles.samples=32;scene.render.resolution_percentage=75;scene.render.filepath=str(r/(key+'.png'));bpy.ops.render.render(write_still=True);print('RENDERED',key,flush=True)
print('ARCHITECTURAL_COMPLETE',flush=True)
