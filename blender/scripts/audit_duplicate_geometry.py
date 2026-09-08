"""Find coincident source components across the generic campus batch and named features.
Read-only; geometry and material signatures must both agree at 0.1 mm precision.
"""
import bpy,bmesh,json,hashlib,sys
from pathlib import Path
from collections import defaultdict
ROOT=Path(__file__).resolve().parents[2];SOURCE=ROOT/'blender/chung-ling-campus-cars.blend'
bpy.ops.wm.open_mainfile(filepath=str(SOURCE));scene=bpy.context.scene
image_keys={}
def material_key(mat):
 if mat is None:return 'none'
 p=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None) if mat.use_nodes else None
 if not p:return repr(tuple(mat.diffuse_color))
 values=[]
 for name in ['Base Color','Metallic','Roughness','Transmission Weight','Alpha']:
  value=p.inputs[name].default_value
  try:value=tuple(round(float(v),5) for v in value)
  except TypeError:value=round(float(value),5)
  values.append(value)
 if p.inputs['Base Color'].is_linked:
  for node in mat.node_tree.nodes:
   if node.type=='TEX_IMAGE' and node.image:
    im=node.image
    if im.name not in image_keys:image_keys[im.name]=hashlib.sha256(bytes(im.packed_file.data)).hexdigest() if im.packed_file else im.filepath
    values.append(image_keys[im.name])
 return repr(values)
keys={m.name:material_key(m) for m in bpy.data.materials}
def generic(o):return o.parent and o.parent.name=='Campus architecture and landscape'
def components(o):
 bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001)
 remaining=set(bm.verts)
 while remaining:
  seed=remaining.pop();group={seed};stack=[seed]
  while stack:
   for edge in stack.pop().link_edges:
    for v in edge.verts:
     if v in remaining:remaining.remove(v);group.add(v);stack.append(v)
  faces={f for v in group for f in v.link_faces}
  if not faces:continue
  coords=tuple(sorted(tuple(round(float(c),4) for c in o.matrix_world@v.co) for v in group))
  mats=tuple(sorted({keys[o.data.materials[f.material_index].name] if f.material_index<len(o.data.materials) and o.data.materials[f.material_index] else 'none' for f in faces}))
  payload=tuple((round(min(v[i] for v in coords),2),round(max(v[i] for v in coords),2)) for i in range(3)) if '--bounds-only' in sys.argv else (coords,mats)
  signature=hashlib.sha256(repr(payload).encode()).hexdigest()
  yield signature,len(group),len(faces),tuple(round(sum(v[i] for v in coords)/len(coords),3) for i in range(3))
 bm.free()
refs=defaultdict(list)
for o in scene.objects:
 if o.type!='MESH' or o.hide_render or generic(o) or o.name.startswith('Fine tropical canopy'):continue
 for key,vertices,faces,center in components(o):refs[key].append(o.name)
print('REFERENCE_SIGNATURES',len(refs),flush=True)
matches=[];checked=0
for o in scene.objects:
 if o.type!='MESH' or o.hide_render or not generic(o):continue
 for key,vertices,faces,center in components(o):
  checked+=1
  if key in refs:matches.append({'generic_object':o.name,'signature':key,'reference_objects':refs[key],'vertices':vertices,'faces':faces,'center':center})
report={'source':str(SOURCE),'source_sha256':hashlib.sha256(SOURCE.read_bytes()).hexdigest(),'generic_components_checked':checked,'matching_components':len(matches),'matching_faces':sum(m['faces'] for m in matches),'matches':matches}
report['scope']='Visible base-mesh components; excludes hidden objects and fine canopy instances. Bounds-only mode is a candidate check, not proof of duplicate surfaces.'
output='coincident-bounds-audit.json' if '--bounds-only' in sys.argv else 'duplicate-geometry-audit.json'
(ROOT/'blender'/output).write_text(json.dumps(report,indent=2));print({k:v for k,v in report.items() if k!='matches'})
