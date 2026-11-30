"""Export a shared canopy LOD library and existing campus placements.
The detailed master is opened read-only. The distant version is an alpha-cutout
impostor; its baked appearance is approximate under different lighting.
"""
import bpy,math,random,json,struct
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/game/vegetation';OUT.mkdir(exist_ok=True)
MASTER=ROOT/'blender/chung-ling-campus-surfaces.blend'
bpy.ops.wm.open_mainfile(filepath=str(MASTER));original=bpy.context.scene
placements=[]
for o in original.objects:
 if o.name.startswith('Fine tropical canopy') and not o.hide_render:
  placements.append({'name':o.name,'matrix':[v for row in o.matrix_world for v in row]})
assert len(placements)==900
# Coordinates are kept explicit: matrices below are Blender row-major Z-up.
# The game loader converts them to Three.js Y-up through a fixed basis change.
(OUT/'placements.json').write_text(json.dumps({'coordinate_system':'Blender Z-up, row-major matrices','lod_distances_m':[18,55],'canopies':placements}))
scene=bpy.data.scenes.new('Vegetation LOD library');bpy.context.window.scene=scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.render.resolution_x=512;scene.render.resolution_y=512;scene.render.resolution_percentage=100;scene.render.film_transparent=True
scene.view_settings.view_transform='Standard'
world=bpy.data.worlds.new('Canopy baking world');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.75,.83,1,1);world.node_tree.nodes['Background'].inputs[1].default_value=.8;scene.world=world
material=bpy.data.materials.new('Canopy / vertex-coloured leaves');material.use_nodes=True;p=material.node_tree.nodes['Principled BSDF'];p.inputs['Roughness'].default_value=.85
vcolor=material.node_tree.nodes.new('ShaderNodeVertexColor');vcolor.layer_name='Col';material.node_tree.links.new(vcolor.outputs['Color'],p.inputs['Base Color'])
colors=[(.075,.16,.026,1),(.115,.215,.042,1),(.18,.29,.065,1),(.23,.34,.085,1)]
def canopy(name,count,size_scale):
 rng=random.Random(80926);verts=[];faces=[];tones=[]
 for i in range(count):
  a=rng.uniform(0,math.tau);u=rng.uniform(-1,1);r=rng.uniform(.35,1)**(1/3)
  c=Vector((math.sqrt(1-u*u)*math.cos(a),math.sqrt(1-u*u)*math.sin(a),u))*r
  direction=Vector((math.cos(a+.7),math.sin(a+.7),rng.uniform(-.6,.6))).normalized();across=direction.cross(Vector((0,0,1))).normalized();length=rng.uniform(.038,.075)*size_scale;width=length*.43;k=len(verts)
  verts.extend(tuple(v) for v in [c-direction*length,c-across*width,c+Vector((0,0,.009*size_scale)),c+direction*length,c+across*width])
  faces.extend([(k,k+1,k+2),(k+1,k+3,k+2),(k+3,k+4,k+2),(k+4,k,k+2)]);tones.extend([colors[rng.randrange(4)]]*4)
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.materials.append(material);attr=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='CORNER')
 for poly,tone in zip(me.polygons,tones):
  for li in poly.loop_indices:attr.data[li].color=tone
 ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob);return ob
