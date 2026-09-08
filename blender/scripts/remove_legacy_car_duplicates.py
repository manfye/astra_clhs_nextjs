"""Remove the second set of box cars embedded in the original campus material batches.
Only complete connected components wholly inside the seven original car envelopes
are removed. Other geometry sharing the material is retained.
"""
import bpy,bmesh,json,hashlib,sys
from pathlib import Path
from mathutils import Vector,Matrix
ROOT=Path(__file__).resolve().parents[2];master=ROOT/'blender/chung-ling-campus-cars.blend';game=ROOT/'blender/game/campus/campus-game.blend'
bpy.ops.wm.open_mainfile(filepath=str(master))
matrices=[bpy.data.objects[name].matrix_world.inverted().copy() for name in ['Node_471','Node_480','Node_489','Node_498','Node_507','Node_516','Node_525']]
def inside(point,index):
 v=matrices[index]@point
 return abs(v.x)<2.3 and abs(v.y)<1.10 and .26<v.z<1.94

def remove_components(obj,preserve):
 # Broad world bounding-box rejection before building adjacency.
 bounds=[obj.matrix_world@Vector(p) for p in obj.bound_box]
 if not any(all(max((matrices[i]@v)[axis] for v in bounds)>lo and min((matrices[i]@v)[axis] for v in bounds)<hi for axis,lo,hi in [(0,-2.3,2.3),(1,-1.1,1.1),(2,.26,1.94)]) for i in range(7)):return 0
 bm=bmesh.new();bm.from_mesh(obj.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00005)
 remaining=set(bm.verts);remove=[];count=0
 while remaining:
  seed=remaining.pop();component={seed};stack=[seed]
  while stack:
   v=stack.pop()
   for edge in v.link_edges:
    other=edge.other_vert(v)
    if other in remaining:remaining.remove(other);component.add(other);stack.append(other)
  centre=obj.matrix_world@seed.co;candidate=[i for i in range(7) if inside(centre,i)]
  if candidate and any(all(inside(obj.matrix_world@v.co,i) for v in component) for i in candidate):remove.extend(component);count+=1
 if not remove:bm.free();return 0
 if preserve:
  original=obj;obj=original.copy();obj.data=original.data.copy();original.users_collection[0].objects.link(obj);obj.name='Retained campus / '+original.name;original.hide_render=True;original.hide_set(True)
 if len(remove)==len(bm.verts):bm.free();bpy.data.objects.remove(obj,do_unlink=True);return count
 bmesh.ops.delete(bm,geom=remove,context='VERTS');bm.to_mesh(obj.data);bm.free();obj.data.update();return count
report={}
targets=[('master',master)] if '--master-only' in sys.argv else [('master',master),('game',game)]
for mode,path in targets:
 if mode=='game':bpy.ops.wm.open_mainfile(filepath=str(game))
 candidates=[o for o in bpy.context.scene.objects if o.type=='MESH' and not o.hide_render and ((mode=='master' and o.parent and o.parent.name=='Campus architecture and landscape') or (mode=='game' and o.get('asset_role')=='static_chunk' and not any(m and 'Car /' in m.name or m and 'Car paint /' in m.name for m in o.data.materials)))]
 count=sum(remove_components(o,mode=='master') for o in candidates);assert count in (0,84),(mode,count);report[mode]={'removed_components':count}
 if mode=='game':bpy.context.scene['source_sha256']=hashlib.sha256(master.read_bytes()).hexdigest()
 if count:
  bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
 if mode=='game' and count:
  bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=str(game.with_suffix('.glb')),export_format='GLB',use_selection=True,export_animations=False,export_cameras=False,export_lights=False,export_extras=True,export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,export_draco_position_quantization=16)
(ROOT/'blender/game/cars/legacy-cleanup.json').write_text(json.dumps(report,indent=2));print(report)
