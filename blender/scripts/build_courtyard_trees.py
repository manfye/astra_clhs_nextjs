"""Model tapered branch forks at the existing courtyard tree placements."""
import json
import math
import random
import subprocess
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
whole_site='--outside-courts' in sys.argv
OUT = ROOT / ('blender/game/school/planting.glb' if whole_site else 'blender/game/academic/courtyard-branches.glb')
if whole_site:
    bounds=json.loads(subprocess.check_output(['node','--input-type=module','-e',
        "import {comprehensiveStudy as s} from './data/comprehensive-building-study.mjs'; console.log(JSON.stringify(s.replacementBounds))"],cwd=ROOT))

OUT.parent.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
placements=json.loads((ROOT/'blender/game/vegetation/placements.json').read_text())['canopies']
shapes=json.loads(subprocess.check_output(['node',str(ROOT/'blender/scripts/crown_shapes.mjs')]))
vertices, faces, shades, surface_uv = [], [], [], []

def limb(path,radii,seed,sides):
    # Follow the change of direction through each fork instead of mitring
    # straight cylinders. Midpoints remain inside the original limb envelope.
    if len(path)>=3 and radii[0]>=.07:
        points, widths=[], []
        for i in range(len(path)-1):
            a,b=path[i:i+2]
            before=path[max(i-1,0)]
            after=path[min(i+2,len(path)-1)]
            points.extend([a,(a+b)*.5+(a+b-before-after)*.0625])
            widths.extend([radii[i],math.sqrt((radii[i]**2+radii[i+1]**2)*.5)])
        path=points+[path[-1]]
        radii=widths+[radii[-1]]
    first=len(vertices)
    travel=0
    circumference=2*math.pi*radii[0]
    for ring,(point,radius) in enumerate(zip(path,radii)):
        tangent=(path[min(ring+1,len(path)-1)]-path[max(0,ring-1)]).normalized()
        a=tangent.cross(Vector((0,1,0))).normalized()
        b=tangent.cross(a)
        for j in range(sides):
            angle=j*2*math.pi/sides
            flute=math.sin(angle*5+seed+.32*ring)*.075+math.sin(angle*3-seed)*.055
            vertices.append(point+(math.cos(angle)*a+math.sin(angle)*b)*radius*(1+flute))
            # Longitudinal flutes, paler exposed crowns and darker damp foot.
            shades.append(.63+.21*math.sin(angle*4+seed+.26*ring)+.13*min(point.z,6)/6)
        if ring:
            previous=travel
            travel+=(path[ring]-path[ring-1]).length
            for j in range(sides):
                lo=first+(ring-1)*sides
                k=(j+1)%sides
                faces.append((lo+j,lo+k,lo+sides+k,lo+sides+j))
                u0=seed+j*circumference/sides
                u1=seed+(j+1)*circumference/sides
                surface_uv.extend([(u0,previous),(u1,previous),(u1,travel),(u0,travel)])
    surface_uv.extend([(.5+.4*math.cos(2*math.pi*j/sides),.5+.4*math.sin(2*math.pi*j/sides)) for j in range(sides)])
    faces.append(tuple(first+(len(path)-1)*sides+j for j in range(sides)))

cells={}
garden_floor=[]
count=0
for start in range(0,len(placements),5):
    crowns=[Vector((m[3],m[7],m[11])) for p in placements[start:start+5] for m in [p['matrix']]]
    x=sum(p.x for p in crowns)/5
    north=sum(p.y for p in crowns)/5
    courtyard=(-50<x<-10 and 44<north<92) or (26<x<62 and 43<north<88)
    if courtyard==whole_site:continue
    if whole_site and bounds['minX']<x<bounds['maxX'] and bounds['minZ']<-north<bounds['maxZ']:continue
    if whole_site:
        # Keep field and parking rows independently cullable at pedestrian eye level.
        key=(math.floor(x/24),math.floor(north/24))
        vertices,faces,shades,surface_uv,centers=cells.setdefault(key,([],[],[],[],[]))
        centers.extend([round(x,3),round(-north,3)])
    if courtyard:garden_floor.append((x,north,start))
    count+=1
    r=random.Random(start+37)
    radius=r.uniform(.31,.48)
    phase=r.uniform(-math.pi,math.pi)
    lean=Vector((math.cos(phase),math.sin(phase),0))*r.uniform(.28,.68)
    base=Vector((x,north,.23))
    fork=base+lean+Vector((0,0,r.uniform(2.3,3.9)))
    mid=base.lerp(fork,.54)-lean*.23
    limb([base,base+Vector((0,0,.23)),mid,fork,fork+Vector((.09,.05,.62))],
         [min(.54,radius*1.25),radius,radius*.89,radius*.76,radius*.52],phase,16)
    # Short root flares taper into the soil around the existing trunk centre.
    for side in range(4):
        angle=phase+side*math.pi/2+r.uniform(-.40,.40)
        v=Vector((math.cos(angle),math.sin(angle),0))
        limb([base+v*.12+Vector((0,0,.72)),base+v*.36+Vector((0,0,.18)),base+v*r.uniform(.70,.95)],
                 [radius*.56,radius*.45,.028],angle,8)
    for i,shape in enumerate(shapes[start:start+5]):
        crown=Vector((shape['x'],shape['north'],shape['height']))
        radial=Vector((crown.x-x,crown.y-north,0)).normalized()
        # Stagger attachments up the leader. The longest lateral first rises,
        # then levels off with its finer branches among the outer leaf sprays.
        sideways=Vector((-radial.y,radial.x,0))
        takeoff=base.lerp(fork,.72+.28*(i/4))+Vector((0,0,r.uniform(-.18,.22)))
        run=(crown-takeoff).length
        elbow=takeoff.lerp(crown,.40)+sideways*r.uniform(-.14,.14)*run
        elbow.z+=r.uniform(.18,.72)
        shoulder=takeoff.lerp(crown,.71)+sideways*r.uniform(-.45,.45)
        shoulder.z+=r.uniform(.26,.84)
        limb([takeoff,elbow,shoulder,crown],[radius*r.uniform(.47,.66),radius*.43,.092,.025],phase+i,10)
        for side in [-1,1]:
            lateral=sideways*side
            branch=elbow.lerp(shoulder,r.uniform(.02,.47))
            tip=crown+lateral*r.uniform(.73,1.52)+radial*r.uniform(.40,1.03)
            tip.z+=r.uniform(-.46,.44)
            split=branch.lerp(tip,.54)+lateral*.23+Vector((0,0,.26))
            limb([branch,split,tip],[.10,.064,.014],phase+i+side,8)
            # Unequal forks and a finer, drooping terminal shoot remain legible
            # through the gaps when looking up from a walkway.
            for j in [-1,1]:
                start_twig=split.lerp(tip,r.uniform(.05,.48))
                end=tip+radial*r.uniform(.30,.90)+lateral*j*r.uniform(.35,.90)
                end.z+=r.uniform(-.38,.51)
                bend=start_twig.lerp(end,.56)+Vector((0,0,.18))
                limb([start_twig,bend,end],[.037,.024,.006],phase+j,5)

