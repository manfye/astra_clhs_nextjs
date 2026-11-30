"""Export low-detail three-dimensional compound foliage with the same crown profile as the near meshes."""
from pathlib import Path
import json
import subprocess
from tempfile import TemporaryDirectory
import bpy

root=Path(__file__).resolve().parents[2]
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
 import {createCanopyLeaves} from './blender/game/campus-leaves.mjs';
 const g=createCanopyLeaves(3);
 console.log(JSON.stringify([Array.from(g.attributes.position.array),
  Array.from(g.attributes.color.array),Array.from(g.index.array),Array.from(g.attributes.uv.array),Array.from(g.attributes.normal.array)]));
"""],cwd=root))
def triples(values):
    return zip(*[iter(values)]*3)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
leaf=bpy.data.meshes.new('Folded broadleaf sprays')
leaf.from_pydata([(x,-z,y) for x,y,z in triples(data[0])],[],list(triples(data[2])))
for polygon in leaf.polygons:
    polygon.use_smooth=True
leaf.normals_split_custom_set_from_vertices([(x,-z,y) for x,y,z in triples(data[4])])
uv=leaf.uv_layers.new(name='Leaflet spray')
for loop in leaf.loops:
    i=loop.vertex_index*2
    uv.data[loop.index].uv=data[3][i:i+2]
attr=leaf.color_attributes.new(name='Leaf',type='FLOAT_COLOR',domain='POINT')
for entry,rgb in zip(attr.data,triples(data[1])):
    entry.color=(*rgb,1)
canopy=bpy.data.objects.new('Crown',leaf)
scene.collection.objects.link(canopy)
mat=bpy.data.materials.new('Canopy / shaded distant leaves')
mat.use_nodes=True
color=mat.node_tree.nodes.new('ShaderNodeVertexColor')
color.layer_name='Leaf'
mat.node_tree.links.new(color.outputs['Color'],mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
leaf.materials.append(mat)
mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.85
leaf.color_attributes.active_color=attr
# The browser and standalone export both read these maps from this GLB.
with TemporaryDirectory() as tmp:
    subprocess.run(['python3', str(root/'blender/scripts/bake_leaf_sprays.py'), tmp], check=True)
    tree=mat.node_tree
    shader=tree.nodes['Principled BSDF']
    def scanned(kind, color_space):
        node=tree.nodes.new('ShaderNodeTexImage')
        node.image=bpy.data.images.load(str(Path(tmp)/f'leaf-{kind}.png'))
        node.image.colorspace_settings.name=color_space
        return node
    tex=scanned('diffuse','sRGB')
    tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    relief=tree.nodes.new('ShaderNodeNormalMap')
    relief.inputs['Strength'].default_value=.43
    tree.links.new(scanned('normal','Non-Color').outputs['Color'],relief.inputs['Color'])
    tree.links.new(relief.outputs['Normal'],shader.inputs['Normal'])
    tree.links.new(scanned('roughness','Non-Color').outputs['Color'],shader.inputs['Roughness'])
    mask=tree.nodes.new('ShaderNodeMath')
    mask.operation='GREATER_THAN'
    mask.inputs[1].default_value=.28
    tree.links.new(tex.outputs['Alpha'],mask.inputs[0])
    tree.links.new(mask.outputs[0],shader.inputs['Alpha'])
    bpy.ops.export_scene.gltf(filepath=str(root/'blender/game/vegetation/canopy-far.glb'),
       export_format='GLB',export_animations=False,export_vertex_color='ACTIVE',
       export_draco_mesh_compression_enable=True,export_draco_position_quantization=14)
