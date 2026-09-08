import json,struct,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/game/student'
raw=(OUT/'student-game.glb').read_bytes();assert raw[:4]==b'glTF'
size=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+size]);assert len(doc['scenes'])==1
assert len(doc.get('skins',[]))>=1
joints={i for skin in doc['skins'] for i in skin['joints']};assert len(joints)==16
assert doc.get('animations')
for mesh in doc['meshes']:
 for primitive in mesh['primitives']:
  assert 'JOINTS_0' in primitive['attributes'] and 'WEIGHTS_0' in primitive['attributes']
assert len(doc['meshes'])==14 and len(raw)<1500000
report={'scenes':1,'rigged_meshes':len(doc['meshes']),'bones':len(joints),'animation_clips':len(doc['animations']),'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()}
(OUT/'validation.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
