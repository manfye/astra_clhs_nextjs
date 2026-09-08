"""Bake metre-scale turf variation from the master and apply it to the game mesh."""
import bpy,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/game/campus';target=OUT/'campus-game.blend'
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender/chung-ling-campus-surfaces.blend'))
mat=bpy.data.materials['Landscape / mixed tropical turf'].copy();n=mat.node_tree.nodes;l=mat.node_tree.links;p=n['Principled BSDF'];out=next(v for v in n if v.type=='OUTPUT_MATERIAL');em=n.new('ShaderNodeEmission');l.new(p.inputs['Base Color'].links[0].from_socket,em.inputs['Color']);l.new(em.outputs[0],out.inputs['Surface'])
# Periodic 4D noise makes both tile edges agree; ordinary world noise leaves
# rectangular seams when repeated over a football field.
uvnode=n.new('ShaderNodeTexCoord');separate=n.new('ShaderNodeSeparateXYZ');l.new(uvnode.outputs['UV'],separate.inputs[0])
values=[]
for axis in ['X','Y']:
 angle=n.new('ShaderNodeMath');angle.operation='MULTIPLY';angle.inputs[1].default_value=6.283185307;l.new(separate.outputs[axis],angle.inputs[0])
 for operation in ['COSINE','SINE']:
  trig=n.new('ShaderNodeMath');trig.operation=operation;l.new(angle.outputs[0],trig.inputs[0]);values.append(trig.outputs[0])
combine=n.new('ShaderNodeCombineXYZ')
for index in range(3):l.new(values[index],combine.inputs[index])
noise=n.new('ShaderNodeTexNoise');noise.noise_dimensions='4D';noise.inputs['Scale'].default_value=1.8;noise.inputs['Detail'].default_value=4;l.new(combine.outputs[0],noise.inputs['Vector']);l.new(values[3],noise.inputs['W'])
colour=n.new('ShaderNodeMixRGB');colour.inputs[1].default_value=(.09,.135,.028,1);colour.inputs[2].default_value=(.24,.29,.088,1);l.new(noise.outputs['Fac'],colour.inputs[0]);l.new(colour.outputs[0],em.inputs['Color'])
scene=bpy.data.scenes.new('Turf bake');bpy.context.window.scene=scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=4
bpy.ops.mesh.primitive_plane_add(size=16);plane=bpy.context.object;plane.data.materials.append(mat);img=bpy.data.images.new('Turf / 16 metre colour tile',1024,1024,alpha=False);node=n.new('ShaderNodeTexImage');node.image=img;n.active=node;bpy.ops.object.bake(type='EMIT');path=OUT/'textures/turf-16m.png';img.filepath_raw=str(path);img.file_format='PNG';img.save()
bpy.ops.wm.open_mainfile(filepath=str(target));scene=bpy.context.scene;image=bpy.data.images.load(str(path));changed=0
for ob in scene.objects:
 if any(m and 'Landscape / mixed tropical turf' in m.name for m in ob.data.materials):
  for face in ob.data.polygons:
   axis=max(range(3),key=lambda a:abs(face.normal[a]));axes=[(1,2),(0,2),(0,1)][axis]
   for li in face.loop_indices:
    v=ob.data.vertices[ob.data.loops[li].vertex_index].co;ob.data.uv_layers.active.data[li].uv=(v[axes[0]]/16,v[axes[1]]/16)
  changed+=1
for m in bpy.data.materials:
 if 'Landscape / mixed tropical turf' in m.name:
  p=m.node_tree.nodes.get('Principled BSDF')
  if p and p.inputs['Base Color'].is_linked:p.inputs['Base Color'].links[0].from_node.image=image
  if p and p.inputs['Normal'].is_linked:
   normal=p.inputs['Normal'].links[0].from_node
   if normal.type=='NORMAL_MAP' and normal.inputs['Color'].is_linked:
    tex=normal.inputs['Color'].links[0].from_node;mapping=m.node_tree.nodes.new('ShaderNodeMapping');mapping.inputs['Scale'].default_value=(16,16,16);coord=m.node_tree.nodes.new('ShaderNodeTexCoord');m.node_tree.links.new(coord.outputs['UV'],mapping.inputs['Vector']);m.node_tree.links.new(mapping.outputs['Vector'],tex.inputs['Vector'])
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True);bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(OUT/'campus-game.glb'),export_format='GLB',use_selection=True,export_animations=False,export_cameras=False,export_lights=False,export_extras=True,export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,export_draco_position_quantization=16)
(OUT/'turf-bake.json').write_text(json.dumps({'tile_metres':16,'texture_resolution':1024,'updated_meshes':changed,'glb_bytes':(OUT/'campus-game.glb').stat().st_size},indent=2));print('TURF_REBAKED',changed,flush=True)
