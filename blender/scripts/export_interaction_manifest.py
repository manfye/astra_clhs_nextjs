"""Preserve gameplay ancestry lost when static world-space geometry is exported."""
import bpy, json
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.open_mainfile(filepath=str(root/'blender/chung-ling-campus-cars.blend'))
bpy.context.scene.frame_set(1)
groups={}
for label in ['Bell swing pivot','Dewan foyer mirror','Student in white uniform and green shorts','Penalty football and goalkeeper','Goalkeeper / animated original','Penalty football / animated original','Basketball activity','Basketball / animated original']:
    parent=bpy.data.objects.get(label)
    if parent is None:
        raise RuntimeError('Missing interaction root: '+label)
    members=[]
    for obj in bpy.data.objects:
        ancestor=obj
        while ancestor:
            if ancestor==parent:
                if obj.type in {'MESH','CURVE','FONT'} and not obj.hide_render: members.append(obj.name)
                break
            ancestor=ancestor.parent
    position=parent.matrix_world.translation
    groups[label]={'objects':members,'position':[position.x,position.z,-position.y],'blender_matrix':[value for row in parent.matrix_world for value in row]}
path=root/'blender/game/campus/interactions.json'
path.write_text(json.dumps({'coordinate_system':'Three.js Y-up metres','groups':groups},indent=2))
print(json.dumps(groups))
