"""Deduplicate export materials, repair world-scale UVs and compress the game GLB."""
import bpy,json,hashlib,math
from pathlib import Path
from collections import defaultdict
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/game/campus';target=OUT/'campus-game.blend'
bpy.ops.wm.open_mainfile(filepath=str(target));scene=bpy.context.scene
imagekeys={}
def imagekey(image):
 if image.name not in imagekeys:
  packed=image.packed_file
  imagekeys[image.name]=hashlib.sha256(bytes(packed.data)).hexdigest() if packed else image.filepath
 return imagekeys[image.name]
def value(x):
 try:return tuple(round(float(v),5) for v in x)
 except TypeError:
  try:return round(float(x),5)
  except (TypeError,ValueError):return str(x)
def socketkey(socket,depth=0):
 if not socket.is_linked or depth>6:return value(getattr(socket,'default_value',0))
 link=socket.links[0];node=link.from_node
 return (node.type,link.from_socket.name,imagekey(node.image) if node.type=='TEX_IMAGE' and node.image else '',tuple((i.name,socketkey(i,depth+1)) for i in node.inputs))
canonical={};replaced=0;world_uv=0
for mat in list(bpy.data.materials):
 if not mat.use_nodes:continue
 p=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
 if not p:continue
 key=repr(tuple((i.name,socketkey(i)) for i in p.inputs))
 if key in canonical:
  for ob in scene.objects:
   for slot in ob.material_slots:
    if slot.material==mat:slot.material=canonical[key]
  replaced+=1
 else:canonical[key]=mat
for ob in scene.objects:
 if ob.type!='MESH':continue
 images=[n.image for mat in ob.data.materials if mat and mat.use_nodes for n in mat.node_tree.nodes if n.type=='TEX_IMAGE' and n.image]
 preserve=any('/campus/textures/' not in image.filepath.replace('\\','/') for image in images)
 if preserve:continue
 for layer in list(ob.data.uv_layers):ob.data.uv_layers.remove(layer)
 uv=ob.data.uv_layers.new(name='Surface metres')
 for face in ob.data.polygons:
  axis=max(range(3),key=lambda a:abs(face.normal[a]));axes=[(1,2),(0,2),(0,1)][axis]
  for li in face.loop_indices:
   v=ob.data.vertices[ob.data.loops[li].vertex_index].co;uv.data[li].uv=(v[axes[0]],v[axes[1]])
 world_uv+=1
# Merge equal materials only within the same spatial chunk; interactive meshes
# remain independently addressable for later controllers.
groups=defaultdict(list)
for ob in scene.objects:
 if ob.get('asset_role')=='static_chunk':groups[(tuple(ob.get('chunk',[])),tuple(m.name for m in ob.data.materials))].append(ob)
for group in groups.values():
 if len(group)<2:continue
 bpy.ops.object.select_all(action='DESELECT')
 for ob in group:ob.select_set(True)
 bpy.context.view_layer.objects.active=group[0];bpy.ops.object.join()
bpy.data.orphans_purge(do_recursive=True);bpy.ops.object.select_all(action='SELECT');bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'campus-game.glb'),export_format='GLB',use_selection=True,export_animations=False,export_cameras=False,export_lights=False,export_extras=True,export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,export_draco_position_quantization=16)
report={'deduplicated_materials':replaced,'world_uv_meshes':world_uv,'render_meshes':len(scene.objects),'used_materials':len({m.name for o in scene.objects for m in o.data.materials if m}),'glb_bytes':(OUT/'campus-game.glb').stat().st_size,'compression':'Draco, 16-bit position quantization'}
(OUT/'optimization.json').write_text(json.dumps(report,indent=2));print('CAMPUS_OPTIMIZED',report,flush=True)
