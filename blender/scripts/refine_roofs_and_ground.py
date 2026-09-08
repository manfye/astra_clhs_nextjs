"""Physical roof tiles and multi-scale ground surfaces, separate editable pass."""
import bpy,math,random,json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender';target=OUT/'chung-ling-campus-surfaces.blend'
if target.exists():raise RuntimeError('Preserve the existing surface master before regeneration.')
bpy.ops.wm.open_mainfile(filepath=str(OUT/'chung-ling-campus-exterior.blend'));scene=bpy.context.scene
source=(OUT/'scripts/build_campus.py').read_text();exec(compile(source[source.index('C=None;'):source.index('site=collection(')],'helpers','exec'))
surfaces=collection('14 · Physical tiles and ground surfaces');use(surfaces)
rng=random.Random(91126)
def rgb(hex):
 vals=[int(hex[i:i+2],16)/255 for i in [0,2,4]]
 return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in vals)
def surface(name,low,high,scale,roughness,fine_scale,bump_distance):
 m=mat(name,low,roughness);n=m.node_tree.nodes;l=m.node_tree.links;p=n['Principled BSDF'];geo=n.new('ShaderNodeNewGeometry')
 noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=scale;noise.inputs['Detail'].default_value=4;l.new(geo.outputs['Position'],noise.inputs['Vector'])
 mix=n.new('ShaderNodeMixRGB');mix.inputs[1].default_value=(*low,1);mix.inputs[2].default_value=(*high,1);l.new(noise.outputs['Fac'],mix.inputs[0]);l.new(mix.outputs[0],p.inputs['Base Color'])
 fine=n.new('ShaderNodeTexNoise');fine.inputs['Scale'].default_value=fine_scale;fine.inputs['Detail'].default_value=2;l.new(geo.outputs['Position'],fine.inputs['Vector']);bump=n.new('ShaderNodeBump');bump.inputs['Distance'].default_value=bump_distance;bump.inputs['Strength'].default_value=.35;l.new(fine.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs[0],p.inputs['Normal']);return m