mat=bpy.data.materials.new('Rain-weathered campus bark' if whole_site else 'Weathered tropical bark')
mat.use_nodes=True
shader=mat.node_tree.nodes.get('Principled BSDF')
shader.inputs['Base Color'].default_value=(.16,.133,.101,1)
shader.inputs['Roughness'].default_value=.95
# The source covers one metre. UVs follow cylindrical rings and distance along each limb.
def bark_image(channel):
    img=bpy.data.images.load(str(ROOT/'data/materials/poly-haven'/f'bark_brown_02_{channel}.jpg'))
    if channel=='nor_gl':img.colorspace_settings.name='Non-Color'
    node=mat.node_tree.nodes.new('ShaderNodeTexImage')
    node.image=img
    return node.outputs['Color']
mat.node_tree.links.new(bark_image('diff'),shader.inputs['Base Color'])
normal=mat.node_tree.nodes.new('ShaderNodeNormalMap')
normal.inputs['Strength'].default_value=.48
mat.node_tree.links.new(bark_image('nor_gl'),normal.inputs['Color'])
mat.node_tree.links.new(normal.outputs['Normal'],shader.inputs['Normal'])
batches=cells.values() if whole_site else [(vertices,faces,shades,surface_uv,[])]
for vertices,faces,shades,surface_uv,centers in batches:
    mesh=bpy.data.meshes.new('Campus branch forks' if whole_site else 'Courtyard forks')
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    uv_layer=mesh.uv_layers.new(name='Bark')
    assert len(mesh.loops)==len(surface_uv)
    uv_layer.data.foreach_set('uv',[value for uv in surface_uv for value in uv])
    colors=mesh.color_attributes.new(name='Bark ridges',type='FLOAT_COLOR',domain='POINT')
    mesh.color_attributes.active_color=colors
    for i,v in enumerate(shades):
        colors.data[i].color=(v,v*.98,v*.94,1)
    for poly in mesh.polygons:
        poly.use_smooth=True
    mesh.materials.append(mat)
    obj=bpy.data.objects.new('Courtyard tree forks',mesh)
    bpy.context.collection.objects.link(obj)
    # Store the original source clipping regions with the replacement mesh.
    if whole_site:obj['trunkCentres']=centers
    else:obj['bounds']=[-50,-10,-92,-44,26,62,-88,-43]
if garden_floor:
    sys.path.insert(0,str(Path(__file__).parent))
    from courtyard_litter import model_leaf_litter
    from bell_garden_hedges import model_bell_hedges
    from amphitheatre_hedge import model_amphitheatre_hedge
    hedges, garden, court, planters = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
        "import {bellHedges,bellGarden,amphitheatre,amphitheatrePlanters} from './data/courtyard-studies.mjs'; console.log(JSON.stringify([bellHedges,bellGarden,amphitheatre,amphitheatrePlanters]))"], cwd=ROOT))
    model_leaf_litter(garden_floor, garden)
    model_bell_hedges(hedges, garden['soilFloor'])
    model_amphitheatre_hedge(court, planters)

bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',export_animations=False,
                          export_extras=True,export_texcoords=True,export_vertex_color='ACTIVE',
                          export_draco_mesh_compression_enable=True,export_draco_position_quantization=16)
print(f'Modelled {count} existing trees at {OUT}')
