# Apply the same interior lighting setup as the generator to the generated master.
import bpy,math
from pathlib import Path
s=bpy.context.scene;a=math.atan2(16.12,43.12)
glass=bpy.data.materials['Green tinted glazing'].node_tree.nodes.get('Principled BSDF')
glass.inputs['Transmission Weight'].default_value=.6;glass.inputs['IOR'].default_value=1.45
for i,z in enumerate([-14,-3,8]):
 c=bpy.data.collections['Room 6-'+str(i+1)+' / desks and fixtures']
 for x in [-2,3.5]:
  d=bpy.data.lights.new('Classroom ceiling light','AREA');d.energy=180;d.shape='RECTANGLE';d.size=1.3;d.size_y=.2
  o=bpy.data.objects.new('Classroom ceiling light',d);c.objects.link(o);o.location=(-51.9+x*math.cos(a)+(z-2)*math.sin(a),-(79.8-x*math.sin(a)+(z-2)*math.cos(a)),3.9)
bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath,compress=True)
exec((Path(bpy.data.filepath).parent/'scripts/render_classroom.py').read_text())
