"""Physical finish and fixture pass on the latest campus, preserving earlier masters."""
import bpy,math,random,json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender';target=OUT/'chung-ling-campus-hall-finishes.blend'
if target.exists():raise RuntimeError('Preserve the existing hall finishes master before regeneration.')
bpy.ops.wm.open_mainfile(filepath=str(OUT/'chung-ling-campus-character.blend'));scene=bpy.context.scene
source=(OUT/'scripts/build_campus.py').read_text();exec(compile(source[source.index('C=None;'):source.index('site=collection(')],'helpers','exec'))
finish=collection('16 · Dewan / physical finishes and fixtures');use(finish,(7,-78),math.pi)
def principled(material):return material.node_tree.nodes.get('Principled BSDF')
def noise(mat,scale,detail=3,stretch=(1,1,1)):
 n=mat.node_tree.nodes;l=mat.node_tree.links;coord=n.new('ShaderNodeNewGeometry');mapping=n.new('ShaderNodeVectorMath');mapping.operation='MULTIPLY';mapping.inputs[1].default_value=stretch;l.new(coord.outputs['Position'],mapping.inputs[0]);tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=scale;tex.inputs['Detail'].default_value=detail;l.new(mapping.outputs['Vector'],tex.inputs['Vector']);return tex
floor=bpy.data.materials['Hall / polished green sports floor'];n=floor.node_tree.nodes;l=floor.node_tree.links;p=principled(floor)
wear=noise(floor,1.8,3,(1,1,.5));ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.2;ramp.color_ramp.elements[0].color=(.39,.39,.39,1);ramp.color_ramp.elements[1].position=.8;ramp.color_ramp.elements[1].color=(.56,.56,.56,1);l.new(wear.outputs['Fac'],ramp.inputs[0]);l.new(ramp.outputs[0],p.inputs['Roughness'])
colour=n.new('ShaderNodeMixRGB');colour.inputs[1].default_value=(.048,.18,.127,1);colour.inputs[2].default_value=(.065,.205,.145,1);l.new(wear.outputs['Fac'],colour.inputs[0]);l.new(colour.outputs[0],p.inputs['Base Color'])
# The original 8 mm line boxes floated above the floor. Paint is now 0.6 mm
# above its actual surface and no longer casts a curb-like shadow.
paint_count=0
for obj in scene.objects:
 if obj.name.startswith(('Badminton sideline','Badminton cross line','Service centre line')):
  obj.scale.z*=.075;obj.location.z=.3804;paint_count+=1
 if obj.name.startswith('Timber floor circulation band'):obj.scale.z*=.08;obj.location.z=.3807
# Wood grain follows the long axis of the stage boards. Restrained tonal and
# roughness variation preserves a varnished timber appearance under changing light.
wood=bpy.data.materials['Hall / warm oak stage'];n=wood.node_tree.nodes;l=wood.node_tree.links;p=principled(wood);grain=noise(wood,5,4,(.18,24,5));mix=n.new('ShaderNodeMixRGB');mix.inputs[1].default_value=(.205,.117,.053,1);mix.inputs[2].default_value=(.43,.278,.136,1);l.new(grain.outputs['Fac'],mix.inputs[0]);l.new(mix.outputs[0],p.inputs['Base Color']);p.inputs['Roughness'].default_value=.43
bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.16;bump.inputs['Distance'].default_value=.0007;l.new(grain.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs[0],p.inputs['Normal'])
# Separate subtle board tones rather than a single perfectly uniform slab.
random.seed(940);variants=[]
for i in range(5):
 variant=wood.copy();variant.name='Stage oak / board tone '+str(i+1)
 for node in variant.node_tree.nodes:
  if node.type=='MIX_RGB':
   for index in [1,2]:node.inputs[index].default_value=(*(v*(.92+i*.04) for v in node.inputs[index].default_value[:3]),1)
 variants.append(variant)
for obj in scene.objects:
 if obj.name.startswith('Stage oak floorboard'):obj.data=obj.data.copy();obj.data.materials.clear();obj.data.materials.append(random.choice(variants))
