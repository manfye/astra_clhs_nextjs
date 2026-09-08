import bpy,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/renders/cinematic'
bpy.ops.wm.open_mainfile(filepath=str(OUT/'campus-walk-film.blend'));scene=bpy.context.scene;rig=bpy.data.objects['Student rig'];feet=[]
for obj in rig.children:
 if obj.type!='MESH':continue
 groups={g.index for g in obj.vertex_groups if g.name.startswith('foot.')}
 indices=[v.index for v in obj.data.vertices if any(g.group in groups and g.weight>.5 for g in v.groups)]
 if indices:feet.append((obj,indices))
checks=[]
for frame in [73,85,97,109,120,145,169,193,217,240]:
 scene.frame_set(frame);dg=bpy.context.evaluated_depsgraph_get();lowest=999
 for obj,indices in feet:
  ev=obj.evaluated_get(dg);mesh=ev.to_mesh();lowest=min(lowest,min((ev.matrix_world@mesh.vertices[i].co).z for i in indices));ev.to_mesh_clear()
 checks.append({'frame':frame,'lowest_shoe_z':lowest,'root_y':rig.location.y});assert abs(lowest-.377)<.002,(frame,lowest)
assert checks[0]['root_y']-checks[-1]['root_y']>5.9
(OUT/'animation-validation.json').write_text(json.dumps({'sampled_ground_contact_passed':True,'pavement_z':.375,'checks':checks},indent=2));print('PASS: sampled shoe contact and six-metre walking progression.')
