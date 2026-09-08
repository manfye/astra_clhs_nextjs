"""Batch static meshes whose shaders do not depend on per-object coordinates."""
import bpy,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/renders/cinematic'
bpy.ops.wm.open_mainfile(filepath=str(OUT/'campus-walk-film.blend'));scene=bpy.context.scene;scene.frame_set(1)
unsafe=set()
for mat in bpy.data.materials:
 if not mat.use_nodes:continue
 for node in mat.node_tree.nodes:
  if node.type=='TEX_COORD' and (node.outputs['Generated'].is_linked or (node.outputs['Object'].is_linked and not node.object)):unsafe.add(mat.name)
  if node.type in ['OBJECT_INFO','GROUP']:unsafe.add(mat.name)
groups={};before=len([o for o in scene.objects if o.type=='MESH' and not o.hide_render]);excluded=0
for obj in list(scene.objects):
 if obj.type!='MESH' or obj.hide_render or not obj.visible_get():continue
 if any('planting' in col.name.lower() for col in obj.users_collection):continue
 ancestor=obj;animated=False
 while ancestor:
  if ancestor.type=='ARMATURE' or ancestor.animation_data or ancestor.constraints:animated=True;break
  ancestor=ancestor.parent
 if animated or any(mod.type=='ARMATURE' for mod in obj.modifiers):continue
 if any(m and m.name in unsafe for m in obj.data.materials):excluded+=1;continue
 groups.setdefault(tuple(m.name if m else '' for m in obj.data.materials),[]).append(obj)
joined=0
for mats,objects in groups.items():
 if len(objects)<2:continue
 bpy.ops.object.select_all(action='DESELECT')
 for obj in objects:obj.select_set(True)
 bpy.context.view_layer.objects.active=objects[0]
 # Evaluate modifiers before joining to preserve bevelled construction details.
 bpy.ops.object.convert(target='MESH');bpy.ops.object.join();bpy.context.object.name='Film static batch / '+(mats[0] if mats else 'unassigned');joined+=len(objects)-1
scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=32;scene.eevee.use_fast_gi=True;scene.eevee.fast_gi_quality=.75;scene.render.resolution_percentage=50
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'campus-walk-video.blend'),compress=True)
(OUT/'batch-report.json').write_text(json.dumps({'visible_meshes_before':before,'objects_combined':joined,'unsafe_shader_objects_preserved':excluded},indent=2))
scene.frame_set(120);scene.render.filepath=str(OUT/'optimized-video-test.png');bpy.ops.render.render(write_still=True)
