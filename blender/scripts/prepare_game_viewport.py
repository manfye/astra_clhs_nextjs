"""Prepare the saved game scene for inspection without exporting editor overlays."""
import bpy,json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'blender/game/campus';target=OUT/'campus-game.blend'
bpy.ops.wm.open_mainfile(filepath=str(target));scene=bpy.context.scene
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   space=area.spaces.active;space.overlay.show_overlays=False;space.overlay.show_relationship_lines=False;space.shading.type='MATERIAL';space.shading.use_scene_world=False;space.shading.use_scene_lights=False
   eye=Vector((230,330,230));focus=Vector((0,20,5));space.region_3d.view_perspective='PERSP';space.region_3d.view_location=focus;space.region_3d.view_distance=(eye-focus).length;space.region_3d.view_rotation=(focus-eye).to_track_quat('-Z','Y')
bpy.ops.object.select_all(action='DESELECT');bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(target))
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH'];images=[i for i in bpy.data.images if i.source=='FILE' and i.users]
assert len(bpy.data.scenes)==1 and all(i.packed_file for i in images)
report={'scenes':1,'meshes':len(meshes),'packed_file_images':len(images),'viewport_overlays_off':True,'source':'regenerated combined campus from cars master'}
(OUT/'reopen-validation.json').write_text(json.dumps(report,indent=2));print(report)
