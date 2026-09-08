import bpy,json
from pathlib import Path
s=bpy.context.scene
assert Path(bpy.data.filepath).name=='chung-ling-campus-refined.blend'
assert len([o for o in s.objects if o.type=='CAMERA'])==9
assert len([o for o in s.objects if o.name.startswith('Pleated teal curtain')])==40
assert len([o for o in s.objects if o.name.startswith('Individual stage floorboard')])==192
assert len([o for o in s.objects if o.name.startswith('Fine tropical canopy')])==900
assert all(i.packed_file for i in bpy.data.images if i.source=='FILE')
for name in ['Bell swing pivot','Penalty football / animated original','Basketball / animated original']:
 assert bpy.data.objects[name].animation_data
report={'reopened':True,'curtains':40,'stage_boards':192,'canopies':900,'cameras':9,'textures_packed':True,'animations_preserved':True}
(Path(__file__).resolve().parents[1]/'refinement-validation.json').write_text(json.dumps(report,indent=2))
print('REFINEMENT_VALIDATED',report)
