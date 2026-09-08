"""Replace solid central facade blocks with windowed shells, preserving earlier masters."""
import bpy,bmesh,math,json,random
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender';target=OUT/'chung-ling-campus-exterior.blend'
if target.exists():raise RuntimeError('Preserve the existing exterior master before regenerating.')
bpy.ops.wm.open_mainfile(filepath=str(OUT/'chung-ling-campus-architectural.blend'))
scene=bpy.context.scene
source=(OUT/'scripts/build_campus.py').read_text();exec(compile(source[source.index('C=None;'):source.index('site=collection(')],'helpers','exec'))
exterior=collection('13 · Exterior / recessed windows and architectural detail');use(exterior)
# The imported source merges boxes by material. Identify and remove only the two
# solid 15.8 x 5.3 x 11.55 m blocks, leaving their pilasters and trims intact.
original=bpy.data.objects['Campus part 00661'];replacement=original.copy();replacement.data=original.data.copy();exterior.objects.link(replacement);replacement.name='Central facade / retained original trim'
original.hide_render=True;original.hide_set(True)
bm=bmesh.new();bm.from_mesh(replacement.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.0001)
remaining=set(bm.verts);removed=0
while remaining:
 seed=remaining.pop();group={seed};stack=[seed]
 while stack:
  for edge in stack.pop().link_edges:
   for vert in edge.verts:
    if vert in remaining:remaining.remove(vert);group.add(vert);stack.append(vert)
 pts=[replacement.matrix_world@v.co for v in group];size=[max(p[i] for p in pts)-min(p[i] for p in pts) for i in range(3)]
 if abs(size[0]-15.8)<.02 and abs(size[1]-5.3)<.02 and abs(size[2]-11.55)<.02:
  bmesh.ops.delete(bm,geom=list(group),context='VERTS');removed+=1
assert removed==2, f'Expected two solid facade blocks, found {removed}'
bm.to_mesh(replacement.data);bm.free()
for name in ['Campus part 00662','Campus part 00663']:
 ob=bpy.data.objects[name];ob.hide_render=True;ob.hide_set(True)
