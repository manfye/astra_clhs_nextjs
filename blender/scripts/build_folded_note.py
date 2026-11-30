"""A folded slip of ruled exercise paper, in metres. Run in background Blender."""
from pathlib import Path
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
vertices, triangles, inks = [], [], []

def triangle(a, b, c, color):
    start = len(vertices)
    vertices.extend((a, b, c))
    triangles.append((start, start + 1, start + 2))
    inks.extend([color] * 3)

# The upper flap lifts slightly off the packet. A narrow shaded edge shows the fold.
a, b = (-.20, .13, .002), (.20, .13, .012)
c, d = (.18, -.13, .020), (-.20, -.13, .002)
tip, underside = (-.02, -.065, .105), (-.02, -.069, .081)
triangle(a, d, c, 'e2cda5')
triangle(a, c, b, 'f7edcd')
triangle(a, tip, b, 'fff7db')
triangle(a, underside, tip, 'aa9279')
triangle(underside, b, tip, 'c9b790')

def flap(u, v):
    return tuple(a[i] + u * (b[i] - a[i]) + v * (tip[i] - a[i]) +
                 (.001 if i == 2 else 0) for i in range(3))

for v in (.28, .42):
    left, right = .12, .64 - v * .45
    triangle(flap(left, v), flap(right, v), flap(left, v + .018), '91a6ac')
    triangle(flap(left, v + .018), flap(right, v), flap(right, v + .018), '91a6ac')

mesh = bpy.data.meshes.new('Ruled paper and lifted flap')
mesh.from_pydata(vertices, [], triangles)
mesh.update()
colors = mesh.color_attributes.new(name='Paper', type='BYTE_COLOR', domain='CORNER')
for loop, value in zip(mesh.loops, inks):
    colors.data[loop.index].color_srgb = (*[int(value[i:i+2], 16)/255 for i in (0, 2, 4)], 1)
obj = bpy.data.objects.new('Folded exercise paper', mesh)
bpy.context.collection.objects.link(obj)
material = bpy.data.materials.new('Exercise paper')
material.use_nodes = True
shader = material.node_tree.nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value = .94
attribute = material.node_tree.nodes.new('ShaderNodeVertexColor')
attribute.layer_name = 'Paper'
material.node_tree.links.new(attribute.outputs['Color'], shader.inputs['Base Color'])
mesh.materials.append(material)
target = Path(__file__).resolve().parents[1] / 'game/school/folded-note.glb'
bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_animations=False,
                           export_texcoords=False, export_draco_mesh_compression_enable=True,
                           export_draco_position_quantization=14)
