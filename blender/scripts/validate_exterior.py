import bpy,json
from pathlib import Path
from mathutils import Vector
s=bpy.context.scene
assert Path(bpy.data.filepath).name=='chung-ling-campus-exterior.blend'
panes=[o for o in s.objects if o.name.startswith('Recessed clear window pane')]
assert len(panes)==72
assert all(not o.hide_render for o in panes)
assert len([o for o in s.objects if o.name.startswith('Window latch lever')])==24
assert bpy.data.objects['Campus part 00661'].hide_render
assert bpy.data.objects['Campus part 00662'].hide_render
assert not bpy.data.objects['Central facade / retained original trim'].hide_render
assert len([o for o in s.objects if o.name.startswith('Clock Roman numeral')])==12
assert len([o for o in s.objects if o.name.startswith('Raised school character')])==4
assert len([o for o in s.objects if o.name.startswith('Leafy entrance topiary')])==6
assert len([o for o in s.objects if o.name.startswith('Glass pane / clear daylight opening')])==20
assert not bpy.data.objects['Dewan foyer mirror'].hide_render
assert all(i.packed_file for i in bpy.data.images if i.source=='FILE')
# Window centres are open through the masonry and hit the recessed glass first.
deps=bpy.context.evaluated_depsgraph_get();hits=[]
for side in [-1,1]:
 for x0 in [6.4,11.6,16.8]:
  for h in [6.05,9.85]:
   eye=Vector((7+side*x0+.25,108.1,h+.25))
   hit,point,normal,index,obj,matrix=s.ray_cast(deps,eye,Vector((0,-1,0)),distance=1)
   assert hit and obj.name.startswith('Recessed clear window pane'), (eye,obj.name if hit else None)
   hits.append(obj.name)
report={'reopened':True,'window_openings_ray_checked':len(hits),'clear_panes':72,'window_latches':24,'roman_numerals':12,'raised_chinese_characters':4,'leafy_topiaries':6,'detailed_hall_preserved':True,'textures_packed':True}
(Path(__file__).resolve().parents[1]/'exterior-validation.json').write_text(json.dumps(report,indent=2));print('EXTERIOR_VALIDATED',report)
