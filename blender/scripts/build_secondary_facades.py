"""Warm masonry reveals and adjustable louvres on the remaining school elevations.

Uses the same OSM edges, floor heights and bay subdivision as build_campus.py.
The window types and joinery are inferred from the historical school photos.
"""
from collections import defaultdict
import json
from math import cos, hypot, sin
from pathlib import Path

import bpy

root = Path(__file__).resolve().parents[2]
school = json.loads((root / 'src/components/campus-data.json').read_text())
output = root / 'blender/game/school/secondary-facades.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
palette = {
    'Plaster window hood': (.63, .56, .44, .87),
    'Painted jamb': (.53, .47, .36, .82),
    'Weathered aluminium': (.21, .24, .22, .62),
    'Shaded upper pane': (.071, .116, .113, .36),
    'Ventilating glass blades': (.14, .21, .19, .31),
    'Cast concrete sill': (.45, .43, .36, .91),
    'Rainwater leader': (.42, .43, .39, .73),
}
corners = [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),
           (-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]
faces = [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
materials = {}
for name,(r,g,b,roughness) in palette.items():
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(r,g,b,1)
    shader.inputs['Roughness'].default_value=roughness
    materials[name]=m

for feature in school['features']:
    fid=feature['id']
    if fid not in [276946665,989278885,989278886,991613595]:continue
    parts=defaultdict(lambda:[[],[]])
    points=feature['points']
    sign=1 if sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(points,points[1:]))>0 else -1
    for a,b in zip(points,points[1:]):
        dx,dz=b[0]-a[0],b[1]-a[1]
        length=hypot(dx,dz)
        if length<6:continue
        if fid==276946665 and (max(a[1],b[1]) < -49 or min(a[1],b[1]) < -49 or abs(dx)<24):continue
        if fid in [989278885,989278886] and min(a[1],b[1])>-106.1:continue
        ux,uz=dx/length,dz/length
        nx,nz=uz*sign,-ux*sign
        def box(name,along,depth,height,width,thickness,rise,tilt=0):
            verts,polys=parts[name]
            offset=len(verts)
            for x,y,z in corners:
                s=along+x*width/2
                d=depth+y*thickness*cos(tilt)/2+z*rise*sin(tilt)/2
                h=height+z*rise*cos(tilt)/2-y*thickness*sin(tilt)/2
                verts.append((a[0]+ux*s+nx*d,-a[1]-uz*s-nz*d,h))
            for face in faces:
                ids=face if sign>0 else reversed(face)
                polys.append(tuple(offset+i for i in ids))
        floors=feature['levels'] or 2
        bays=int(length/3)
        for f in range(floors):
            for bay in range(1,bays):
                s=bay*length/bays
                h=2+f*3.8
                for offset in [-.87,.87]:
                    box('Painted jamb',s+offset,.13,h,.11,.25,1.77)
                box('Plaster window hood',s,.17,h+.91,2.06,.45,.115)
                box('Cast concrete sill',s,.18,h-.82,1.98,.49,.10,-.09)
                box('Weathered aluminium',s,.176,h+.42,1.64,.06,.047)
                for half in [-.405,.405]:
                    box('Shaded upper pane',s+half,.151,h+.61,.75,.025,.31)
                # One sliding section remains glazed. The other admits air through inclined blades.
                handed=.405 if (bay//3+f)%2 else -.405
                for row in range(6):
                    box('Ventilating glass blades',s+handed,.175,h-.66+row*.192,.72,.033,.189,.32+.07*(bay%3))
                for side in [-.37,.37]:
                    box('Weathered aluminium',s+handed+side,.205,h-.16,.028,.051,1.22)
        for s in [.49,length-.49] if length>16 else [.49]:
            box('Rainwater leader',s,.23,floors*1.9+.26,.087,.09,floors*3.8-.22)
            for f in range(floors):
                box('Weathered aluminium',s,.24,1.4+f*3.8,.111,.109,.045)
    for name,(verts,polys) in parts.items():
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(verts,[],polys);mesh.update()
        obj=bpy.data.objects.new(f'{fid} / {name}',mesh)
        obj['osm_way']=str(fid)
        bpy.context.collection.objects.link(obj)
        mesh.materials.append(materials[name])
bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',export_extras=True,export_animations=False,
                          export_texcoords=False,export_draco_mesh_compression_enable=True,export_draco_position_quantization=16)