paint=mat('Exterior / lime-white masonry',(.73,.72,.68),.79)
frame=mat('Exterior / deep green painted steel',(.027,.069,.051),.39,.18)
seal=mat('Exterior / glazing gasket',(.016,.022,.018),.83)
glazing=mat('Exterior / subtle green clear glass',(.63,.79,.71),.105)
p=glazing.node_tree.nodes['Principled BSDF'];p.inputs['Transmission Weight'].default_value=1;p.inputs['IOR'].default_value=1.46
sill=mat('Exterior / weathered sill stone',(.62,.61,.56),.78)
interiorpaint=mat('Exterior / room interior plaster',(.56,.55,.50),.85)
# Restrained mottling, fine plaster pores and streaks at realistic scales.
n=paint.node_tree.nodes;l=paint.node_tree.links;p=n['Principled BSDF'];geo=n.new('ShaderNodeNewGeometry');noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=3.2;noise.inputs['Detail'].default_value=3;l.new(geo.outputs['Position'],noise.inputs['Vector'])
mix=n.new('ShaderNodeMixRGB');mix.inputs[1].default_value=(.68,.67,.63,1);mix.inputs[2].default_value=(.76,.75,.71,1);l.new(noise.outputs['Fac'],mix.inputs[0]);l.new(mix.outputs[0],p.inputs['Base Color'])
fine=n.new('ShaderNodeTexNoise');fine.inputs['Scale'].default_value=190;l.new(geo.outputs['Position'],fine.inputs['Vector']);bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.12;bump.inputs['Distance'].default_value=.002;l.new(fine.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],p.inputs['Normal'])
# Central wings, with segmented frontage leaving twelve genuine openings.
windows=0
for side in [-1,1]:
 cx=7+side*12.1;left=cx-7.9;right=cx+7.9
 centers=sorted(7+side*x for x in [6.4,11.6,16.8])
 for low,high in [(.375,5.025),(7.075,8.825),(10.875,11.925)]:box('Front masonry spandrel',15.8,high-low,.32,cx,(low+high)/2,-107.69,paint,bevel=.014)
 for cy in [6.05,9.85]:
  intervals=[(left,centers[0]-1.825),(centers[0]+1.825,centers[1]-1.825),(centers[1]+1.825,centers[2]-1.825),(centers[2]+1.825,right)]
  for a,b in intervals:box('Masonry between window openings',b-a,2.05,.32,(a+b)/2,cy,-107.69,paint,bevel=.014)
  for x in centers:
   windows+=1
   # Three vertical lights, each with two panes, plus putty and steel muntins.
   for dx in [-1.825,-.6083,.6083,1.825]:box('Steel window vertical frame',.055,2.045,.085,x+dx,cy,-107.64,frame,bevel=.006)
   for dy in [-1.025,0,1.025]:box('Steel window horizontal frame',3.65,.055,.085,x,cy+dy,-107.64,frame,bevel=.006)
   for dx in [-1.2167,0,1.2167]:
    for dy in [-.5125,.5125]:box('Recessed clear window pane',1.15,.955,.008,x+dx,cy+dy,-107.602,glazing)
   box('Stone window reveal sill',3.74,.085,.47,x,cy-1.055,-107.68,sill,bevel=.012)
   for dx in [-1.81,1.81]:box('Window side reveal',.06,2.05,.28,x+dx,cy,-107.7,paint,bevel=.006)
   box('Upper window reveal',3.65,.065,.28,x,cy+1.005,-107.7,paint,bevel=.006)
   for dx in [-.66,.66]:
    box('Window latch backplate',.035,.13,.014,x+dx,cy+.1,-107.72,steel,bevel=.005)
    box('Window latch lever',.025,.085,.055,x+dx,cy+.075,-107.75,steel,bevel=.006)
   for dx in [-1.79,1.79]:
    for dy in [-.65,.65]:box('Window hinge knuckle',.045,.12,.065,x+dx,cy+dy,-107.71,frame,bevel=.009)
 # Shell surfaces give daylight reflections visible interior depth without
 # inventing surveyed room arrangements behind the central frontage.
 box('Central wing rear wall',15.8,11.55,.2,cx,6.15,-102.65,interiorpaint)
 for edge in [left,right]:box('Central wing side return',.22,11.55,5.2,edge,6.15,-105.2,paint)
 for h in [.4,4.2,8,11.9]:box('Central wing internal slab',15.6,.16,5.1,cx,h,-105.2,interiorpaint)
 for x in [left+.2,right-.2]:
  tube('Painted rainwater pipe',[(x,11.7,-108),(x,1.1,-108),(x,.5,-108.22)],.044,sill)
  for h in [1.5,4.7,7.9,11.1]:box('Downpipe wall bracket',.14,.045,.16,x,h,-107.96,steel,bevel=.006)
# Individual promenade paving joints, restrained weathering and sill drips.
for x in range(-60,78,2):box('Promenade paving joint',.012,.004,7.4,x,.366,-111.6,sill)
for z in [-108,-110,-112,-114,-115.3]:box('Promenade longitudinal joint',138,.004,.012,7,.366,z,sill)
exec(compile((OUT/'scripts/front_identity_details.py').read_text(),'front_identity_details','exec'))
scene['exterior_pass']='Central front wings rebuilt as windowed shells with twelve recessed multi-pane windows, reveals, hinges, latches, downpipes and paving joints. Approximate photo-inspired dimensions.'
exec(compile((OUT/'scripts/exterior_daylight.py').read_text(),'exterior_daylight','exec'))
scene.camera=bpy.data.objects['02 · Front corridors and clock'];scene.camera.data.lens=45
# Keep a close-detail camera for assessing the actual facade, not only an aerial.
d=bpy.data.cameras.new('11 · Window reveals and frontage');cam=bpy.data.objects.new(d.name,d);exterior.objects.link(cam);cam.location=xyz(-17,7.2,-127);cam.rotation_euler=(Vector(xyz(-5,7.1,-107.6))-cam.location).to_track_quat('-Z','Y').to_euler();d.lens=47
scene.cycles.samples=48;scene.render.resolution_x=1600;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
r=OUT/'renders/exterior';r.mkdir(exist_ok=True)
for key,name in [('frontage','02 · Front corridors and clock'),('windows','11 · Window reveals and frontage')]:
 scene.camera=bpy.data.objects[name];scene.cycles.samples=32;scene.render.resolution_percentage=75;scene.render.filepath=str(r/(key+'.png'));bpy.ops.render.render(write_still=True)
(OUT/'exterior-report.json').write_text(json.dumps({'replaced_solid_blocks':removed,'recessed_windows':windows,'pane_count':windows*6,'file':str(target),'provenance':'photo-inspired, not surveyed'},indent=2))
print('EXTERIOR_COMPLETE',flush=True)
