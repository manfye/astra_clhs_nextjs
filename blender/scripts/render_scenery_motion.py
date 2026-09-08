"""Real camera orbit and floating sleep letters, kept in a separate editable scene."""
import bpy, math, sys, json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/renders/scenery-motion'
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['preview'];mode=args[0]
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender/chung-ling-campus-kancil.blend'))
s=bpy.context.scene;s.frame_set(1);s.frame_start=1;s.frame_end=192;s.render.fps=24
s.render.engine='BLENDER_EEVEE';s.eevee.taa_render_samples=16;s.eevee.use_fast_gi=True;s.eevee.fast_gi_quality=.75
s.render.resolution_x=1920;s.render.resolution_y=1080;s.render.resolution_percentage=50 if mode=='preview' else 100
s.render.image_settings.file_format='PNG';s.view_settings.view_transform='AgX';s.render.use_persistent_data=True
interior=s.world;outside=bpy.data.worlds.new('Courtyard / soft daylight');outside.use_nodes=True
outside.node_tree.nodes['Background'].inputs[0].default_value=(.55,.67,.8,1);outside.node_tree.nodes['Background'].inputs[1].default_value=.8
sun=bpy.data.objects['Penang daylight'];sun.data.energy=2.5;sun.data.color=(1,.89,.74);sun.data.angle=math.radians(3)
sun.rotation_euler=(Vector((0,0,0))-Vector((40,-80,100))).to_track_quat('-Z','Y').to_euler()
lights=[o for o in s.objects if o.type=='LIGHT' and o.data.type!='SUN'];states={o.name:o.hide_render for o in lights}
data=bpy.data.cameras.new('Bell / courtyard arc');bell=bpy.data.objects.new(data.name,data);s.collection.objects.link(bell);data.lens=18;data.clip_end=1200
for frame in range(1,97):
 t=(frame-1)/95;angle=math.radians(-55-85*t);bell.location=(-30+13*math.cos(angle),70+13*math.sin(angle),6.0)
 bell.rotation_euler=(Vector((-30,70,5.8))-bell.location).to_track_quat('-Z','Y').to_euler()
 bell.keyframe_insert('location',frame=frame);bell.keyframe_insert('rotation_euler',frame=frame)
yew=bpy.data.objects['06 · Yew napping'];yew.data.lens=26
# Let each letter emerge near the head, float up, then gently shrink away.
letters=[bpy.data.objects['Yew floating Z '+str(i)] for i in range(3)]
mat=bpy.data.materials.new('Sleep / warm ivory');mat.diffuse_color=(.88,.85,.64,1);mat.use_nodes=True
bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.88,.85,.64,1);bs.inputs['Emission Color'].default_value=(.88,.85,.64,1);bs.inputs['Emission Strength'].default_value=.3
for i,o in enumerate(letters):
 o.animation_data_clear();o.data.materials.clear();o.data.materials.append(mat);o.data.body='z' if i==0 else 'Z';o.data.size=.16+i*.035
 o.rotation_euler=yew.rotation_euler.copy()
 for frame in range(97,193):
  phase=((frame-97)/24/2.4+i/3)%1
  fade=min(1,phase/.18,(1-phase)/.22);fade=max(.001,fade)
  o.location=(-57.8+.30*phase,80.4,1.75+phase*.65);o.scale=(fade,)*3
  o.keyframe_insert('location',frame=frame);o.keyframe_insert('scale',frame=frame)
# Linear per-frame keys prevent drift or a bounce at the loop boundary.
for o in [bell,*letters]:
 if o.animation_data and o.animation_data.action:
  a=o.animation_data.action
  for layer in a.layers:
   for strip in layer.strips:
    for slot in a.slots:
     bag=strip.channelbag(slot)
     if bag:
      for curve in bag.fcurves:
       for k in curve.keyframe_points:k.interpolation='LINEAR'
def configure(frame):
 s.frame_set(frame);is_bell=frame<=96;s.camera=bell if is_bell else yew;s.world=outside if is_bell else interior;s.view_settings.exposure=(-.25 if is_bell else -.15) if mode!='still' else .6
 for o in lights:o.hide_render=True if is_bell else states[o.name]
for f,cam in [(1,bell),(97,yew)]:
 marker=s.timeline_markers.new('Bell orbit' if f==1 else 'Yew sleeping',frame=f);marker.camera=cam
configure(1)
if mode!='still':bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'bell-and-yew-animation.blend'),compress=True)
frames=[1,48,96,97,121,145] if mode=='preview' else ([48] if mode=='still' else range(1,193))
if mode=='still':
 s.render.engine='CYCLES';s.cycles.samples=32;s.cycles.use_denoising=True;s.render.resolution_x=3840;s.render.resolution_y=2160
for frame in frames:
 configure(frame);dest=OUT/(f'preview-{frame:03}.png' if mode=='preview' else 'bell-courtyard-4k.png' if mode=='still' else f'frame-{frame:04}.png')
 if dest.exists():continue
 s.render.filepath=str(dest);print('RENDER',frame,flush=True);bpy.ops.render.render(write_still=True)
print('MOTION_COMPLETE',mode,flush=True)
