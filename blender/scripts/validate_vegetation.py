import json,struct,math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]/'game/vegetation'
reports=[]
for name,expected in [('near',14400),('medium',1920),('far',768)]:
 raw=(ROOT/('canopy-'+name+'.glb')).read_bytes();magic,version,length=struct.unpack_from('<III',raw);assert magic==0x46546c67 and version==2 and length==len(raw)
 size=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+size]);triangles=sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes'] for p in m['primitives']);assert triangles==expected
 if name=='far':assert doc['materials'][0]['alphaMode']=='MASK' and abs(doc['materials'][0]['alphaCutoff']-.28)<1e-5
 else:assert all('COLOR_0' in p['attributes'] for m in doc['meshes'] for p in m['primitives'])
 reports.append({'lod':name,'triangles':triangles,'bytes':len(raw)})
data=json.loads((ROOT/'placements.json').read_text());assert len(data['canopies'])==900
assert all(len(p['matrix'])==16 and all(math.isfinite(v) for v in p['matrix']) for p in data['canopies'])
report={'glbs_valid':True,'canopy_placements':900,'lods':reports,'full_detail_triangles':12960000,'distant_triangles':len(data['canopies'])*reports[-1]['triangles']}
(ROOT/'validation.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
