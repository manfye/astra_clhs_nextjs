import bpy, json, math
from pathlib import Path
scene=bpy.context.scene
required=['03 · FORM 6 / detailed editable architecture','04 · Parking / separate vehicles and markings','05 · Covered courts / roof trusses hoops','06 · Iconic bell / crown frame bronze bell']
for name in required:assert name in bpy.data.collections,name
assert scene.unit_settings.system=='METRIC'
assert len([o for o in scene.objects if o.type=='CAMERA'])==4
assert any(o.name.startswith('Open door leaf') for o in scene.objects)
assert any(o.name.startswith('Desk / laminate') for o in scene.objects)
assert any(o.get('osm_id') for o in scene.objects)
for ob in scene.objects:
 assert all(math.isfinite(v) for v in ob.location),ob.name
 if ob.type=='MESH':
  assert len(ob.data.vertices)>0,ob.name
  assert not ob.data.validate(verbose=False),ob.name+' invalid mesh was repaired'
print('PASS: saved file reopens, collections/cameras/furniture/source IDs exist, all mesh datablocks validate.')

report_path=Path(bpy.data.filepath).parent/'build-report.json'
report=json.loads(report_path.read_text())
report.update(objects=len(scene.objects), lights=sum(o.type=='LIGHT' for o in scene.objects), validation='PASS: reopened saved file and validated every mesh')
report_path.write_text(json.dumps(report,indent=2))
