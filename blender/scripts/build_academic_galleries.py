"""Generate courtyard-facing gallery details in the campus GLB frame.

Blender's ground axes are (campus X, -campus Z). Each gallery uses the
existing slab and pier spacing. Depth, finishes and joinery are interpretations
of the Block C and amphitheatre photographs.
"""
from collections import defaultdict
from functools import lru_cache
from math import cos, sin, sqrt, pi
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'blender/game/academic/gallery-details.glb'
OUT.parent.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

# Linear base colours. Bake the sky-access gradient independently by vertex.
finishes = {
    'Gallery limewash': ((.63, .55, .42), .90, 0),
    'Warm structural plaster': ((.70, .61, .53), .88, 0),
    'Sheltered concrete': ((.48, .46, .39), .93, 0),
    'Painted steel balustrade': ((.20, .30, .38), .59, .25),
    'Oxidised window frame': ((.15, .19, .18), .65, .16),
    'Tilted louvre glass': ((.18, .28, .26), .23, .12),
    'Shaded glass': ((.031, .062, .066), .33, .18),
    'Timber classroom door': ((.13, .086, .055), .72, 0),
}
parts = defaultdict(list)
occluders = []
corners = [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),
           (-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]
quads = [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]

for face_x, inward in [(-49.05, -1), (60.05, 1)]:
    def box(finish, depth, north, height, thickness, length, rise, shades=False, tilt=0):
        center = Vector((face_x + inward * depth, north, height))
        size = Vector((thickness, length, rise)) * .5
        vertices = [center + Vector((x*size.x*cos(tilt) + z*size.z*sin(tilt), y*size.y,
                                     z*size.z*cos(tilt) - x*size.x*sin(tilt))) for x,y,z in corners]
        parts[finish].append(vertices)
        if shades:
            occluders.append(vertices)

    # The existing classroom builder has three fixed window bays and an open
    # doorway in each four-bay room. Mirror the fixed bays at the east wing.
    for room in range(5):
        for offset in [-4.5,-1.5,1.5]:
            north = 82 - room*12 + inward*offset
            for row in range(10):
                box('Tilted louvre glass', 2.90, north, 1.53+row*.205,
                    .021, 2.70, .213, tilt=inward*.42)
            for post in [-1.37,0,1.37]:
                box('Oxidised window frame', 2.88, north+post, 2.45, .07, .052, 2.05)

    for storey in range(3):
        floor = 4.2 + storey * 3.8
        for north in [27.06, 86.94]:
            box('Gallery limewash', 1.36, north, floor+1.87, 2.86, .14, 3.74, True)
        for pier in range(11):
            north = 27 + pier * 6
            box('Warm structural plaster', .075, north, floor+1.85, .44, .47, 3.70, True)
            box('Gallery limewash', .075, north, floor+1.11, .47, .50, .09)
        for bay in range(10):
            north = 30 + bay * 6
            # Slab returns, deep soffit and outer beam make the arcade read in silhouette.
            box('Sheltered concrete', 1.37, north, floor+3.68, 2.93, 6, .16, True)
            box('Gallery limewash', .09, north, floor+3.46, .42, 6, .34, True)
            box('Sheltered concrete', 1.44, north, floor+.018, 2.85, 6, .035, True)
            for band in range(3):
                box('Gallery limewash', 2.79, north, floor+.62+band*1.24, .16, 6, 1.24, True)
            # Opaque classroom leaves and divided dark glazing behind the walkway.
            door_north = north + (1.88 if bay % 2 else -1.88)
            window_north = north + (-.64 if bay % 2 else .64)
            box('Timber classroom door', 2.67, door_north, floor+1.13, .09, 1.09, 2.24)
            box('Shaded glass', 2.62, door_north, floor+1.85, .035, .76, .48)
            box('Oxidised window frame', 2.64, window_north, floor+1.82, .13, 3.01, 1.74)
            for pane in range(4):
                pane_north = window_north + (pane-1.5)*.727
                for row in range(2):
                    box('Shaded glass', 2.56, pane_north, floor+1.42+row*.79, .045, .68, .74)
            for row in range(7):
                box('Oxidised window frame', 2.51, window_north-1.09, floor+1.14+row*.222,
                    .053, .67, .067, tilt=inward*.46)
            box('Sheltered concrete', 2.59, window_north, floor+.92, .37, 3.16, .10)
            # A short solid infill and an open steel span share the same top line.
            solid_north = north - 1.70
            box('Gallery limewash', .045, solid_north, floor+.53, .20, 2.20, 1.04)
            box('Warm structural plaster', .045, solid_north, floor+1.075, .25, 2.26, .075)
            rail_north = north + 1.11
            for height in [.20, 1.08]:
                box('Painted steel balustrade', .025, rail_north, floor+height, .068, 3.48, .064)
            for upright in range(13):
                box('Painted steel balustrade', .025, rail_north+(upright-6)*.263,
                    floor+.63, .036, .036, .84)

vertices = [v for piece in occluders for v in piece]
faces = [tuple(8*i+j for j in q) for i in range(len(occluders)) for q in quads]
tree = BVHTree.FromPolygons(vertices, faces)
directions = []
for i in range(32):
    h = (i+.5)/32
    angle = i*pi*(3-sqrt(5))
    directions.append(Vector((sqrt(1-h*h)*cos(angle), sqrt(1-h*h)*sin(angle), h)))

@lru_cache(maxsize=None)
def skylight(x,y,z):
    p = Vector((x,y,z))
    distances = [tree.ray_cast(p, direction, 5)[3] for direction in directions]
    visibility = sum(1 if d is None else min(1, d/5)**.8 for d in distances)/len(distances)
    return .39 + .61*visibility

for name, pieces in parts.items():
    vertices = [v for piece in pieces for v in piece]
    faces = [tuple(8*i+j for j in q) for i in range(len(pieces)) for q in quads]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    colors = mesh.color_attributes.new(name='Sky access', type='FLOAT_COLOR', domain='CORNER')
    mesh.color_attributes.active_color = colors
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = material.node_tree.nodes.get('Principled BSDF')
    color, roughness, metallic = finishes[name]
    # glTF combines the material base colour and COLOR_0 on the client.
    shader.inputs['Base Color'].default_value = (*color,1)
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metallic
    if name == 'Tilted louvre glass':
        shader.inputs['Alpha'].default_value = .43
        material.use_backface_culling = True
    mesh.materials.append(material)
    for polygon in mesh.polygons:
        center = polygon.center
        for loop in polygon.loop_indices:
            v = vertices[mesh.loops[loop].vertex_index]
            # Step in from shared edges to sample the face's own air side.
            p = v.lerp(center,.08) + polygon.normal*.055
            value = skylight(*(round(k,1) for k in p))
            colors.data[loop].color = (value,value,value,1)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
bpy.ops.export_scene.gltf(filepath=str(OUT), export_format='GLB', export_animations=False,
                          export_texcoords=False, export_vertex_color='ACTIVE',
                          export_draco_mesh_compression_enable=True,
                          export_draco_position_quantization=16)
print(f'Academic galleries exported to {OUT} ({OUT.stat().st_size:,} bytes)')
