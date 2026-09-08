"""Preserve the previous campus master, replace its basketball with the portable detailed prop."""
import bpy,json,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUTPUT=ROOT/'blender/chung-ling-campus-sports.blend'
if OUTPUT.exists() and '--replace-generated' not in sys.argv:raise RuntimeError('Sports master exists; preserve manual edits before --replace-generated.')
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender/chung-ling-campus-cars.blend'));bpy.context.scene.frame_set(1)
parent=bpy.data.objects['Basketball / animated original'];old=list(parent.children)
for obj in old:obj.hide_render=True;obj.hide_set(True)
with bpy.data.libraries.load(str(ROOT/'blender/game/basketball/basketball-detail.blend'),link=False) as (src,dst):
 dst.objects=[name for name in src.objects if name.startswith('Basketball /')]
for obj in dst.objects:
 parent.users_collection[0].objects.link(obj);obj.parent=parent
# Keep local mesh coordinates and inherited original shot animation.
assert len(dst.objects)==2
bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT))
(ROOT/'blender/game/basketball/integration.json').write_text(json.dumps({'master':OUTPUT.name,'parent':parent.name,'new_parts':[o.name for o in dst.objects],'hidden_legacy_parts':[o.name for o in old],'inherits_original_shot_animation':True},indent=2))
