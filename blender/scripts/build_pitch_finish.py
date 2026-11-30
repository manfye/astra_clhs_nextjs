"""Original school-sports kit on a fictional player and localised boot wear on the pitch."""
from collections import defaultdict
from math import sin,cos,pi
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
output=root/'blender/game/school/football.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'blender/game/student/student-game.glb'))
old=list(bpy.context.scene.objects)
batches=defaultdict(lambda:[[],[]])
# Reuse the project's fictional face and hair. Keep the new body in a ready stance.
for ob in old:
    if ob.type!='MESH' or not ob.data.materials:continue
    data=ob.data
    for face in data.polygons:
        material=data.materials[face.material_index]
        if material.name not in ['Warm skin','Short dark hair','Hair strand highlights','Natural lip tone','Brown iris','Eyes']:continue
        pts=[ob.matrix_world @ data.vertices[i].co for i in face.vertices]
        if min(p.z for p in pts)<1.419:continue
        verts,faces=batches[material.name];start=len(verts)
        verts.extend((p.x,p.y-.085,p.z-.085) for p in pts)
        faces.append(tuple(start+i for i in range(len(pts))))
for ob in old:bpy.data.objects.remove(ob,do_unlink=True)
if not batches['Warm skin'][1]:raise RuntimeError('Missing source character face')
colors={'Keeper amber jersey':(.72,.39,.055),'Keeper charcoal knit':(.035,.050,.054),
        'Keeper ribbed socks':(.12,.17,.16),'Keeper boot upper':(.049,.054,.047),
        'Keeper glove latex':(.75,.74,.64),'Keeper glove cuff':(.12,.17,.19)}
for name,color in colors.items():
    m=bpy.data.materials.new(name);m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*color,1);shader.inputs['Roughness'].default_value=.84
def rings(mat,rows,pleats=0):
    verts,faces=batches[mat];base=len(verts);n=24
    for z,x,y,rx,ry in rows:
        for j in range(n):
            a=j*2*pi/n;r=1+pleats*cos(8*a+z*2)
            verts.append((x+rx*cos(a)*r,y+ry*sin(a)*r,z))
    faces.append(tuple(base+j for j in reversed(range(n))))
    for i in range(len(rows)-1):
        for j in range(n):
            k=(j+1)%n
            faces.append((base+i*n+j,base+i*n+k,base+(i+1)*n+k,base+(i+1)*n+j))
    faces.append(tuple(base+(len(rows)-1)*n+j for j in range(n)))
rings('Keeper amber jersey',[(.9,0,.025,.178,.109),(.95,0,.012,.169,.101),(1.06,0,-.007,.153,.108),
     (1.21,0,-.025,.195,.105),(1.3,0,-.043,.201,.105),(1.34,0,-.059,.153,.082),(1.36,0,-.071,.066,.055)],.031)
rings('Keeper charcoal knit',[(1.343,0,-.073,.084,.060),(1.36,0,-.074,.069,.055)])
rings('Warm skin',[(1.348,0,-.074,.049,.044),(1.415,0,-.078,.05,.045)])
for s in [-1,1]:
    def limb(mat,rows,pleats=0):rings(mat,[(h,x*s,y,w,d) for h,x,y,w,d in rows],pleats)
    limb('Warm skin',[(.37,.236,-.035,.046,.049),(.48,.215,-.067,.058,.065),(.57,.203,-.073,.071,.082),(.71,.16,-.027,.076,.087)])
    limb('Keeper ribbed socks',[(.07,.29,.018,.039,.044),(.18,.277,.014,.041,.046),(.32,.257,-.007,.055,.058),(.42,.227,-.046,.061,.063)])
    limb('Keeper charcoal knit',[(.402,.235,-.045,.061,.061),(.431,.23,-.049,.063,.065)])
    limb('Keeper charcoal knit',[(.621,.179,-.055,.094,.096),(.674,.159,-.030,.095,.105),(.80,.104,.013,.106,.111),(.947,.089,.022,.095,.104)],.038)
    limb('Keeper boot upper',[(.007,.294,-.032,.054,.121),(.036,.295,-.035,.057,.129),(.067,.294,-.019,.053,.109),(.107,.29,.010,.044,.065)])
    limb('Keeper amber jersey',[(.992,.34,-.16,.054,.052),(1.055,.318,-.115,.065,.071),(1.11,.29,-.059,.073,.071),
        (1.22,.237,-.051,.073,.076),(1.30,.181,-.046,.067,.073)],.042)
    limb('Keeper charcoal knit',[(.974,.347,-.175,.052,.05),(1.006,.335,-.15,.058,.058)])
    limb('Keeper glove cuff',[(.944,.36,-.193,.048,.045),(.984,.347,-.168,.052,.049)])
    limb('Keeper glove latex',[(.877,.387,-.225,.043,.031),(.918,.374,-.213,.052,.036),(.962,.355,-.19,.045,.043)])
    for j in range(4):
        x=.355+.018*j
        limb('Keeper glove latex',[(.821+abs(j-1)*.008,x+.023,-.235,.010,.011),(.861,x+.017,-.236,.012,.013),(.90,x,-.222,.013,.015)])
