"""Validate the actual GLB and continuous, radius-expanded foyer routes."""
import json, struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]/'game'
raw=(ROOT/'dewan-game.glb').read_bytes()
magic,version,length=struct.unpack_from('<III',raw)
assert magic==0x46546c67 and version==2 and length==len(raw)
size,kind=struct.unpack_from('<II',raw,12)
assert kind==0x4e4f534a
gltf=json.loads(raw[20:20+size])
assert len(gltf['meshes'])<=32, 'Hall material batching budget'
by_name={m['name']:m for m in gltf['materials']}
floor=by_name['Game / Hall / polished green sports floor']['pbrMetallicRoughness']
assert 'baseColorTexture' in floor and 'metallicRoughnessTexture' in floor
assert any('Stage oak / board tone' in name and 'baseColorTexture' in m['pbrMetallicRoughness'] for name,m in by_name.items())
assert 'Game / Hall fan / aged powder coat' in by_name
assert all(p['attributes'].get('TEXCOORD_0') is not None for m in gltf['meshes'] for p in m['primitives'])
normals=[m for m in gltf['materials'] if 'normalTexture' in m]
assert len(normals)>=5
assert 'KHR_materials_transmission' in gltf['extensionsUsed']
assert not gltf.get('animations') and not gltf.get('cameras')
data=json.loads((ROOT/'dewan-collision.json').read_text())
radius=data['character_radius']
def blocked(local_x,local_z):
    x,z=7-local_x,-78-local_z
    for box in data['boxes']:
        lo,hi=box['min'],box['max']
        if hi[1]<.45 or lo[1]>2.05:continue
        if lo[0]-radius<x<hi[0]+radius and lo[2]-radius<z<hi[2]+radius:return True
    return False
def route(points):
    for a,b in zip(points,points[1:]):
        for i in range(101):
            t=i/100
            assert not blocked(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t), (a,b,t)
for side in [-1,1]:route([(0,26),(side*3.75,26),(side*3.75,15),(0,14)])
assert blocked(0,22), 'Mirror must prevent walking straight through'
assert blocked(0,-23), 'Raised stage remains solid'
report={'glb_valid':True,'mesh_batches':len(gltf['meshes']),'normal_mapped_materials':len(normals),
        'embedded_images':len(gltf.get('images',[])), 'glass_transmission_exported':True,
        'left_and_right_mirror_routes_clear':True,'mirror_blocks_direct_route':True,
        'character_radius':radius, 'glb_bytes':len(raw)}
(ROOT/'validation.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
