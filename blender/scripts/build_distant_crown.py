"""Export low-detail three-dimensional compound foliage with the same crown profile as the near meshes."""
from pathlib import Path
import json
import subprocess
import struct
import zlib
from tempfile import TemporaryDirectory
import bpy

root=Path(__file__).resolve().parents[2]
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
 import {createCanopyLeaves,createLeafSprayMap} from './blender/game/campus-leaves.mjs';
 const g=createCanopyLeaves(3),map=createLeafSprayMap().image;
 console.log(JSON.stringify([Array.from(g.attributes.position.array),
  Array.from(g.attributes.color.array),Array.from(g.index.array),Array.from(g.attributes.uv.array),[map.width,map.height,Array.from(map.data)],Array.from(g.attributes.normal.array)]));
"""],cwd=root))
def triples(values):
    return zip(*[iter(values)]*3)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
leaf=bpy.data.meshes.new('Folded broadleaf sprays')
leaf.from_pydata([(x,-z,y) for x,y,z in triples(data[0])],[],list(triples(data[2])))
for polygon in leaf.polygons:
    polygon.use_smooth=True
leaf.normals_split_custom_set_from_vertices([(x,-z,y) for x,y,z in triples(data[5])])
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
# Store the same cutout in the reusable GLB so standalone viewers show the leaflets.
width,height,rgba=data[4]
def chunk(tag,payload):
    return struct.pack('>I',len(payload))+tag+payload+struct.pack('>I',zlib.crc32(tag+payload))
rows=b''.join(b'\x00'+bytes(rgba[y*width*4:(y+1)*width*4]) for y in reversed(range(height)))
png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',width,height,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(rows))+chunk(b'IEND',b'')
with TemporaryDirectory() as tmp:
    f=Path(tmp)/'compound-leaflets.png'
    f.write_bytes(png)
    tree=mat.node_tree
    tex=tree.nodes.new('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(f))
    shader=tree.nodes['Principled BSDF']
    tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    mask=tree.nodes.new('ShaderNodeMath')
    mask.operation='GREATER_THAN'
    mask.inputs[1].default_value=.28
    tree.links.new(tex.outputs['Alpha'],mask.inputs[0])
    tree.links.new(mask.outputs[0],shader.inputs['Alpha'])
    bpy.ops.export_scene.gltf(filepath=str(root/'blender/game/vegetation/canopy-far.glb'),
       export_format='GLB',export_animations=False,export_vertex_color='ACTIVE',
       export_draco_mesh_compression_enable=True,export_draco_position_quantization=14)
