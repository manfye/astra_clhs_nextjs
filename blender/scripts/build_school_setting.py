"""Create the exterior street and roof context from the local OSM extract."""
from collections import defaultdict
import json
import math
from pathlib import Path
import random
import subprocess
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

ROOT=Path(__file__).resolve().parents[2]
DATA=json.loads((ROOT/'data/air-itam-setting.json').read_text())
OUT=ROOT/'blender/game/school/air-itam-setting.glb';OUT.parent.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
batches=defaultdict(lambda:[[],[],[]])
def poly(mat,points,tone=1):
    verts,faces,tones=batches[mat];n=len(verts)
    pts=[Vector((x,-z,y)) for x,y,z in points]
    if len(pts)<3:return
    # Ear clipping also handles re-entrant corners on low-rise roof outlines.
    tris=tessellate_polygon([pts]) if len(pts)>4 else [(0,1,2)] if len(pts)==3 else [(0,1,2),(0,2,3)]
    verts.extend(pts);tones.extend([tone]*len(pts));faces.extend(tuple(n+i for i in t) for t in tris)
def surface(mat,points,h,tone=1):
    p=list(points)
    area=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(p,p[1:]+p[:1]))
    if area>0:p.reverse()
    poly(mat,[(x,h,z) for x,z in p],tone)
palette={'Street asphalt':(.19,.20,.20),'Local lane':(.29,.30,.28),'Pavement':(.49,.48,.42),'Wall limewash':(.63,.58,.49),
         'Wall buff':(.53,.46,.37),'Fired roof':(.34,.17,.11),'Roof metal':(.42,.44,.43),'Window shade':(.22,.27,.28),
         'Floor bands':(.55,.51,.45)}
for item in DATA['buildings']:
    points=item['points'];rng=random.Random(item['id'])
    if len(points)<3:continue
    area=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(points,points[1:]+points[:1]))
    if area>0:points=list(reversed(points))
    floors=item['levels'] or (1 if item['building'] in ['roof','shed','garage','garages'] or abs(area)<125 else rng.choice([1,2,2,3]))
    h=floors*3.05+.35;tone=rng.uniform(.84,1.05)
    wall=rng.choice(['Wall limewash','Wall limewash','Wall buff'])
    roof=rng.choice(['Fired roof','Roof metal','Fired roof']) if floors<=3 else 'Roof metal'
    edges=list(zip(points,points[1:]+points[:1]))
    for a,b in edges:
        x,z=a;X,Z=b
        poly(wall,[(x,.02,z),(X,.02,Z),(X,h,Z),(x,h,z)],tone)
        length=math.hypot(X-x,Z-z)
        if length<3.2 or item['building'] in ['roof','shed','garages']:continue
        nx,nz=-(Z-z)/length,(X-x)/length
        bays=max(1,int(length/4.3))
        for f in range(floors):
            for bay in range(bays):
                c=(bay+.5)/bays;half=min(1.32,length/bays*.33)/length
                ends=[(x+(X-x)*t+nx*.055,z+(Z-z)*t+nz*.055) for t in [c-half,c+half]]
                (ax,az),(bx,bz)=ends;bottom=f*3.05+1.1
                poly('Window shade',[(ax,bottom,az),(bx,bottom,bz),(bx,bottom+1.33,bz),(ax,bottom+1.33,az)],tone)
            if floors>3:
                top=(f+1)*3.05
                poly('Floor bands',[(x+nx*.09,top-.095,z+nz*.09),(X+nx*.09,top-.095,Z+nz*.09),
                                     (X+nx*.09,top+.095,Z+nz*.09),(x+nx*.09,top+.095,z+nz*.09)],tone)
    # Give four-sided low buildings shallow hipped caps; irregular and taller
    # roofs use their actual planar outline. Heights and roof form are inferred.
    if len(points)==4 and floors<=3:
        p=[Vector((x,z)) for x,z in points]
        if (p[1]-p[0]).length>(p[2]-p[1]).length:p=p[1:]+p[:1]
        m=(p[0]+p[1])*.5;n=(p[2]+p[3])*.5
        r=m.lerp(n,.20);s=n.lerp(m,.20);rise=min(2.1,(p[0]-p[1]).length*.22)
        v=lambda a,y:(a.x,y,a.y)
        for loop in [[v(p[0],h),v(p[1],h),v(r,h+rise)],[v(p[1],h),v(p[2],h),v(s,h+rise),v(r,h+rise)],
                     [v(p[2],h),v(p[3],h),v(s,h+rise)],[v(p[3],h),v(p[0],h),v(r,h+rise),v(s,h+rise)]]:
            poly(roof,loop,tone)
    else:surface(roof,points,h,tone)
