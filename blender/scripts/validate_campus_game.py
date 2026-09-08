import json,struct,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/game/campus';raw=(OUT/'campus-game.glb').read_bytes();magic,version,length=struct.unpack_from('<III',raw);assert magic==0x46546c67 and version==2 and length==len(raw)
size=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+size]);assert len(doc['scenes'])==1
assert 'KHR_draco_mesh_compression' in doc['extensionsRequired']
assert len(doc['meshes'])>500 and len(doc['meshes'])<700
assert all('KHR_draco_mesh_compression' in p.get('extensions',{}) for m in doc['meshes'] for p in m['primitives'])
sources=json.loads((OUT/'source-objects.json').read_text())
for prefix in ['Green assembly floor','Recessed clear window pane','Ceramic roof tiles / section','Pitch painted centre circle','Clock Roman numeral','Dewan foyer mirror']:
 assert any(n.startswith(prefix) for n in sources),prefix
assert not any(n.startswith('Fine tropical canopy') for n in sources)
assert sum(n.startswith('Sedan / sculpted body shell') for n in sources)==7
assert sum(n.startswith('Tyre / shaped sidewall') for n in sources)==28
assert sum(n.startswith('Fan swept blade') for n in sources)==60
assert len([m for m in doc['materials'] if 'Car paint / parked' in m['name']])==7
assert all('KHR_materials_clearcoat' in m.get('extensions',{}) for m in doc['materials'] if 'Car paint / parked' in m['name'])
assert any(n.get('extras',{}).get('asset_role')=='interactive_mesh' for n in doc['nodes'])
assert len(raw)<30000000
report={'glb_valid':True,'scene_count':1,'meshes':len(doc['meshes']),'materials':len(doc['materials']),'embedded_images':len(doc.get('images',[])),'draco_compressed':True,'source_features_preserved':True,'canopies_external_lod':True,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()}
(OUT/'validation.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
