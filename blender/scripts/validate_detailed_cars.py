import bpy,json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2]
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender/chung-ling-campus-cars.blend'))
collection=bpy.data.collections['17 · Detailed parked cars'];roots=[o for o in collection.objects if o.type=='EMPTY'];assert len(roots)==7
results=[]
for root in roots:
 parts=list(root.children);assert all(o.type=='MESH' for o in parts)
 tyre=[o for o in parts if o.name.startswith('Tyre / shaped sidewall')];assert len(tyre)==4
 bottom=min((o.matrix_world@Vector(v)).z for o in tyre for v in o.bound_box);assert abs(bottom-.37)<.005
 points=[o.matrix_world@Vector(v) for o in parts for v in o.bound_box]
 extent=[max(abs(v[a]-root.location[a]) for v in points) for a in [0,1]]
 assert extent[0]<2.4 and extent[1]<1.85,(root.name,extent)
 results.append({'name':root.name,'parts':len(parts),'ground_contact':bottom,'collision_half_extents':extent})
for name in ['Node_471','Node_480','Node_489','Node_498','Node_507','Node_516','Node_525']:
 assert all(o.hide_render for o in bpy.data.objects[name].children_recursive)
deps=bpy.context.evaluated_depsgraph_get()
for root in roots:
 origin=root.location.copy();origin.z=3
 hit,point,normal,index,obj,matrix=bpy.context.scene.ray_cast(deps,origin,Vector((0,0,-1)))
 assert hit and obj.name.startswith('Sedan / curved roof') and 1.82<point.z<1.86,(root.name,obj.name if obj else None)
def character(o):
 while o:
  if o.name=='Student rig':return True
  o=o.parent
 return False
sources=[o.name for o in bpy.context.scene.objects if o.type in {'MESH','CURVE','FONT'} and not o.hide_render and not o.name.startswith('Fine tropical canopy') and not character(o)]
(ROOT/'blender/game/campus/source-objects.json').write_text(json.dumps(sources,indent=2))
report={'legacy_roof_overlap_absent':True,'vehicles':7,'wheel_count':28,'old_cars_hidden':True,'original_collision_envelopes_preserved':True,'checks':results}
(ROOT/'blender/game/cars/validation.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