widths={'primary':8.6,'primary_link':5.2,'tertiary':7,'residential':5.8,'unclassified':5,'service':3.6,'footway':1.6,'cycleway':2,'path':1.4,'steps':1.6}
for road in DATA['roads']:
    kind=road['highway'];width=widths[kind]*(.72 if road['oneway'] and kind=='primary' else 1)
    mat='Street asphalt' if kind in ['primary','primary_link','tertiary','residential','unclassified'] else 'Local lane' if kind=='service' else 'Pavement'
    # Adjacent strips share a mitred cross section at each centreline node.
    for path in road['paths']:
        p=[Vector(v) for v in path];pairs=[]
        for i,v in enumerate(p):
            a=(v-p[max(0,i-1)]).normalized();b=(p[min(len(p)-1,i+1)]-v).normalized()
            d=(a+b).normalized();n=Vector((-d.y,d.x))
            correction=max(.65,abs(d.dot(a if i else b)))
            offset=n*width*.5/correction
            pairs.append((v-offset,v+offset))
        height=.10 if mat=='Street asphalt' else .075 if mat=='Local lane' else .045
        for (a,b),(c,d) in zip(pairs,pairs[1:]):
            surface(mat,[(v.x,v.y) for v in [a,b,d,c]],height)
for name,(vertices,faces,tones) in batches.items():
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    color=mesh.color_attributes.new(name='Building finish variation',type='FLOAT_COLOR',domain='POINT');mesh.color_attributes.active_color=color
    for i,tone in enumerate(tones):color.data[i].color=(tone,tone,tone,1)
    mat=bpy.data.materials.new(name);mat.use_nodes=True;s=mat.node_tree.nodes.get('Principled BSDF')
    s.inputs['Base Color'].default_value=(*palette[name],1);s.inputs['Roughness'].default_value=.87
    mesh.materials.append(mat);o=bpy.data.objects.new('Air Itam / '+name,mesh);bpy.context.collection.objects.link(o)
    o['attribution']=DATA['attribution']
# The mapped surface sits below the school, its walkways, and the street strips.
with TemporaryDirectory() as folder:
    path=Path(folder)/'air-itam-cover.jpg'
    subprocess.run(['python3',str(ROOT/'scripts/paint-setting-map.py'),str(path)],check=True)
    image=bpy.data.images.load(str(path));image.pack()
    ground=bpy.data.materials.new('Air Itam mapped land cover');ground.use_nodes=True
    shader=ground.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=1
    tex=ground.node_tree.nodes.new('ShaderNodeTexImage');tex.image=image
    ground.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    left,top,right,bottom=DATA['bounds']
    mesh=bpy.data.meshes.new('Mapped streetscape ground')
    mesh.from_pydata([(left,-bottom,-.14),(right,-bottom,-.14),(right,-top,-.14),(left,-top,-.14)],[],[(0,1,2,3)])
    mesh.update();uv=mesh.uv_layers.new()
    for i,point in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[i].uv=point
    obj=bpy.data.objects.new('Air Itam / mapped land cover',mesh);bpy.context.collection.objects.link(obj)
    mesh.materials.append(ground)
bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',export_extras=True,export_vertex_color='ACTIVE',
                          export_animations=False,export_texcoords=True,export_draco_mesh_compression_enable=True,export_draco_position_quantization=16)
