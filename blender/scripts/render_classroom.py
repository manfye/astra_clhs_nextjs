"""Render a temporary interior camera without changing the saved Blender master."""
import bpy,math
from mathutils import Vector
from pathlib import Path
s=bpy.context.scene;a=math.atan2(16.12,43.12)
def p(x,h,z):return Vector((-51.9+x*math.cos(a)+z*math.sin(a),-(79.8-x*math.sin(a)+z*math.cos(a)),h))
cam=s.camera;cam.location=p(4.3,2.1,-9.8);cam.rotation_euler=(p(-.5,1.9,-18)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=19
s.cycles.samples=32;s.render.resolution_x=1280;s.render.resolution_y=900
s.render.filepath=str(Path(bpy.data.filepath).parent/'renders/classroom.png')
bpy.ops.render.render(write_still=True)
