"""Build the floating undead jelly used by the campus light-pulse game."""
from pathlib import Path
import math
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)

def finish(name, color, glow=0):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = 0.42
    if glow:
        shader.inputs["Emission Color"].default_value = (*color, 1)
        shader.inputs["Emission Strength"].default_value = glow
    return material

jade = finish("Sea glass", (0.06, 0.57, 0.38))
plum = finish("Undead plum", (0.16, 0.045, 0.22))
mint = finish("Ghost mint", (0.30, 0.98, 0.64), 0.4)
amber = finish("Lantern gold", (1.0, 0.56, 0.14), 0.7)

def bead(position, scale, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, location=position)
    obj = bpy.context.object
    obj.scale = scale
    obj.data.materials.append(material)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return obj

# A flattened jellyfish bell with a scalloped rim and luminous hanging droplets.
bead((0, 0, 1.28), (0.74, 0.57, 0.46), jade)
bead((0, 0, 1.12), (0.70, 0.56, 0.18), plum)
for i in range(9):
    angle = 2 * math.pi * i / 9
    x, y = math.cos(angle), math.sin(angle)
    bead((0.55*x, 0.41*y, 1.15), (0.21, 0.18, 0.15), jade)
    length = 0.22 + 0.07 * math.cos(angle*3)
    frond = bead((0.46*x, 0.33*y, 1.00-length*0.65), (0.075, 0.065, length), mint)
    frond.rotation_euler.y = x * 0.26
    bead((0.49*x, 0.35*y, 1.00-length*1.65), (0.077, 0.070, 0.085), plum)
# One large lantern eye on the front of the floating bell.
bead((0, -0.51, 1.35), (0.28, 0.10, 0.22), plum)
bead((0, -0.60, 1.35), (0.19, 0.06, 0.15), amber)
bead((0, -0.65, 1.35), (0.071, 0.035, 0.108), plum)
for x, y, z, r in [(-.33,-.23,1.62,.12),(-.10,-.06,1.72,.09),(.28,-.28,1.62,.075)]:
    bead((x,y,z),(r,r,.04),mint)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.join()
model = bpy.context.object
model.name = "Undead lantern jelly"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
target = Path(__file__).resolve().parents[1] / 'game/arcade/zombie-jelly.glb'
bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_animations=False,
                          export_texcoords=False, export_draco_mesh_compression_enable=True,
                          export_draco_position_quantization=14)