near=canopy('Canopy LOD0 / individual folded leaves',3600,1)
medium=canopy('Canopy LOD1 / reduced leaf clusters',480,2.3);medium.hide_render=True;medium.hide_set(True)
camdata=bpy.data.cameras.new('Impostor bake camera');cam=bpy.data.objects.new(camdata.name,camdata);scene.collection.objects.link(cam);cam.location=(0,-4,.05);cam.rotation_euler=(Vector((0,0,0))-cam.location).to_track_quat('-Z','Y').to_euler();camdata.type='ORTHO';camdata.ortho_scale=2.3;scene.camera=cam
lightdata=bpy.data.lights.new('Broad canopy key','AREA');lightdata.energy=65;lightdata.size=4;light=bpy.data.objects.new(lightdata.name,lightdata);scene.collection.objects.link(light);light.location=(-3,-2,5);light.rotation_euler=(-light.location).to_track_quat('-Z','Y').to_euler()
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.filepath=str(OUT/'canopy-impostor.png');bpy.ops.render.render(write_still=True)
# Two intersecting cards for the far LOD; opacity is a MASK, not sorted blending.
image=bpy.data.images.load(str(OUT/'canopy-impostor.png'));far_mat=bpy.data.materials.new('Canopy / masked distant leaves');far_mat.use_nodes=True;n=far_mat.node_tree.nodes;l=far_mat.node_tree.links;p=n['Principled BSDF'];p.inputs['Roughness'].default_value=.9
tex=n.new('ShaderNodeTexImage');tex.image=image;l.new(tex.outputs['Color'],p.inputs['Base Color']);l.new(tex.outputs['Alpha'],p.inputs['Alpha'])
# Blender 5 exports CLIP through the legacy blend_method compatibility setting.
far_mat.surface_render_method='DITHERED';far_mat.alpha_threshold=.45
verts=[];faces=[]
for axis in [0,1]:
 start=len(verts)
 for x,z in [(-1.15,-1.15),(1.15,-1.15),(1.15,1.15),(-1.15,1.15)]:verts.append((x,0,z) if axis==0 else (0,x,z))
 faces.append(tuple(range(start,start+4)))
me=bpy.data.meshes.new('Canopy distant cards');me.from_pydata(verts,[],faces);me.materials.append(far_mat);uv=me.uv_layers.new(name='UVMap')
for poly in me.polygons:
 for li,value in zip(poly.loop_indices,[(0,0),(1,0),(1,1),(0,1)]):uv.data[li].uv=value
far=bpy.data.objects.new('Canopy LOD2 / distant cutout',me);scene.collection.objects.link(far)
# Export only the library scene, excluding selection state in the source campus.
for other in list(bpy.data.scenes):
 if other!=scene:bpy.data.scenes.remove(other)
for ob,filename in [(near,'canopy-near.glb'),(medium,'canopy-medium.glb'),(far,'canopy-far.glb')]:
 bpy.ops.object.select_all(action='DESELECT');ob.hide_set(False);ob.hide_render=False;ob.select_set(True);bpy.context.view_layer.objects.active=ob
 bpy.ops.export_scene.gltf(filepath=str(OUT/filename),export_format='GLB',use_selection=True,export_animations=False,export_cameras=False,export_lights=False)
 ob.hide_render=True
# Make the reusable glTF cutout explicit instead of relying on engine defaults.
path=OUT/'canopy-far.glb';raw=path.read_bytes();length=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+length]);tail=raw[20+length:]
for entry in doc['materials']:entry['alphaMode']='MASK';entry['alphaCutoff']=.45
chunk=json.dumps(doc,separators=(',',':')).encode();chunk+=b' '*((-len(chunk))%4)
path.write_bytes(struct.pack('<III',0x46546c67,2,20+len(chunk)+len(tail))+struct.pack('<II',len(chunk),0x4e4f534a)+chunk+tail)
# Keep only the LOD library in the derived Blender file.
for other in list(bpy.data.scenes):
 if other!=scene:bpy.data.scenes.remove(other)
bpy.data.orphans_purge(do_recursive=True)
near.hide_render=False;medium.hide_set(True);far.hide_set(True)
scene['usage']='LOD0 <18m; LOD1 18-55m; LOD2 beyond 55m. Runtime hysteresis and per-level instancing are implemented in vegetation-preview.html.'
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'vegetation-lods.blend'),compress=True)
# The editable archive keeps its original cutout bake. The runtime now uses
# the standalone, textured 3-D branch sprays for the distant asset.
import runpy
runpy.run_path(str(ROOT/'blender/scripts/build_distant_crown.py'))
(OUT/'report.json').write_text(json.dumps({'canopies':len(placements),'triangles_per_canopy':[14400,1920,768],'full_detail_triangles':len(placements)*14400,'far_only_triangles':len(placements)*768,'near_distance_m':18,'medium_distance_m':55},indent=2))
print('VEGETATION_LODS_COMPLETE',flush=True)