athlete=bpy.data.objects.new('Footballer',None);bpy.context.collection.objects.link(athlete)
for name,(verts,faces) in batches.items():
    if not faces:continue
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    ob=bpy.data.objects.new('Keeper / '+name,mesh);bpy.context.collection.objects.link(ob);ob.parent=athlete
    mesh.materials.append(bpy.data.materials[name])
    for p in mesh.polygons:p.use_smooth=True
# Transparent feathered patches occupy the worn goal mouths and penalty spots.
# Heights are Blender ray measurements of the model pitch.
rng=np.random.default_rng(973)
h,w=320,512
v,u=(np.indices((h,w),dtype='f')+.5)/np.array([h,w],dtype='f')[:,None,None]
with TemporaryDirectory() as folder:
    image=bpy.data.images.new('Goal mouth wear',w,h,alpha=True)
    image.colorspace_settings.name='Non-Color'
    # A smooth, irregular oval of exposed grass roots, with earth visible between blades.
    mask=np.clip(1-((u-.5)/.5)**2-((v-.5)/.5)**2,0,1)
    broad=(np.sin(20*u+4*np.cos(8*v))+np.cos(17*v+5*u))*.15
    density=np.clip((mask+.25*broad)*mask,0,1)
    grain=rng.random((h,w))
    pixels=np.ones((h,w,4),dtype='f')
    brightness=.94+grain*.12+.075*broad
    for i,c in enumerate([.57,.49,.32]):pixels[:,:,i]=c*brightness
    pixels[:,:,3]=density*(.15+.56*grain)
    image.pixels.foreach_set(pixels.ravel());image.filepath_raw=str(Path(folder)/'wear.png');image.file_format='PNG';image.save()
    texture=bpy.data.images.load(image.filepath_raw);texture.pack()
    mat=bpy.data.materials.new('Goal mouth / sparse turf');mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF');shader.inputs['Roughness'].default_value=.99
    tex=mat.node_tree.nodes.new('ShaderNodeTexImage');tex.image=texture
    for key in ['Color','Alpha']:mat.node_tree.links.new(tex.outputs[key],shader.inputs['Base Color' if key=='Color' else 'Alpha'])
    verts=[];faces=[]
    for x,dx,dz in [(57.2,7,12),(-43.2,6.4,12),(48,2.5,2.8),(-34,2.3,2.6)]:
        n=len(verts)
        verts.extend([(x+a*dx/2,164+b*dz/2,.495) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]])
        faces.append((n,n+1,n+2,n+3))
    m=bpy.data.meshes.new('Model pitch worn goal areas');m.from_pydata(verts,[],faces);m.update()
    uv=m.uv_layers.new()
    for i,l in enumerate(uv.data):l.uv=[(0,0),(1,0),(1,1),(0,1)][i%4]
    o=bpy.data.objects.new('Goal mouth wear',m);bpy.context.collection.objects.link(o);m.materials.append(mat)
bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',export_animations=False,
                          export_draco_mesh_compression_enable=True,export_draco_position_quantization=16)
