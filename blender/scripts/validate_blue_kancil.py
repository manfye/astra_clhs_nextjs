import bpy,json,struct
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/game/kancil';placement=json.loads((OUT/'placement.json').read_text())
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender/chung-ling-campus-kancil.blend'))
parent=bpy.data.objects['Blue Kancil / parking bay'];parts=list(parent.children)
assert len([o for o in bpy.data.objects if o.name.startswith('Detailed parked sedan ') and o.type=='EMPTY'])==7
assert len([o for o in parts if o.name.startswith('Kancil / tyre')])==4
bounds=[o.matrix_world@Vector(v) for o in parts for v in o.bound_box];lo=[min(v[i] for v in bounds) for i in range(3)];hi=[max(v[i] for v in bounds) for i in range(3)]
c=placement['collision'];assert lo[0]>=c['x']-c['w']/2 and hi[0]<=c['x']+c['w']/2
assert -hi[1]>=c['z']-c['d']/2 and -lo[1]<=c['z']+c['d']/2
assert .36<lo[2]<.39
buf=(OUT/'blue-kancil.glb').read_bytes();n=struct.unpack_from('<I',buf,12)[0];g=json.loads(buf[20:20+n]);assert any('cobalt' in m['name'] for m in g['materials']);assert 5<=len(g['meshes'])<=16
(OUT/'validation.json').write_text(json.dumps({'seven_existing_cars_preserved':True,'new_kancils':1,'tyres':4,'mesh_parts':len(parts),'ground_min':lo[2],'collision_contains_geometry':True,'glb_bytes':len(buf)},indent=2))
print('PASS blue Kancil: 7 previous cars preserved, 4 tyres, correct ground contact, GLB paint and collision bounds.')
