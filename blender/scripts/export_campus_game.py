"""Export the visible detailed campus, with standard PBR textures and static batches.
Canopy instances are supplied by the separate vegetation LOD library. Earlier
masters remain read-only. Interactive objects retain separate named meshes.
"""
import bpy,math,json,hashlib,struct
from pathlib import Path
from collections import defaultdict
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/game/campus';OUT.mkdir(exist_ok=True);(OUT/'textures').mkdir(exist_ok=True)
SOURCE=ROOT/'blender/chung-ling-campus-cars.blend'
bpy.ops.wm.open_mainfile(filepath=str(SOURCE));source_scene=bpy.context.scene
def is_character(o):
 while o:
  if o.name=='Student rig':return True
  o=o.parent
 return False
originals=[o for o in source_scene.objects if o.type in {'MESH','CURVE','FONT'} and not o.hide_render and not o.name.startswith('Fine tropical canopy') and not is_character(o)]
game=bpy.data.scenes.new('Campus game export');bpy.context.window.scene=game;game.render.engine='CYCLES';game.cycles.device='CPU';game.cycles.samples=4;game.render.bake.margin=4
used={m.name:m for o in originals for m in o.data.materials if m}
normal_cache={};converted={};baked=[]
def bake(old,kind):
 copy=old.copy();nodes=copy.node_tree.nodes;links=copy.node_tree.links;p=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
 if kind in ['colour','roughness']:
  channel='Base Color' if kind=='colour' else 'Roughness'
  out=next(n for n in nodes if n.type=='OUTPUT_MATERIAL');em=nodes.new('ShaderNodeEmission')
  if p.inputs[channel].is_linked:links.new(p.inputs[channel].links[0].from_socket,em.inputs['Color'])
  else:em.inputs['Color'].default_value=p.inputs['Base Color'].default_value
  links.new(em.outputs[0],out.inputs['Surface'])
 bpy.ops.mesh.primitive_plane_add(size=1);plane=bpy.context.object;plane.data.materials.append(copy)
 img=bpy.data.images.new(old.name+' / '+kind,512,512,alpha=False)
 if kind in ['normal','roughness']:img.colorspace_settings.name='Non-Color'
 tex=nodes.new('ShaderNodeTexImage');tex.image=img;nodes.active=tex
 bpy.ops.object.bake(type='NORMAL' if kind=='normal' else 'EMIT')
 slug=hashlib.sha256((old.name+kind).encode()).hexdigest()[:12];img.filepath_raw=str(OUT/'textures'/f'{slug}-{kind}.png');img.file_format='PNG';img.save()
 bpy.data.objects.remove(plane,do_unlink=True);bpy.data.materials.remove(copy);baked.append(img.name);return img