lawn=surface('Landscape / mixed tropical turf',(.09,.135,.028),(.24,.29,.088),.19,.91,110,.017)
road=surface('Landscape / aggregate asphalt',(.055,.059,.057),(.10,.105,.10),.7,.88,140,.004)
concrete=surface('Landscape / aged concrete paving',(.37,.36,.32),(.53,.51,.45),.55,.84,180,.003)
# Match original imported materials by their exact source colour. Avoid changing
# unrelated green furniture, window glass or mapped neighbouring buildings.
colors={rgb(h):lawn for h in ['799759','819d61','8aa56a','b0bc8b']}
colors.update({rgb('c6c2af'):concrete,rgb('bdb8a7'):concrete})
replaced=[]
for old in list(bpy.data.materials):
 if not old.name.startswith('Material_') or not old.use_nodes:continue
 p=next((n for n in old.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
 if not p:continue
 color=tuple(p.inputs['Base Color'].default_value)[:3]
 match=next((new for wanted,new in colors.items() if max(abs(a-b) for a,b in zip(color,wanted))<.003),None)
 if not match:continue
 for ob in scene.objects:
  if ob.type=='MESH':
   for slot in ob.material_slots:
    if slot.material==old:slot.material=match
 replaced.append(old.name)
# Existing road overlay has a dedicated name; its markings stay separate.
bpy.data.objects['Continuous asphalt / resolved road junctions'].data.materials[0]=road
# Add subtle longitudinal mowing variation through the turf's base shader.
n=lawn.node_tree.nodes;l=lawn.node_tree.links;p=n['Principled BSDF'];base=p.inputs['Base Color'].links[0].from_socket
geo=next(v for v in n if v.type=='NEW_GEOMETRY');separate=n.new('ShaderNodeSeparateXYZ');l.new(geo.outputs['Position'],separate.inputs[0]);wave=n.new('ShaderNodeMath');wave.operation='MULTIPLY';wave.inputs[1].default_value=math.pi/7;l.new(separate.outputs['Y'],wave.inputs[0]);sine=n.new('ShaderNodeMath');sine.operation='SINE';l.new(wave.outputs[0],sine.inputs[0]);ramp=n.new('ShaderNodeMapRange');ramp.inputs['From Min'].default_value=-1;ramp.inputs['From Max'].default_value=1;ramp.inputs['To Min'].default_value=.92;ramp.inputs['To Max'].default_value=1.04;l.new(sine.outputs[0],ramp.inputs['Value']);multiply=n.new('ShaderNodeMixRGB');multiply.blend_type='MULTIPLY';multiply.inputs[0].default_value=1;l.new(base,multiply.inputs[1]);l.new(ramp.outputs[0],multiply.inputs[2]);l.new(multiply.outputs[0],p.inputs['Base Color'])
# Replace wire-like roof rolls with overlapping curved ceramic tiles.
for ob in scene.objects:
 if ob.name.startswith(('Overlapping tile course','Individual tile roll')):
  ob.hide_render=True;ob.hide_set(True)
terracotta=[]
for i in range(5):
 terracotta.append(surface('Roof / fired clay tone '+str(i),(.21+i*.015,.061+i*.005,.027+i*.003),(.31+i*.015,.105+i*.005,.05+i*.003),3,.73,220,.002))
tile_count=0;tile_meshes=[]
for roof_id,(x,z,w,d,h) in enumerate([(7,-71,26,47,12.3),(-25,-43,39,11,12.3),(40,-42,44,12,12.3),(3,-15,124,11,8.5),(-37,16,50,9,8.5)]):
 ww,dd,rot=(d,w,math.pi/2) if w>d else (w,d,0);use(surfaces,(x,z),rot);rise=min(ww*.24,3.4)
 verts=[];faces=[];indices=[];nr=math.ceil(ww/2/.42);nc=math.ceil(dd/.48);rowstep=ww/2/nr;colstep=dd/nc
 for side in [-1,1]:
  for row in range(nr):
   for col in range(nc):
    start=row*rowstep;end=min(ww/2,start+rowstep+.035);zc=-dd/2+col*colstep;index=len(verts)
    tone=rng.randrange(5);tile_count+=1
    for dist in [start,end]:
     for k in range(5):
      zz=zc+colstep*k/4
      yy=h+rise*(1-dist/(ww/2))+.045+.026*math.sin(k*math.pi/4)+(.01 if dist==end else 0)
      verts.append(xyz(side*dist,yy,zz))
    for k in range(4):faces.append((index+k,index+k+1,index+k+6,index+k+5));indices.append(tone)
    # Visible lower edge makes the overlap read as a tile, not a painted line.
    for k in range(5):
     v=verts[index+5+k];verts.append((v[0],v[1],v[2]-.018))
    for k in range(4):faces.append((index+5+k,index+6+k,index+11+k,index+10+k));indices.append(tone)
 ob=mesh('Ceramic roof tiles / section '+str(roof_id+1),verts,faces,terracotta[0]);tile_meshes.append(ob)
 for m in terracotta[1:]:ob.data.materials.append(m)
 for p,idx in zip(ob.data.polygons,indices):p.material_index=idx;p.use_smooth=True
 ob['tile_count']=2*nr*nc;ob['game_lod']='High-detail tile mesh; use a baked normal-map roof at distance.'
exec(compile((OUT/'scripts/roof_ridge_caps.py').read_text(),'roof_ridge_caps','exec'))
# Sparse close-range grass blades add a real silhouette without carpeting the
# campus with millions of objects. One mesh; existing line markings stay clear.
use(surfaces);verts=[];faces=[]
for _ in range(14000):
 x=rng.uniform(-48,62);z=rng.uniform(-201,-128)
 if abs(x-7)<.2 or min(abs(z+197),abs(z+131))<.22 or min(abs(x+45),abs(x-59))<.22:continue
 if abs(math.hypot(x-7,z+164)-9)<.18:continue
 for j in range(3):
  a=rng.uniform(0,math.tau);w=rng.uniform(.008,.018);height=rng.uniform(.018,.048);k=len(verts)
  verts += [xyz(x-math.cos(a)*w,.48,z-math.sin(a)*w),xyz(x+math.cos(a)*w,.48,z+math.sin(a)*w),xyz(x+math.sin(a)*height*.25,.48+height,z+math.cos(a)*height*.25)]
  faces.append((k,k+1,k+2))
blades=mesh('Playing field / close-range grass blades',verts,faces,lawn);blades['game_lod']='Optional near-field detail; hide beyond walking range.'
exec(compile((OUT/'scripts/field_markings.py').read_text(),'field_markings','exec'))
scene['surface_pass']='Five roof sections with physical overlapping clay tiles; multi-scale turf, aggregate asphalt and concrete; sparse near-field grass. Interpretation, not surveyed.'
use(surfaces)
d=bpy.data.cameras.new('12 · Ceramic roof close detail');cam=bpy.data.objects.new(d.name,d);surfaces.objects.link(cam);cam.location=xyz(-16,19,-53);cam.rotation_euler=(Vector(xyz(-25,14,-43))-cam.location).to_track_quat('-Z','Y').to_euler();d.lens=52
scene.camera=bpy.data.objects['01 · Whole school from front'];scene.render.resolution_percentage=100
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
r=OUT/'renders/surfaces';r.mkdir(exist_ok=True)
for key,name in [('campus','01 · Whole school from front'),('frontage','02 · Front corridors and clock'),('roof-detail','12 · Ceramic roof close detail')]:
 scene.camera=bpy.data.objects[name];scene.cycles.samples=32;scene.render.resolution_percentage=75;scene.render.filepath=str(r/(key+'.png'));bpy.ops.render.render(write_still=True)
report={'file':str(target),'physical_tiles':tile_count,'roof_meshes':len(tile_meshes),'grass_triangles':len(blades.data.polygons),'matched_ground_materials':replaced}
(OUT/'surfaces-report.json').write_text(json.dumps(report,indent=2));print('SURFACES_COMPLETE',report,flush=True)
