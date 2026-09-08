"""Finishes shared by the architectural builder and its render pass."""
import bpy,math
from mathutils import Vector
# Imported exterior paint and tile get restrained physical surface variation.
for m in list(bpy.data.materials):
 if not m.name.startswith('Material_') or not m.use_nodes:continue
 n=m.node_tree.nodes;l=m.node_tree.links;p=next((x for x in n if x.type=='BSDF_PRINCIPLED'),None)
 if not p or p.inputs['Base Color'].is_linked:continue
 c=tuple(p.inputs['Base Color'].default_value);r,g,b=c[:3]
 plaster=r>.45 and g>.4 and b>.3 and max(c[:3])-min(c[:3])<.3
 terracotta=r>g*1.4 and g>b*1.1 and .04<r<.6
 if not(plaster or terracotta):continue
 geo=n.new('ShaderNodeNewGeometry');noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=2.5 if plaster else 5;noise.inputs['Detail'].default_value=3;l.new(geo.outputs['Position'],noise.inputs['Vector'])
 mix=n.new('ShaderNodeMixRGB');mix.inputs[1].default_value=(*(v*.87 for v in c[:3]),1);mix.inputs[2].default_value=(*(min(1,v*1.04) for v in c[:3]),1);l.new(noise.outputs['Fac'],mix.inputs[0]);l.new(mix.outputs[0],p.inputs['Base Color']);p.inputs['Roughness'].default_value=.76
# Bowed timber fascia follows the supplied stage photograph's curved opening.
use(hall,(7,-78),math.pi)
fascia=mat('Stage / dark warm timber fascia',(.17,.075,.04),.52)
vv=[];ff=[]
for i in range(65):
 x=-10.95+i*21.9/64;lower=6.45+.38*math.cos(x/10.95*math.pi/2)
 vv += [xyz(x,lower,-23.47),xyz(x,8.12,-23.47)]
for i in range(64):k=i*2;ff.append((k,k+2,k+3,k+1))
o=mesh('Bowed proscenium fascia',vv,ff,fascia);solid=o.modifiers.new('Timber fascia depth','SOLIDIFY');solid.thickness=.12
old=bpy.data.objects.get('Hall title')
if old:old.location=xyz(0,7.18,-23.35);old.data.size=.78
# A separate dark projection surface gives the stage its photographic depth.
box('Stage projection screen',7.1,3.45,.075,0,4.24,-25.81,mat('Projection fabric',(.026,.032,.029),.86),bevel=.018)
# A useful rear-facing view matches the supplied assembly photo viewpoint.
use(hall,(7,-78),math.pi)
d=bpy.data.cameras.new('10 · Hall looking back from stage');cam=bpy.data.objects.new(d.name,d);hall.objects.link(cam);cam.location=xyz(0,2.1,-20);cam.rotation_euler=(Vector(xyz(0,4,16))-cam.location).to_track_quat('-Z','Y').to_euler();d.lens=22;d.clip_end=1000
use(hall,(7,-78),math.pi)
old=bpy.data.objects.get('Rear acoustic gallery')
if old:old.hide_render=True;old.hide_set(True)
panel=bpy.data.materials['Hall / pale honey acoustic panels'];plaster=bpy.data.materials['Hall / warm white painted plaster'];clear=bpy.data.materials['Hall / actual transparent window glass']
box('Gallery wall below glazing',24,1.1,.25,0,5.05,17,panel)
box('Gallery wall above glazing',24,2.3,.25,0,7.95,17,panel)
for x in [-10.5,10.5]:box('Gallery window end pier',3,1.2,.25,x,6.2,17,panel)
box('Rear gallery clear glazing',18,1.16,.025,0,6.2,16.98,clear)
for x in range(-9,10,2):box('Gallery window mullion',.055,1.25,.12,x,6.2,16.8,plaster)
for y in [5.6,6.8]:box('Gallery horizontal frame',18.15,.065,.15,0,y,16.8,plaster)
# Close both end walls to the actual vault profile. The surrounding campus
# previously concealed these gaps, which become visible in a standalone asset.
for z in [17,-26.2]:
 ob=mesh('Hall vaulted end-wall infill', [xyz(-12,8.76,z),xyz(12,8.76,z),xyz(0,10.65,z)], [(0,1,2)],panel)
 mod=ob.modifiers.new('End-wall construction thickness','SOLIDIFY');mod.thickness=.18
# Spare stacking chairs, as seen in the supplied rear-wall photograph.
chairmat=mat('Stacking chairs / grey moulded plastic',(.38,.43,.42),.43)
for side in [-1,1]:
 for col in range(4):
  for level in range(7):
   x=side*(7.9+col*.65);h=.72+level*.18
   box('Stored chair seat',.49,.038,.46,x,h,15.65,chairmat,bevel=.018)
   box('Stored chair back',.49,.4,.055,x,h+.24,15.85,chairmat,bevel=.022)
   for dx in [-.2,.2]:tube('Stacking chair leg',[(x+dx,h,15.65),(x+dx,h-.38,15.77)],.016,metal)
