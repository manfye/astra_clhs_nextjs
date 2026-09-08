import bpy,json,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];target=ROOT/'blender/chung-ling-campus-hall-finishes.blend'
bpy.ops.wm.open_mainfile(filepath=str(target));scene=bpy.context.scene
floor=bpy.data.objects['Green assembly floor'];floor_top=floor.location.z+floor.dimensions.z/2
lines=[o for o in scene.objects if o.name.startswith(('Badminton sideline','Badminton cross line','Service centre line'))]
assert len(lines)==48
for o in lines:
 assert 0<o.location.z-o.dimensions.z/2-floor_top<.001,(o.name,o.location.z,o.dimensions.z)
 assert o.dimensions.z<.001
col=bpy.data.collections['16 · Dewan / physical finishes and fixtures']
assert sum(o.name.startswith('Fan swept blade') for o in col.objects)==60
assert sum(o.name.startswith('Stage downlight bezel') for o in col.objects)==9
assert len(bpy.data.objects['Student rig'].data.bones)==16
for name,channel in [('Hall / polished green sports floor','Roughness'),('Hall / warm oak stage','Base Color'),('Hall / pale honey acoustic panels','Normal')]:
 assert bpy.data.materials[name].node_tree.nodes['Principled BSDF'].inputs[channel].is_linked
report={'master_reopened':True,'paint_objects':48,'paint_thickness_m':lines[0].dimensions.z,'paint_bottom_above_floor_m':lines[0].location.z-lines[0].dimensions.z/2-floor_top,'fan_blades':60,'stage_downlights':9,'student_rig_preserved':True,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}
(ROOT/'blender/hall-finishes-validation.json').write_text(json.dumps(report,indent=2));print(report)
