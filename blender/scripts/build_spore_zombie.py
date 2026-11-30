"""A fictional fungal zombie for the independent arcade arena. Units are metres."""
import math
from pathlib import Path
import bpy
from mathutils import Vector

out=Path(__file__).resolve().parents[1]/'game/arcade/spore-zombie.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)

def finish(name,color,roughness=.8,glow=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*color,1)
    shader.inputs['Roughness'].default_value=roughness
    if glow:
        shader.inputs['Emission Color'].default_value=(*color,1)
        shader.inputs['Emission Strength'].default_value=glow
    return m
bone=finish('Lichen and bone',(.30,.41,.34))
cloth=finish('Frayed indigo',(.094,.077,.145))
shadow=finish('Hollow sockets',(.018,.034,.037))
fungus=finish('Copper shelf caps',(.54,.20,.095))
light=finish('Bioluminescent spores',(.40,1,.54),.35,1.8)

def joint(name,pos,parent=None):
    ob=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(ob);ob.parent=parent;ob.location=pos;return ob

def blob(pos,scale,material,parent):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2)
    ob=bpy.context.object;ob.parent=parent;ob.location=pos;ob.scale=scale;ob.data.materials.append(material)
    for p in ob.data.polygons:p.use_smooth=True
    return ob

def link(a,b,r0,r1,mat,parent):
    a,b=Vector(a),Vector(b)
    bpy.ops.mesh.primitive_cone_add(vertices=9,radius1=r0,radius2=r1,depth=(b-a).length)
    ob=bpy.context.object;ob.parent=parent;ob.location=(a+b)/2
    ob.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();ob.data.materials.append(mat)

def cloak(parent):
    pts=[];faces=[];n=19
    for row,(z,rx,ry) in enumerate([(0,.36,.23),(.33,.27,.17),(.68,.37,.21),(.78,.21,.16)]):
        for i in range(n):
            a=2*math.pi*i/n;r=1+.065*math.sin(5*a)
            pts.append((math.cos(a)*rx*r,math.sin(a)*ry*r,z+(.15*math.sin(7*a) if row==0 else 0)))
    for row in range(3):
        for i in range(n):
            j=(i+1)%n;k=row*n;faces.append((k+i,k+j,k+j+n,k+i+n))
    faces.append(tuple(range(3*n,4*n)))
    mesh=bpy.data.meshes.new('Torn mantle');mesh.from_pydata(pts,[],faces);mesh.update()
    ob=bpy.data.objects.new('Torn mantle',mesh);bpy.context.collection.objects.link(ob);ob.parent=parent;mesh.materials.append(cloth)

pelvis=joint('SporeBody',(0,0,.81))
cloak(pelvis)
head=joint('SporeHead',(0,-.11,.91),pelvis)
blob((0,0,.07),(.218,.175,.252),bone,head)
blob((0,-.094,-.092),(.138,.098,.087),bone,head)
for side in [-1,1]:
    blob((side*.084,-.147,.072),(.067,.039,.058),shadow,head)
    blob((side*.083,-.177,.069),(.031,.016,.022),light,head)
    blob((side*.12,-.115,-.012),(.082,.042,.043),bone,head)
for i in range(5):
    blob(((i-2)*.032,-.176,-.086),(.011,.012,.026),shadow,head)
for x,y,z,r in [(-.15,.03,.20,.15),(-.08,.07,.30,.13),(.05,.10,.27,.105),(-.20,.01,.14,.08)]:
    blob((x,y,z),(r,r*.80,.041),fungus,head)
    blob((x,y,z+.011),(r*.54,r*.43,.034),light,head)
for side,suffix in [(-1,'L'),(1,'R')]:
    arm=joint('SporeArm'+suffix,(side*.285,-.01,.64),pelvis)
    elbow=(side*.195,-.14,-.25);wrist=(side*.22,-.38,-.33)
    blob((0,0,0),(.15,.125,.134),cloth,arm)
    link((0,0,-.01),elbow,.095,.063,bone,arm);link(elbow,wrist,.073,.044,bone,arm)
    blob(wrist,(.070,.103,.046),bone,arm)
    for j in range(3):link((wrist[0]+(j-1)*.038,-.42,-.33),(wrist[0]+(j-1)*.052,-.52,-.39),.017,.009,bone,arm)
    leg=joint('SporeLeg'+suffix,(side*.136,0,-.023),pelvis)
    knee=(side*.056,-.07,-.39);ankle=(side*.092,.035,-.69)
    link((0,0,0),knee,.123,.088,cloth,leg);link(knee,ankle,.079,.042,bone,leg)
    blob((ankle[0],-.037,-.72),(.081,.158,.063),shadow,leg)
for i in range(5):
    a=i*1.96
    blob((math.sin(a)*.29,-.17+math.cos(a)*.065,.49+.16*math.cos(2*a)),(.056,.044,.034),light,pelvis)

# One rigid mesh per moving joint, retaining a small set of shared finishes.
for parent in [o for o in bpy.context.scene.objects if o.type=='EMPTY']:
    pieces=[c for c in parent.children if c.type=='MESH']
    if not pieces:continue
    bpy.ops.object.select_all(action='DESELECT')
    for ob in pieces:ob.select_set(True)
    bpy.context.view_layer.objects.active=pieces[0]
    bpy.ops.object.join()
    bpy.context.object.name=parent.name+'Surface'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_animations=False,export_texcoords=False,
    export_draco_mesh_compression_enable=True,export_draco_position_quantization=14)