# Fine perforation pattern in the acoustic lining, with shallow depth only.
panel=bpy.data.materials['Hall / pale honey acoustic panels'];n=panel.node_tree.nodes;l=panel.node_tree.links;p=principled(panel);coord=n.new('ShaderNodeNewGeometry');vor=n.new('ShaderNodeTexVoronoi');vor.inputs['Scale'].default_value=65;vor.inputs['Randomness'].default_value=0;l.new(coord.outputs['Position'],vor.inputs['Vector']);holes=n.new('ShaderNodeMath');holes.operation='LESS_THAN';holes.inputs[1].default_value=.16;l.new(vor.outputs['Distance'],holes.inputs[0]);bump=n.new('ShaderNodeBump');bump.invert=True;bump.inputs['Strength'].default_value=.28;bump.inputs['Distance'].default_value=.001;l.new(holes.outputs[0],bump.inputs['Height']);l.new(bump.outputs[0],p.inputs['Normal'])
# Hardware omitted from the earlier simplified wire fan representations.
metal=mat('Hall fan / aged powder coat',(.38,.40,.37),.6,.15);dark=mat('Hall hardware / graphite',(.035,.037,.031),.68);warm=mat('Stage fixture reflector',(.55,.52,.43),.24,.8);rubber=mat('Stage cables / matte rubber',(.014,.015,.012),.88)
for side in [-1,1]:
 for z in range(-22,16,4):
  cx=side*11.46;y=6.05
  box('Fan wall bracket plate',.025,.20,.13,side*11.78,y-.28,z,metal,bevel=.012)
  tube('Fan angled support',[(side*11.78,y-.29,z),(side*11.55,y-.29,z),(side*11.53,y-.05,z)],.027,metal)
  sphere('Fan motor housing',side*11.60,y,z,(.11,.105,.11),metal)
  for blade in range(3):
   theta=blade*math.tau/3;verts=[]
   for r,a in [(.065,theta-.1),(.27,theta+.1),(.285,theta+.43),(.17,theta+.69),(.07,theta+.45)]:verts.append(xyz(cx+side*.035,y+r*math.cos(a),z+r*math.sin(a)))
   obj=mesh('Fan swept blade',verts,[(0,1,2,3,4)],metal);solid=obj.modifiers.new('Pressed blade thickness','SOLIDIFY');solid.thickness=.003
  tube('Fan electrical lead',[(side*11.68,y-.09,z),(side*11.82,y-.42,z),(side*11.83,5.20,z)],.008,rubber)
  box('Fan speed switch box',.065,.13,.09,side*11.75,5.17,z,plaster if 'plaster' in globals() else bpy.data.materials['Hall / warm white painted plaster'],bevel=.01)
# Recessed stage downlights and bar-mounted theatre luminaires.
for x in [-8,-6,-4,-2,0,2,4,6,8]:
 ring('Stage downlight bezel',.115,6.46,x,-23.36,warm,.012)
 sphere('Stage downlight lens',x,6.448,-23.36,(.083,.083,.014),bpy.data.materials['Hall / fluorescent diffuser'])
for x in [-8,-4,0,4,8]:
 tube('Theatre light mounting yoke',[(x-.17,6.9,-24),(x-.17,6.55,-24),(x+.17,6.55,-24),(x+.17,6.9,-24)],.016,dark)
 box('Theatre spotlight body',.26,.26,.34,x,6.61,-24,dark,bevel=.04)
 box('Theatre spotlight front lens',.19,.19,.012,x,6.60,-23.825,warm,bevel=.025)
 for side in [-1,1]:box('Theatre spotlight barn door',.13,.28,.014,x+side*.18,6.60,-23.82,dark,bevel=.008)
tube('Stage lighting suspension bar',[(-10,6.94,-24),(10,6.94,-24)],.028,dark)
# Scale-correct cables and stage sockets are secondary details, not new paths.
for x in [-8.4,8.4]:
 box('Stage power outlet plate',.14,.16,.012,x,1.58,-25.81,bpy.data.materials['Hall / warm white painted plaster'],bevel=.006)
 for dx in [-.026,.026]:box('Socket pin opening',.009,.022,.004,x+dx,1.58,-25.801,dark)
tube('Lectern microphone cable',[(.12,1.26,-22.55),(.18,1.26,-22.75),(.30,1.26,-23.05),(1.15,1.26,-23.12),(1.48,1.26,-23.38),(1.33,1.26,-23.72),(.76,1.26,-23.77),(.59,1.26,-23.50),(1.03,1.26,-23.31),(2.2,1.26,-23.70),(5.6,1.26,-25.45)],.007,rubber)
scene['hall_finish_pass']='Flush court paint, restrained floor wear, directional stage grain, perforated acoustic lining, fan blades and mounting hardware, theatre light fixtures and stage services. Photo-inspired interpretations; no surveyed dimensions.'
scene.camera=bpy.data.objects['03 · Full dewan'];scene.camera.data.lens=23;scene.cycles.samples=48;scene.cycles.device='CPU';scene.render.resolution_x=1600;scene.render.resolution_y=1000;scene.render.resolution_percentage=75
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
renders=OUT/'renders/hall-finishes';renders.mkdir(exist_ok=True)
for name,camera in [('hall','03 · Full dewan'),('hall-rear','10 · Hall looking back from stage')]:
 scene.camera=bpy.data.objects[camera];scene.render.filepath=str(renders/(name+'.png'));bpy.ops.render.render(write_still=True)
report={'court_paint_objects':paint_count,'fan_blades':sum(o.name.startswith('Fan swept blade') for o in finish.objects),'stage_downlights':9,'stage_spotlights':5,'file':str(target),'approximate':True};(OUT/'hall-finishes-report.json').write_text(json.dumps(report,indent=2));print(report)
