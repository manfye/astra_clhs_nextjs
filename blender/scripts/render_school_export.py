"""Open the portable GLB in a clean Blender session and photograph the school."""
import math
from pathlib import Path
import sys
import bpy
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
model=Path(args[0]) if args else root/'blender/exports/chung-ling-school.glb'
image=Path(args[1]) if len(args)>1 else root/'docs/reviews/2026-11-30-school-model.jpg'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(model))
scene=bpy.context.scene
meshes=[o for o in scene.objects if o.type=='MESH']
print('Imported school:',len(meshes),'mesh objects,',len(bpy.data.meshes),'mesh datablocks,',
      len(bpy.data.materials),'materials,',len(bpy.data.images),'images.',flush=True)
sources=sum(1 for o in meshes if o.get('source_object'))
print('Source-marked objects:',sources,flush=True)
assert sources and all(img.packed_file or img.source=='GENERATED' for img in bpy.data.images)
for mat in ['Plaster window hood','Sports court','Tilted louvre glass']:
    assert any(m.name.startswith(mat) for m in bpy.data.materials),mat
scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.cycles.samples=8
scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.cycles.transparent_max_bounces=6
scene.render.resolution_x=1440
scene.render.resolution_y=900
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='JPEG'
scene.render.image_settings.quality=91
scene.world=bpy.data.worlds.new('Bright hazy sky')
scene.world.use_nodes=True
nodes=scene.world.node_tree.nodes
nodes.get('Background').inputs[0].default_value=(.73,.82,1,1)
nodes.get('Background').inputs[1].default_value=.42
bpy.ops.object.light_add(type='SUN',location=(90,65,130))
sun=bpy.context.object
sun.rotation_euler=Vector((-1,-.65,-1.25)).to_track_quat('-Z','Y').to_euler()
sun.data.energy=3.2
sun.data.angle=math.radians(3)
sun.data.color=(1,.92,.81)
bpy.ops.mesh.primitive_plane_add(size=4000,location=(0,0,-.54))
floor=bpy.context.object
mat=bpy.data.materials.new('Studio ground');mat.diffuse_color=(.31,.34,.29,1);floor.data.materials.append(mat)
bpy.ops.object.camera_add(location=(237,220,245))
cam=bpy.context.object
cam.rotation_euler=(Vector((1,15,4))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=490;cam.data.clip_end=2000
scene.camera=cam
scene.render.filepath=str(image)
bpy.ops.render.render(write_still=True)
print('Rendered',image,flush=True)