for index,(name,old) in enumerate(used.items()):
 new=old.copy();new.name='Game / '+name;converted[name]=new
 if not old.use_nodes:continue
 src=next((n for n in old.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
 if not src:continue
 nodes=new.node_tree.nodes;links=new.node_tree.links;p=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
 # Retain original image-based signs, uniforms and glazing; bake procedural colours.
 if src.inputs['Base Color'].is_linked and not any(n.type=='TEX_IMAGE' for n in old.node_tree.nodes):
  img=bake(old,'colour');tex=nodes.new('ShaderNodeTexImage');tex.image=img;links.new(tex.outputs['Color'],p.inputs['Base Color'])
 if src.inputs['Roughness'].is_linked:
  img=bake(old,'roughness');tex=nodes.new('ShaderNodeTexImage');tex.image=img;links.new(tex.outputs['Color'],p.inputs['Roughness'])
 if src.inputs['Normal'].is_linked:
  key=tuple((n.type,tuple(round(float(n.inputs[v].default_value),5) for v in ('Scale','Detail') if v in n.inputs)) for n in old.node_tree.nodes if n.type=='TEX_NOISE')+tuple((n.type,round(n.inputs['Strength'].default_value,5),round(n.inputs['Distance'].default_value,5)) for n in old.node_tree.nodes if n.type=='BUMP')
  if key:
   if key not in normal_cache:normal_cache[key]=bake(old,'normal')
   tex=nodes.new('ShaderNodeTexImage');tex.image=normal_cache[key];normal=nodes.new('ShaderNodeNormalMap');links.new(tex.outputs['Color'],normal.inputs['Color']);links.new(normal.outputs[0],p.inputs['Normal'])
 if index%50==0:print('MATERIAL',index,'/',len(used),flush=True)
print('PBR_READY',len(used),len(baked),flush=True)
bpy.context.window.scene=source_scene;deps=bpy.context.evaluated_depsgraph_get();groups=defaultdict(list);individual=[];source_names=[]
def ancestry(o):
 names=[]
 while o:names.append(o.name);o=o.parent
 return ' / '.join(names)
for i,o in enumerate(originals):
 data=bpy.data.meshes.new_from_object(o.evaluated_get(deps),depsgraph=deps)
 if not data.polygons:bpy.data.meshes.remove(data);continue
 data.transform(o.matrix_world)
 preserve_uv=any(m and m.use_nodes and any(n.type=='TEX_IMAGE' for n in m.node_tree.nodes) for m in o.data.materials)
 if not preserve_uv:
  for layer in list(data.uv_layers):data.uv_layers.remove(layer)
 for j,m in enumerate(data.materials):
  if m:data.materials[j]=converted[m.name]
 # Keep source UVs for signs. Procedural additions receive metre-scale planar UVs.
 if not data.uv_layers:
  uv=data.uv_layers.new(name='Surface metres')
  for poly in data.polygons:
   axis=max(range(3),key=lambda a:abs(poly.normal[a]));axes=[(1,2),(0,2),(0,1)][axis]
   for li in poly.loop_indices:
    v=data.vertices[data.loops[li].vertex_index].co;uv.data[li].uv=(v[axes[0]],v[axes[1]])
 ob=bpy.data.objects.new(o.name,data);game.collection.objects.link(ob);ob['source_object']=o.name;source_names.append(o.name)
 chain=ancestry(o)
 if any(word in chain for word in ['Yew','Student in white','Penalty football','Basketball activity','Bell swing','Dewan foyer mirror']):
  ob['asset_role']='interactive_mesh';individual.append(ob)
 else:
  center=sum((v.co for v in data.vertices),Vector())/len(data.vertices);groups[(math.floor(center.x/60),math.floor(center.y/60))].append(ob)
 if i%1000==0:print('GEOMETRY',i,'/',len(originals),flush=True)
bpy.context.window.scene=game
for chunk,objects in groups.items():
 bpy.ops.object.select_all(action='DESELECT')
 for ob in objects:ob.select_set(True)
 bpy.context.view_layer.objects.active=objects[0]
 if len(objects)>1:bpy.ops.object.join()
 joined=bpy.context.object
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.separate(type='MATERIAL');bpy.ops.object.mode_set(mode='OBJECT')
 for ob in list(bpy.context.selected_objects):
  bpy.context.view_layer.objects.active=ob;bpy.ops.object.material_slot_remove_unused();ob.name=f'Campus chunk {chunk[0]},{chunk[1]} / '+ob.data.materials[0].name;ob['asset_role']='static_chunk';ob['chunk']=list(chunk)
print('BATCHED',len(game.objects),flush=True)
for other in list(bpy.data.scenes):
 if other!=game:bpy.data.scenes.remove(other)
bpy.data.orphans_purge(do_recursive=True)
bpy.ops.object.select_all(action='SELECT')
triangles=0
for o in game.objects:o.data.calc_loop_triangles();triangles+=len(o.data.loop_triangles)
game['provenance']='Photo-inspired CLHS campus; OSM footprints; inferred heights and details, not surveyed.'
game['source_sha256']=hashlib.sha256(SOURCE.read_bytes()).hexdigest()
game['limitations']='Static posed interactive meshes; animation controllers and full collision integration remain external. Canopies load from vegetation library.'
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'campus-game.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'campus-game.glb'),export_format='GLB',use_selection=True,export_animations=False,export_cameras=False,export_lights=False,export_extras=True)
report={'source':str(SOURCE),'source_objects':len(originals),'render_meshes':len(game.objects),'interactive_meshes':len(individual),'triangles':triangles,'materials':len(used),'baked_images':len(baked),'bytes':(OUT/'campus-game.glb').stat().st_size,'source_sha256':game['source_sha256']}
(OUT/'report.json').write_text(json.dumps(report,indent=2));(OUT/'source-objects.json').write_text(json.dumps(source_names,indent=2));print('CAMPUS_GAME_EXPORTED',report,flush=True)
