"""Batch the parked prop by material while preserving the editable source master."""
import bpy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/game/kancil'
bpy.ops.wm.open_mainfile(filepath=str(OUT/'blue-kancil.blend'))
col=bpy.data.collections['Blue Kancil'];groups={}
for obj in list(col.objects):
 for i in reversed(range(len(obj.data.materials))):
  if obj.data.materials[i] is None:obj.data.materials.pop(index=i)
 groups.setdefault(tuple(m.name for m in obj.data.materials),[]).append(obj)
merged=[]
for key,objects in groups.items():
 bpy.ops.object.select_all(action='DESELECT')
 for obj in objects:obj.select_set(True)
 bpy.context.view_layer.objects.active=objects[0]
 if len(objects)>1:bpy.ops.object.join()
 obj=bpy.context.object;obj.name='Kancil game / '+key[0];merged.append(obj)
bpy.ops.object.select_all(action='DESELECT')
for obj in merged:obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'blue-kancil.glb'),export_format='GLB',use_selection=True,export_animations=False)
print('KANCIL_BATCHES',len(merged))
