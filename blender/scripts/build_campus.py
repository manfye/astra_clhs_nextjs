"""Separate editable Blender study. Run with Blender --background --python this_file.
The browser app is never modified. Coordinates: Three (x,y,z) -> Blender (x,-z,y).
"""
import bpy, math, json, random, sys
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'blender'; DATA=json.loads((ROOT/'src/components/campus-data.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene; scene.unit_settings.system='METRIC'
scene['provenance']='OSM footprints; user-identified Form 6. Architecture, rooms, vegetation and heights are interpretive.'
scene['coordinate_mapping']='Blender XYZ = Three.js X,-Z,Y; metres; origin 5.4032 N, 100.2952 E'
C=None; origin=(0,0); yaw=0; cache={}
def collection(name,parent=None):
 c=bpy.data.collections.new(name); (parent or scene.collection).children.link(c); return c
def use(c,center=(0,0),angle=0):
 global C,origin,yaw
 C=c;origin=center;yaw=angle

def xyz(x,h,z):
 c,s=math.cos(yaw),math.sin(yaw)
 return (origin[0]+x*c+z*s,-(origin[1]-x*s+z*c),h)
def mat(name,color,rough=.65,metal=0,noise=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 n=m.node_tree.nodes;p=n.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if noise:
  tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=35
  bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=noise;bump.inputs['Distance'].default_value=.035
  m.node_tree.links.new(tex.outputs['Fac'],bump.inputs['Height']);m.node_tree.links.new(bump.outputs['Normal'],p.inputs['Normal'])
 return m
ivory=mat('Warm painted plaster',(.76,.72,.60),noise=.16);trim=mat('Cream concrete trim',(.88,.84,.72),noise=.12)
roofmat=mat('Fired terracotta',(.34,.105,.052),noise=.22);rooflight=mat('Terracotta tile ridges',(.45,.15,.077))
glass=mat('Green tinted glazing',(.095,.20,.17),.19,.28);frame=mat('Painted window frames',(.61,.68,.57),.38)
glass.node_tree.nodes.get('Principled BSDF').inputs['Transmission Weight'].default_value=.6
glass.node_tree.nodes.get('Principled BSDF').inputs['IOR'].default_value=1.45
steel=mat('Galvanised steel',(.43,.48,.47),.31,.7);gold=mat('Bell frame aged brass',(.52,.34,.095),.28,.68)
bronze=mat('Bell bronze',(.22,.13,.055),.27,.8);dark=mat('Dark metal',(.055,.071,.066),.4,.35)
wood=mat('Desk laminate',(.30,.17,.071),noise=.09);blue=mat('Blue classroom chairs',(.022,.22,.36),.38)
white=mat('Painted road lines',(.88,.85,.72));asphalt=mat('Asphalt fine grain',(.135,.15,.145),noise=.45)
paving=mat('Concrete paving',(.49,.47,.40),noise=.26);grass=mat('Tropical lawn',(.22,.31,.12),noise=.3)
leaves=[mat('Foliage '+str(i),c) for i,c in enumerate([(.09,.20,.055),(.16,.28,.065),(.22,.33,.10)])]
bark=mat('Tree bark',(.17,.115,.07),noise=.4);rubber=mat('Tyre rubber',(.018,.024,.023),noise=.15)
yellow=mat('Ochre columns',(.67,.46,.14));courtmat=mat('Court green',(.14,.30,.27),noise=.12)

def mesh(name,verts,faces,material):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();me.materials.append(material)
 ob=bpy.data.objects.new(name,me);C.objects.link(ob);return ob

def box(name,w,h,d,x,y,z,material,angle=0,bevel=0):
 key=(round(w,4),round(h,4),round(d,4),material.name,bevel)
 if key not in cache:
  verts=[(a*w/2,b*d/2,c*h/2) for a,b,c in [(-1,-1,-1),(-1,1,-1),(1,1,-1),(1,-1,-1),(-1,-1,1),(-1,1,1),(1,1,1),(1,-1,1)]]
  ob=mesh(name,verts,[(0,3,2,1),(4,5,6,7),(0,4,7,3),(1,2,6,5),(0,1,5,4),(3,7,6,2)],material);cache[key]=ob.data
 else: ob=bpy.data.objects.new(name,cache[key]);C.objects.link(ob)
 ob.location=xyz(x,y,z);ob.rotation_euler.z=yaw+angle
 if bevel:
  m=ob.modifiers.new('Soft real-world edges','BEVEL');m.width=bevel;m.segments=2
 return ob

def prism(name,points,height,base,material):
 pts=points[:-1] if points[0]==points[-1] else points
 n=len(pts);verts=[xyz(p[0],h,p[1]) for h in [base,base+height] for p in pts]
 return mesh(name,verts,[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],material)

def tube(name,points,r,material):
 curve=bpy.data.curves.new(name,'CURVE');curve.dimensions='3D';curve.resolution_u=2;curve.bevel_depth=r;curve.bevel_resolution=2
 sp=curve.splines.new('POLY');sp.points.add(len(points)-1)
 for p,co in zip(sp.points,points): p.co=(*xyz(*co),1)
 ob=bpy.data.objects.new(name,curve);C.objects.link(ob);curve.materials.append(material);return ob

def ring(name,r,h,x,z,material,thickness=.045):
 return tube(name,[(x+r*math.cos(i*math.tau/64),h,z+r*math.sin(i*math.tau/64)) for i in range(65)],thickness,material)
def sphere(name,x,h,z,scale,material):
 key=('sphere',material.name)
 if key not in cache:
  bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1);ob=bpy.context.object
  for col in list(ob.users_collection):col.objects.unlink(ob)
  C.objects.link(ob);ob.data.materials.append(material);cache[key]=ob.data
  for p in ob.data.polygons:p.use_smooth=True
 else:ob=bpy.data.objects.new(name,cache[key]);C.objects.link(ob)
 ob.name=name;ob.location=xyz(x,h,z);ob.scale=scale;return ob

def text(name,label,x,h,z,size,material,angle=0):
 cu=bpy.data.curves.new(name,'FONT');cu.body=label;cu.size=size;cu.align_x='CENTER';cu.extrude=.004
 ob=bpy.data.objects.new(name,cu);C.objects.link(ob);ob.location=xyz(x,h,z);ob.rotation_euler=(math.pi/2,0,yaw+angle);cu.materials.append(material);return ob

def gable(name,x,z,w,d,h):
 # Two sloped roof sheets, fascia and discrete ribs, individually editable.
 rise=min(w*.24,3)
 for side in [-1,1]:
  verts=[xyz(x+side*w/2,h,z-d/2),xyz(x,h+rise,z-d/2),xyz(x,h+rise,z+d/2),xyz(x+side*w/2,h,z+d/2)]
  ob=mesh(name+' roof sheet',verts,[(0,1,2,3)],roofmat);m=ob.modifiers.new('Roof thickness','SOLIDIFY');m.thickness=.12
  tube(name+' eave',[(x+side*w/2,h,z-d/2),(x+side*w/2,h,z+d/2)],.09,trim)
  for j in range(int(d/.65)+1):
   zz=z-d/2+j*.65;tube(name+' tile ridge',[(x+side*w/2,h+.07,zz),(x,h+rise+.07,zz)],.025,rooflight)
 tube(name+' ridge cap',[(x,h+rise+.1,z-d/2),(x,h+rise+.1,z+d/2)],.13,roofmat)

def inside(x,z,pts):
 odd=False
 for a,b in zip(pts,pts[1:]+pts[:1]):
  if (a[1]>z)!=(b[1]>z) and x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]:odd=not odd
 return odd

site=collection('01 · Site / mapped boundary and paths');use(site)
box('Surroundings',1500,.5,1500,0,-.5,0,paving)
prism('OSM school boundary',DATA['boundary'],.3,-.1,grass)
for w,d,x,z in [(8,365,-62,-28),(6,226,76,-100),(136,8,6,-115),(128,9,5,-25)]:box('Interpretive campus drive',w,.1,d,x,.25,z,paving)
for f in DATA['features']:
 if f.get('pitch') and not f.get('building'):prism('Mapped playing surface '+str(f['id']),f['points'],.05,.24,grass)

buildings=collection('02 · Campus buildings / OSM IDs')
for f in DATA['features']:
 if not f.get('building') or f['id'] in [276973515,276973517]:continue
 c=collection(('School ' if f['campus'] else 'Context ')+str(f['id']),buildings);use(c)
 h=(f.get('levels') or 2)*3.8
 ob=prism('Exterior shell',f['points'],h,.3,ivory if f['campus'] else paving);ob['osm_id']=str(f['id'])
 prism('Independent roof slab',f['points'],.23,h+.3,roofmat if f['campus'] else paving)
 if not f['campus']:continue
 for a,b in zip(f['points'],f['points'][1:]):
  dx,dz=b[0]-a[0],b[1]-a[1];length=math.hypot(dx,dz);ang=-math.atan2(dz,dx)
  if length<5:continue
  for floor in range(f.get('levels') or 2):
   box('Floor string course',length,.15,.3,(a[0]+b[0])/2,floor*3.8+3.65,(a[1]+b[1])/2,trim,ang)
   for k in range(1,int(length/3)):
    t=k/int(length/3);x,z=a[0]+dx*t,a[1]+dz*t
    box('Recessed glazing',1.6,1.6,.19,x,2+floor*3.8,z,glass,ang)
    box('Window sill',1.85,.1,.45,x,1.18+floor*3.8,z,trim,ang)
    box('Window mullion',.055,1.6,.24,x,2+floor*3.8,z,frame,ang)
    box('Window transom',1.6,.06,.24,x,2+floor*3.8,z,frame,ang)
 print('Built footprint',f['id'],flush=True)
# The browser uses illustrative pitched sections for this connected complex too.
use(collection('Pitched roof sections',buildings))
for x,z,w,d,h in [(7,-99,139,13,12.3),(7,-71,26,47,12.3),(-25,-43,39,11,12.3),(40,-42,44,12,12.3),(3,-15,124,11,8.5),(-37,16,50,9,8.5)]:
 if w>d:use(C,(x,z),math.pi/2);gable('Academic wing',0,0,d,w,h);use(C)
 else:gable('Academic wing',x,z,w,d,h)

six=collection('03 · FORM 6 / detailed editable architecture')
angle=math.atan2(16.12,43.12);center=(-51.9,79.8)
f=next(f for f in DATA['features'] if f['id']==276973517)
local=[((x-center[0])*math.cos(angle)-(z-center[1])*math.sin(angle),(x-center[0])*math.sin(angle)+(z-center[1])*math.cos(angle)) for x,z in f['points']]
use(collection('Floors / hide upper slab for interior',six),center,angle)
for h in [.32,4.1,7.9]:prism('Form 6 slab '+str(h),local,.17,h,trim)
use(collection('Walls with actual openings',six),center,angle)
for edge,(a,b) in enumerate(zip(local,local[1:])):
 dx,dz=b[0]-a[0],b[1]-a[1];length=math.hypot(dx,dz);ang=-math.atan2(dz,dx);bays=max(1,round(length/3.5));step=length/bays
 for level in range(2):
  base=.5+level*3.8
  for j in range(bays):
   t=(j+.5)/bays;x,z=a[0]+dx*t,a[1]+dz*t;door=(edge==7 and level==0 and j%3==0)
   box('Lintel',step,.75,.23,x,base+3.425,z,ivory,ang)
   if not door:
    box('Window sill wall',step,1,.23,x,base+.5,z,ivory,ang)
    box('Window glazing',step-.3,2.05,.06,x,base+2.025,z,glass,ang)
    box('Window transom',step-.3,.06,.3,x,base+2.05,z,frame,ang)
    box('Window mullion',.055,2.05,.3,x,base+2.025,z,frame,ang)
   else:
    # Unfilled opening, with a door leaf swung against the wall on the interior side.
    box('Open door leaf',1.15,2.8,.07,x-1,base+1.4,z,dark,ang+math.pi/2,bevel=.015)
   tt=j/bays;box('Wall pier',.28,3.8,.28,a[0]+dx*tt,base+1.9,a[1]+dz*tt,ivory,ang)
use(collection('Roof tiles / removable',six),center,angle)
gable('Form 6 long wing',1,0,14,44,8.15);gable('Form 6 cross wing',-14,.8,22,15,8.15)
use(collection('Corridor / columns / drainage',six),center,angle)
box('Walkway',3,.14,44,8.7,.38,0,paving);box('Canopy slab',3.5,.2,44,8.7,3.85,0,trim)
for z in range(-20,21,5):box('Ochre colonnade',.35,3.35,.35,10,2.1,z,yellow,bevel=.035)
for z in [-20,20]:tube('Rainwater downpipe',[(10.35,3.8,z),(10.35,.5,z)],.065,steel)
tube('Continuous gutter',[(10.4,3.86,-22),(10.4,3.86,22)],.09,steel)
text('Form 6 name board','FORM 6  /  TINGKATAN ENAM',7.35,4.65,0,.46,dark,math.pi/2)

# Classroom components are grouped per room and individually editable.
def desk(x,z):
 box('Desk / laminate top',.95,.055,.62,x,1.12,z,wood,bevel=.018)
 for xx in [-.39,.39]:
  for zz in [-.23,.23]:box('Desk / tubular leg',.035,.75,.035,x+xx,.72,z+zz,dark)
 box('Chair / blue seat',.43,.06,.42,x,.82,z+.58,blue,bevel=.025)
 box('Chair / curved back',.43,.37,.06,x,1.06,z+.78,blue,bevel=.035)
 for xx in [-.17,.17]:
  for zz in [.42,.74]:box('Chair / legs',.025,.43,.025,x+xx,.58,z+zz,dark)
rooms=collection('Ground floor teaching rooms / imagined layout',six)
for i,zz in enumerate([-14,-3,8]):
 use(collection('Room 6-'+str(i+1)+' / desks and fixtures',rooms),center,angle)
 if i:box('Internal partition',11.7,3.4,.13,1,2.2,zz-5.1,ivory)
 for x in [-2.5,0,2.5]:
  for z in [zz-2.5,zz-.8,zz+.9]:desk(x,z)
 box('Whiteboard',7,1.5,.08,1,2.55,zz-4.6,white,bevel=.025)
 box('Central display',2,1.2,.1,1,2.55,zz-4.5,dark,bevel=.025)
 box('Teacher table',1.7,.08,.75,1,1.15,zz-3.5,wood)
 for x in [-2,3.5]:
  tube('Ceiling fan spindle',[(x,3.95,zz),(x,3.55,zz)],.035,steel)
  sphere('Ceiling fan motor',x,3.5,zz,(.16,.16,.12),trim)
  for j in range(3):box('Fan blade',1.2,.03,.13,x,3.48,zz,trim,j*math.tau/3)
  box('Fluorescent batten',1.3,.06,.16,x,3.97,zz-2,white)
  lamp=bpy.data.lights.new('Classroom ceiling light','AREA');lamp.energy=180;lamp.shape='RECTANGLE';lamp.size=1.3;lamp.size_y=.2
  fixture=bpy.data.objects.new('Classroom ceiling light',lamp);C.objects.link(fixture);fixture.location=xyz(x,3.9,zz-2)

parking=collection('04 · Parking / separate vehicles and markings');use(parking,(-22,76),angle)
box('Asphalt parking surface',25,.1,38,0,.3,0,asphalt)
for side in [-1,1]:
 box('Parking curb',.22,.17,38,side*12.55,.35,0,paving,bevel=.03)
 box('Bay edge',.075,.015,36,side*5.5,.36,0,white)
 for z in range(-18,19,4):box('Bay stripe',6,.015,.075,side*8.5,.36,z,white)
for z in range(-15,16,5):box('Aisle dash',.09,.015,2,0,.36,z,white)
for i,(x,z) in enumerate([(-8,-13),(-8,-5),(-8,7),(-8,15),(8,-9),(8,3),(8,11)]):
 use(collection('Car '+str(i+1)+' / body glass wheels',parking),(-22,76),angle)
 paint=mat('Car paint '+str(i),[(.62,.65,.61),(.12,.21,.25),(.40,.085,.055)][i%3],.27,.3)
 box('Body',4.2,.6,1.8,x,.95,z,paint,bevel=.16);box('Passenger cabin',2.2,.67,1.58,x-.12,1.51,z,glass,bevel=.18)
 box('Roof',1.9,.08,1.53,x-.12,1.88,z,paint,bevel=.06)
 for xx in [-1.25,1.25]:
  for zz in [-.92,.92]:
   sphere('Tyre',x+xx,.68,z+zz,(.35,.14,.35),rubber);sphere('Alloy wheel',x+xx,.68,z+zz*1.05,(.19,.03,.19),steel)
 for xx in [-2.1,2.1]:box('Bumper',.1,.14,1.72,x+xx,.8,z,steel,bevel=.025)
 for zz in [-.62,.62]:box('Headlamp',.04,.14,.38,x+2.13,1.02,z+zz,white,bevel=.025)

sports=collection('05 · Covered courts / roof trusses hoops');use(sports,(-22.91,132.31),angle)
box('Court slab',46,.12,38,0,.32,0,courtmat)
for z in [-9,9]:
 for xx in [-13.5,13.5]:box('End line',.05,.02,14,xx,.4,z,white)
 for zz in [-7,7]:box('Sideline',27,.02,.05,0,.4,z+zz,white)
 box('Halfway line',.05,.02,14,0,.4,z,white);ring('Centre circle',1.8,.41,0,z,white,.025)
 for xx in [-15.6,15.6]:
  hx=xx+(1.9 if xx<0 else -1.9)
  tube('Hoop support',[(xx,.4,z),(xx,3.45,z),(hx,3.45,z)],.09,steel)
  box('Backboard',.08,1.1,1.8,hx,3.55,z,white)
  ring('Basket rim',.23,3.05,hx+(.35 if xx<0 else -.35),z,roofmat,.025)
for x in [-22,-13.2,-4.4,4.4,13.2,22]:
 for z in [-18,18]:tube('Steel column',[(x,.4,z),(x,9,z)],.16,steel)
 tube('Rafter',[(x,9,-19),(x,11.4,0),(x,9,19)],.085,steel)
 tube('Truss bottom chord',[(x,8.8,-19),(x,8.8,19)],.065,steel)
 for z in range(-18,18,3):tube('Truss diagonal',[(x,8.8,z),(x,11.4-abs(z+1.5)/19*2.4,z+1.5)],.035,steel)
roofcol=collection('Canopy sheets / hide for court interior',sports);use(roofcol,(-22.91,132.31),angle)
for sign in [-1,1]:
 ob=mesh('Corrugated canopy', [xyz(-23,11.4,0),xyz(23,11.4,0),xyz(23,9,sign*19),xyz(-23,9,sign*19)],[(0,1,2,3)],steel)
 for i in range(94):tube('Corrugation',[(i*.5-23,11.44,0),(i*.5-23,9.04,sign*19)],.025,steel)

bell=collection('06 · Iconic bell / crown frame bronze bell');use(bell,(-30,-70))
for r,h in [(3.7,.2),(3.1,.4),(2.5,.6)]:
 points=[(r*math.cos(i*math.tau/64),r*math.sin(i*math.tau/64)) for i in range(64)]
 prism('Circular step',points,.2,h,paving)
for j in range(4):
 a=j*math.pi/2+math.pi/4
 tube('Golden curved upright',[(r*math.cos(a),h,r*math.sin(a)) for r,h in [(1.85,.8),(1.2,3.2),(1.14,5.2),(1.6,8.4)]],.115,gold)
for r,h in [(2.15,9),(1.7,8.3),(1.26,6.95),(1.16,4.8),(1.22,4.3)]:ring('Crown ring',r,h,0,0,gold,.07)
for j in range(12):
 a=j*math.tau/12;cx,cz=1.9*math.cos(a),1.9*math.sin(a)
 tube('Crown loop',[(cx+.3*math.sin(a)*math.cos(t*math.tau/32),8.65+.3*math.sin(t*math.tau/32),cz-.3*math.cos(a)*math.cos(t*math.tau/32)) for t in range(33)],.03,gold)
tube('Bell hanger',[(0,7,0),(0,5.8,0)],.04,bronze)
profile=[(.09,1),(.18,.93),(.25,.85),(.27,.62),(.33,.4),(.48,.13),(.58,.07),(.58,0),(.48,.02),(.38,.17),(.23,.61),(.2,.83)]
verts=[xyz(r*math.cos(j*math.tau/64),4.95+h,r*math.sin(j*math.tau/64)) for r,h in profile for j in range(64)]
faces=[]
for k in range(len(profile)-1):
 for j in range(64):faces.append((k*64+j,k*64+(j+1)%64,(k+1)*64+(j+1)%64,(k+1)*64+j))
ob=mesh('Hollow lathed bronze bell',verts,faces,bronze)
for p in ob.data.polygons:p.use_smooth=True
sphere('Clapper',0,5.0,0,(.105,.105,.105),bronze)

facade=collection('07 · Clock tower / entrance frontage');use(facade,(7,-105.2),math.pi)
box('Clock tower',8,18,5,0,9.4,0,ivory,bevel=.045);box('Clock pediment',5.8,2.1,5.2,0,19.45,0,trim,bevel=.05)
box('Entrance canopy',9,.3,7,0,4.6,1,trim);text('School sign','CHUNG LING HIGH SCHOOL',0,4.8,4.55,.38,dark)
for x in [-2.85,2.85]:
 for h in [7,10.8,14]:box('Tower window',1.1,2,.12,x,h,2.58,glass)
# Clock face lies in the vertical facade plane.
tube('Clock rim',[(1.2*math.cos(t*math.tau/64),18.5+1.2*math.sin(t*math.tau/64),2.75) for t in range(65)],.055,gold)
box('Clock dark face',2.45,2.45,.05,0,18.5,2.7,dark)
for i in range(1,13):
 a=i*math.tau/12;text('Clock numeral '+str(i),str(i),.96*math.sin(a),18.42+.96*math.cos(a),2.78,.19,white)
tube('Hour hand',[(0,18.5,2.8),(-.45,18.8,2.8)],.04,white);tube('Minute hand',[(0,18.5,2.8),(.37,19.17,2.8)],.025,white)

landscape=collection('08 · Landscape / individual trees');use(landscape)
rng=random.Random(37)
for i in range(1600):
 x,z=rng.uniform(-82,82),rng.uniform(-220,228)
 if not inside(x,z,DATA['boundary']) or (z<-122 and -55<x<70):continue
 if any(inside(x,z,f['points']) for f in DATA['features']):continue
 if abs(x+62)<6 or abs(z+25)<8 or (-122<z<-103) or math.hypot(x+30,z+70)<8:continue
 dx,dz=x+22,z-76;px=dx*math.cos(angle)-dz*math.sin(angle);pz=dx*math.sin(angle)+dz*math.cos(angle)
 if abs(px)<33 and abs(pz)<26:continue
 if len(landscape.children)>=100:break
 use(collection('Rain tree '+str(len(landscape.children)+1),landscape))
 height=rng.uniform(7,11);r=rng.uniform(2.7,4.3)
 tube('Trunk',[(x,.3,z),(x+.2,height*.6,z)],.28,bark)
 for j in range(5):
  a=j*math.tau/5;ex,ez=x+math.cos(a)*r*.7,z+math.sin(a)*r*.7
  tube('Branch',[(x+.2,height*.5,z),(ex,height*.83,ez)],.095,bark)
  sphere('Leaf canopy',ex,height+rng.uniform(-.5,.7),ez,(r*.85,r*.75,r*.55),leaves[j%3])

use(collection('09 · Cameras and lighting'))
def camera(name,pos,target,lens=45):
 data=bpy.data.cameras.new(name);ob=bpy.data.objects.new(name,data);C.objects.link(ob);ob.location=xyz(*pos)
 ob.rotation_euler=(Vector(xyz(*target))-ob.location).to_track_quat('-Z','Y').to_euler();data.lens=lens;data.clip_end=2500;return ob
hero=camera('01 · Form 6 architectural overview',(38,52,145),(-39,2,80),46)
wide=camera('02 · Whole campus',(340,360,440),(0,0,-15),44)
camera('03 · Car park at eye level',(-17,1.9,89),(-42,3,70),24)
camera('04 · Bell courtyard',(-18,7,-52),(-30,4.5,-70),42)
sun_data=bpy.data.lights.new('Warm afternoon sun','SUN');sun=bpy.data.objects.new('Warm afternoon sun',sun_data);C.objects.link(sun);sun.rotation_euler=(math.radians(25),math.radians(-30),math.radians(-30));sun_data.energy=2.3;sun_data.angle=.12
scene.world=bpy.data.worlds.new('Penang soft sky');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.61,.73,.82,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.65
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.render.resolution_x=1440;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.camera=hero
# Save a useful material viewport, with the hero camera selected for an immediate render.
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   area.spaces.active.region_3d.view_distance=145;area.spaces.active.region_3d.view_location=Vector((-39,-80,3));area.spaces.active.clip_end=2500
   area.spaces.active.shading.type='MATERIAL'
readme=bpy.data.texts.new('START HERE · model notes')
readme.write('CHUNG LING / BLENDER ARCHITECTURAL STUDY\n\nSeparate from the Three.js viewer. Units: metres.\n\nCollections 01–09 separate site, mapped buildings, detailed Form 6, cars, court, bell, clock tower, trees, lighting.\nHide Form 6 roof and upper slabs to edit its ground-floor furniture and real wall openings.\nRepeated components share mesh data. Object > Relations > Make Single User before unique mesh edits.\n\nSOURCE: OpenStreetMap footprint IDs, user photos and user-identified Form 6 area.\nNOT SURVEYED: heights, roofs, partitions, doors, furnishings, parking and trees.\nOnly Form 6 receives a hollow detailed shell in this first Blender version. Other academic buildings remain massing.\nNo navigation controller, stairs or collision mesh is supplied. Three.js is untouched.\n')
OUT.mkdir(exist_ok=True);(OUT/'renders').mkdir(exist_ok=True)
path=OUT/'chung-ling-campus.blend'
if path.exists() and '--overwrite-generated' not in sys.argv:raise RuntimeError('Refusing to overwrite a Blender file that may contain manual edits. Use a new filename or --overwrite-generated.')
bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
report={'blender':bpy.app.version_string,'objects':len(scene.objects),'collections':len(bpy.data.collections),'mesh_objects':sum(o.type=='MESH' for o in scene.objects),'cameras':[o.name for o in scene.objects if o.type=='CAMERA'],'file':str(path),'notes':'Editable approximate model, not surveyed; Three.js untouched.'}
(OUT/'build-report.json').write_text(json.dumps(report,indent=2))
print('BUILD_REPORT',json.dumps(report),flush=True)
scene.render.filepath=str(OUT/'renders/form-six.png');bpy.ops.render.render(write_still=True)
scene.camera=wide;scene.render.resolution_x=1440;scene.render.resolution_y=1000;scene.render.filepath=str(OUT/'renders/campus-overview.png');bpy.ops.render.render(write_still=True)
print('BLENDER_BUILD_COMPLETE',flush=True)
