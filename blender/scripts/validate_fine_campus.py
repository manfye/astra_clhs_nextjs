"""Read-back checks for the saved fine master; does not mutate the .blend."""
import bpy, json, hashlib, math
from pathlib import Path
root=Path(__file__).resolve().parents[2]
scene=bpy.context.scene
assert Path(bpy.data.filepath).name=='chung-ling-campus-fine.blend'
assert len([o for o in scene.objects if o.type=='CAMERA'])==9
for prefix in ['Dewan foyer mirror','Yew taking a nap','Student in white uniform','Photo-inspired iconic bell','Photo-inspired Chung Ling front gate','Front driveway and perimeter','Form 6 block','Penalty football / animated','Basketball / animated','Goalkeeper / animated']:
 assert any(o.name.startswith(prefix) for o in scene.objects),prefix
mirror=next(o for o in scene.objects if o.name.startswith('Dewan foyer mirror'))
assert mirror.active_material.name=='True silver mirror'
for name in ['Penalty football / animated original','Basketball / animated original','Goalkeeper / animated original','Bell swing pivot']:
 ob=bpy.data.objects[name];assert ob.animation_data and ob.animation_data.action,name
assert len([o for o in scene.objects if o.name.startswith('Fine tropical canopy')])==900
assert any(c.name.startswith('Discipline Room') for c in bpy.data.collections)
assert all(math.isfinite(v) for o in scene.objects for row in o.matrix_world for v in row)
images=[i for i in bpy.data.images if i.source=='FILE']
assert all(i.packed_file for i in images),'Unpacked texture'
assert scene['source_glb_sha256']==hashlib.sha256((root/'blender/source/current-campus.glb').read_bytes()).hexdigest()
report={'saved_file_reopened':True,'objects':len(scene.objects),'mesh_objects':sum(o.type=='MESH' for o in scene.objects),'cameras':9,'packed_images':len(images),'feature_objects_verified':True,'animation_tracks_verified':True,'finite_transforms':True,'source_checksum_verified':True}
(root/'blender/fine-validation-report.json').write_text(json.dumps(report,indent=2))
print('FINE_VALIDATION_PASSED',json.dumps(report))
