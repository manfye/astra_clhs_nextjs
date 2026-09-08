"""Put the refined student in a new campus master; preserve the surfaces master."""
import bpy,json,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];SOURCE=ROOT/'blender/game/student/student-character.blend'
TARGET=ROOT/'blender/chung-ling-campus-character.blend'
if TARGET.exists() and '--replace-generated' not in sys.argv:raise RuntimeError('Character master exists; preserve edits before using --replace-generated.')
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender/chung-ling-campus-surfaces.blend'))
old=bpy.data.objects['Student in white uniform and green shorts']
for obj in [old,*old.children_recursive]:obj.hide_render=True;obj.hide_set(True)
with bpy.data.libraries.load(str(SOURCE),link=False) as (src,dst):dst.collections=['Student / shaped uniform and anatomy']
character=dst.collections[0];bpy.context.scene.collection.children.link(character)
rig=next(o for o in character.objects if o.type=='ARMATURE');rig.location=(7,103,.4)
bpy.context.scene.frame_set(1)
report={'rig_bones':len(rig.data.bones),'objects':len(character.objects),'unweighted_vertices':0}
for obj in character.objects:
 if obj.type!='MESH':continue
 for v in obj.data.vertices:
  if abs(sum(g.weight for g in v.groups)-1)>.01:report['unweighted_vertices']+=1
assert report['unweighted_vertices']==0,report
bpy.context.scene['student_pass']='Shaped generic student in white shirt and green shorts, with a 16-bone game skeleton. Not a scanned person; vigorous deformation remains a separate animation task.'
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender/chung-ling-campus-character.blend'),compress=True)
(ROOT/'blender/game/student/integration-validation.json').write_text(json.dumps(report,indent=2));print(report)
