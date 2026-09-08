"""4K campus still and a short student-walk film; source master is untouched."""
import bpy,math,sys,json,time
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/renders/cinematic';OUT.mkdir(exist_ok=True)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [];mode=args[0] if args else 'prepare'
if mode in ['prepare','preview']:
 bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender/chung-ling-campus-kancil.blend'))
 scene=bpy.context.scene;scene.frame_start=1;scene.frame_end=240;scene.render.fps=24
 # Exterior film lighting. Interior fixtures are not needed in these shots.
 for obj in scene.objects:
  if obj.type=='LIGHT' and obj.data.type!='SUN':obj.hide_render=True
 sun=bpy.data.objects['Penang daylight'];sun.data.energy=2.4;sun.data.color=(1,.85,.65);sun.data.angle=math.radians(1.2)
 sun.rotation_euler=(Vector((0,0,0))-Vector((-90,160,80))).to_track_quat('-Z','Y').to_euler()
 scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0
 world=bpy.data.worlds.new('Film / clear afternoon sky');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.42,.57,.75,1);world.node_tree.nodes['Background'].inputs[1].default_value=.55;scene.world=world
 rig=bpy.data.objects['Student rig'];rig.animation_data_clear();rig.rotation_euler=(0,0,0)
 for bone in rig.pose.bones:bone.rotation_mode='XYZ';bone.rotation_euler=(0,0,0);bone.location=(0,0,0)
 feet=[]
 for obj in rig.children:
  if obj.type!='MESH':continue
  groups={g.index for g in obj.vertex_groups if g.name.startswith('foot.')}
  indices=[v.index for v in obj.data.vertices if any(g.group in groups and g.weight>.5 for g in v.groups)]
  if indices:feet.append((obj,indices))
 # Foot/arm counter-swing, swing-leg knee flexion and restrained pelvic motion.
 for frame in range(1,241):
  scene.frame_set(frame)
  t=max(0,(frame-73)/24);phase=t*math.tau*1.45
  rig.location=(7,118-min(t,7)*.86,.4-.04*math.sin(phase)**2 if frame>=73 else .4);rig.keyframe_insert('location',frame=frame)
  for side,offset in [('L',0),('R',math.pi)]:
   swing=math.sin(phase+offset) if frame>=73 else 0;hip=.30*swing;knee=.44*max(0,swing)
   for name,angle in [('thigh.'+side,hip),('shin.'+side,knee),('foot.'+side,-hip-knee*.8),('upper_arm.'+side,-.25*swing),('forearm.'+side,-.12-.12*max(0,-swing))]:
    bone=rig.pose.bones[name];bone.rotation_euler.x=angle;bone.keyframe_insert('rotation_euler',frame=frame)
  rig.pose.bones['spine'].rotation_euler.y=.018*math.sin(phase);rig.pose.bones['spine'].keyframe_insert('rotation_euler',frame=frame)
  bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();lowest=999
  for obj,indices in feet:
   evaluated=obj.evaluated_get(dg);mesh=evaluated.to_mesh();lowest=min(lowest,min((evaluated.matrix_world@mesh.vertices[i].co).z for i in indices));evaluated.to_mesh_clear()
  rig.location.z+=.377-lowest;rig.keyframe_insert('location',frame=frame)
 # Two shots with linear keys avoid overshoot through school geometry.
 data=bpy.data.cameras.new('Campus film camera');cam=bpy.data.objects.new('Campus film camera',data);scene.collection.objects.link(cam);scene.camera=cam;data.lens=38;data.clip_end=1200
 for frame in range(1,241):
  if frame<=72:
   t=(frame-1)/71;pos=Vector((34-8*t,167-7*t,23-2*t));target=Vector((7,99,8))
  else:
   t=(frame-73)/24;y=118-min(t,7)*.86;pos=Vector((10.5,y+5.3,2.5));target=Vector((7,y-1,1.35))
  cam.location=pos;cam.rotation_euler=(target-pos).to_track_quat('-Z','Y').to_euler();cam.keyframe_insert('location',frame=frame);cam.keyframe_insert('rotation_euler',frame=frame)
 for obj in [rig,cam]:
  if obj.animation_data and obj.animation_data.action:
   for slot in obj.animation_data.action.slots:
    for layer in obj.animation_data.action.layers:
     for strip in layer.strips:
      bag=strip.channelbag(slot)
      if bag:
       for curve in bag.fcurves:
        for key in curve.keyframe_points:key.interpolation='LINEAR'
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=48;scene.cycles.use_denoising=True
 scene.render.resolution_x=3840;scene.render.resolution_y=2160;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
 scene.render.use_persistent_data=True;scene.render.film_transparent=False;scene.render.use_file_extension=True
 scene.frame_set(1);scene['film_note']='10-second architectural establishing shot and approximate procedural student walk. Photo-inspired campus; fictional student.'
 bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'campus-walk-film.blend'),compress=True)
 if mode=='prepare':sys.exit(0)
else:
 source='campus-walk-video.blend' if mode=='frames' and (OUT/'campus-walk-video.blend').exists() else 'campus-walk-film.blend'
 bpy.ops.wm.open_mainfile(filepath=str(OUT/source));scene=bpy.context.scene
if mode=='preview':
 scene.render.engine='CYCLES';scene.cycles.samples=16;scene.render.resolution_percentage=25
 for frame in [1,105,120]:
  scene.frame_set(frame);scene.render.filepath=str(OUT/f'preview-{frame:03}.png');bpy.ops.render.render(write_still=True)
elif mode=='still':
 scene.frame_set(1);scene.render.filepath=str(OUT/'chung-ling-campus-4k.png');bpy.ops.render.render(write_still=True)
elif mode=='eevee-test':
 scene.render.engine='CYCLES' if '--cycles' in args else 'BLENDER_EEVEE';scene.eevee.taa_render_samples=32
 scene.render.resolution_percentage=50;scene.frame_set(120);scene.render.filepath=str(OUT/'eevee-test.png');bpy.ops.render.render(write_still=True)
elif mode=='video-test':
 scene.render.engine='CYCLES';scene.cycles.samples=12;scene.render.resolution_percentage=50;scene.frame_set(120);scene.render.filepath=str(OUT/'video-test.png');bpy.ops.render.render(write_still=True)
elif mode=='frames':
 scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=16;scene.eevee.use_fast_gi=True;scene.eevee.fast_gi_quality=.75;scene.render.resolution_percentage=50
 start=int(args[1]) if len(args)>1 else 1;end=int(args[2]) if len(args)>2 else 240
 directory=OUT/'video-frames';directory.mkdir(exist_ok=True)
 for frame in range(start,end+1):
  dest=directory/f'frame-{frame:04}.png'
  if dest.exists():continue
  scene.frame_set(frame);scene.render.filepath=str(dest);bpy.ops.render.render(write_still=True)
