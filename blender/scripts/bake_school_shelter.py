"""Bake indirect sky exposure from the assembled, Y-up portable campus.

Run Blender in background mode with this script and -- <assembled.glb>.
The portable model is already in its final configuration, including real doors
and courtyard cutouts. Exclude foliage and translucent windows from the BVH.
"""
import math
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'blender/game/school/shelter.glb'
OUT.parent.mkdir(exist_ok=True)
source=Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(source))
vertices, faces=[], []
template_cache={}
for obj in bpy.context.scene.objects:
    if obj.type!='MESH':continue
    mesh=obj.data
    if mesh not in template_cache:
        mats=' '.join(m.name.lower() for m in mesh.materials if m)
        # Slabs, opaque walls, roofs and major structural members dominate diffuse
        # sky access. Omit small trim, foliage and glass to preserve open views.
        skip=any(s in mats for s in ['glass','glazing','leaf','leaves','curtain','turf','louvre glass','terracotta tile'])
        if skip:
            template_cache[mesh]=None
        else:
            candidate=[p for p in mesh.polygons if p.area>.18]
            used=sorted({i for p in candidate for i in p.vertices})
            ids={v:i for i,v in enumerate(used)}
            template_cache[mesh]=([mesh.vertices[i].co.copy() for i in used],
                                  [tuple(ids[i] for i in p.vertices) for p in candidate]) if used else None
    selected=template_cache[mesh]
    if not selected:continue
    coords,polygons=selected
    world=obj.matrix_world
    bounds=[world@Vector(v) for v in obj.bound_box]
    if max(p.z for p in bounds)<.78 or min(p.z for p in bounds)>29:continue
    if max(p.x for p in bounds)<-91 or min(p.x for p in bounds)>91:continue
    if max(p.y for p in bounds)<-240 or min(p.y for p in bounds)>240:continue
    offset=len(vertices)
    vertices.extend(world@p for p in coords)
    faces.extend(tuple(offset+j for j in poly) for poly in polygons)
tree=BVHTree.FromPolygons(vertices,faces)
print(f'School shelter BVH has {len(faces):,} faces',flush=True)
nx,nz,ny=101,235,16
x0,z0,y0=-90,-234,.65
dx,dz,dy=1.8,2,1.5
w,h=nx*4,nz*4
atlas=np.ones((h,w,4),dtype=np.float32)
directions=[]
for i in range(32):
    elev=(i+.5)/32
    angle=i*math.pi*(3-math.sqrt(5))
    r=math.sqrt(1-elev*elev)
    directions.append(Vector((r*math.cos(angle),r*math.sin(angle),elev)))
for k in range(ny):
    row,col=divmod(k,4)
    for j in range(nz):
        for i in range(nx):
            origin=Vector((x0+dx*i,-(z0+dz*j),y0+dy*k))
            total=0
            for d in directions:
                distance=tree.ray_cast(origin,d,25)[3]
                total+=1 if distance is None else .52*(distance/25)**.8
            atlas[row*nz+j,col*nx+i,:3]=total/len(directions)
    print(f'Shelter layer {k+1}/{ny}',flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
with TemporaryDirectory() as temp:
    image=bpy.data.images.new('School sky visibility',w,h,alpha=False)
    image.colorspace_settings.name='Non-Color'
    image.pixels.foreach_set(atlas.ravel())
    image.filepath_raw=str(Path(temp)/'sky-access.png')
    image.file_format='PNG';image.save()
    packed=bpy.data.images.load(image.filepath_raw)
    packed.colorspace_settings.name='Non-Color';packed.pack()
    mat=bpy.data.materials.new('School sky visibility')
    mat.use_nodes=True
    texture=mat.node_tree.nodes.new('ShaderNodeTexImage');texture.image=packed
    mat.node_tree.links.new(texture.outputs['Color'],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    bpy.ops.mesh.primitive_plane_add()
    obj=bpy.context.object;obj.name='School sky probes'
    obj['origin']=[x0,y0,z0];obj['spacing']=[dx,dy,dz];obj['counts']=[nx,ny,nz];obj['columns']=4
    obj.data.materials.append(mat)
    bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',export_extras=True,
                              export_image_format='AUTO',export_animations=False)
