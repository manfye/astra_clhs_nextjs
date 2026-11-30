"""Pack Poly Haven surface scans into a two-material GLB for the campus explorer."""
from pathlib import Path
from tempfile import TemporaryDirectory
import bpy
import numpy as np

root = Path(__file__).resolve().parents[2]
source = root / 'data/materials/poly-haven'
bpy.ops.wm.read_factory_settings(use_empty=True)

def load_scan(asset, channel, color_space):
    image = bpy.data.images.load(str(source / f'{asset}_{channel}.jpg'))
    image.colorspace_settings.name = color_space
    return image

def attach(material, image):
    node = material.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = image
    return node.outputs['Color']

with TemporaryDirectory() as folder:
    for i,(asset,label) in enumerate([('plastered_wall_02','Plaster'),('concrete_floor_02','Concrete')]):
        material=bpy.data.materials.new('Scanned '+label)
        material.use_nodes=True
        shader=material.node_tree.nodes.get('Principled BSDF')
        diffuse=load_scan(asset,'diff','sRGB')
        width,height=diffuse.size
        values=np.empty(width*height*4,dtype=np.float32)
        diffuse.pixels.foreach_get(values)
        rgb=values.reshape((-1,4))
        light=rgb[:,:3] @ np.array([.2126,.7152,.0722],dtype=np.float32)
        lo,hi=np.percentile(light,[3,97])
        contrast=(np.clip(light,lo,hi)-lo)/max(.001,hi-lo)
        # Retain aggregate and trowel variation while the school paint supplies its hue.
        variation=(.86+.14*contrast) if i==0 else (.76+.24*contrast)
        rgb[:,:3]=variation[:,None]
        toned=bpy.data.images.new(label+' tintable reflectance',width,height,alpha=False)
        toned.pixels.foreach_set(values)
        toned.file_format='JPEG'
        toned.filepath_raw=str(Path(folder)/(label+'.jpg'));toned.save()
        base=bpy.data.images.load(toned.filepath_raw)
        links=material.node_tree.links
        links.new(attach(material,base),shader.inputs['Base Color'])
        links.new(attach(material,load_scan(asset,'rough','Non-Color')),shader.inputs['Roughness'])
        normal=material.node_tree.nodes.new('ShaderNodeNormalMap')
        normal.inputs['Strength'].default_value=.16 if i==0 else .25
        links.new(attach(material,load_scan(asset,'nor_gl','Non-Color')),normal.inputs['Color'])
        links.new(normal.outputs['Normal'],shader.inputs['Normal'])
        bpy.ops.mesh.primitive_plane_add(location=(i*3,0,0))
        bpy.context.object.data.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(root/'blender/game/school/surface-scans.glb'),export_format='GLB',
                              export_draco_mesh_compression_enable=True,export_animations=False,export_image_format='JPEG',export_jpeg_quality=88)
