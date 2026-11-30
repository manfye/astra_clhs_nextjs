"""Photo-informed leaf litter beneath the garden trees and around the bell."""
import math
import random
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy


def model_leaf_litter(trees, garden):
    with TemporaryDirectory() as folder:
        subprocess.run(['python3',str(Path(__file__).with_name('bake_garden_ground.py')), folder],check=True)
        def packed_image(name, color_space):
            image=bpy.data.images.load(str(Path(folder)/name))
            image.colorspace_settings.name=color_space
            image.pack()
            return image
        earth=packed_image('earth.jpg','sRGB')
        treebed=packed_image('tree-bed.png','sRGB')
        normal=packed_image('normal.jpg','Non-Color')
        rough=packed_image('roughness.jpg','Non-Color')

    def material(name, base, cutout=False):
        mat=bpy.data.materials.new(name)
        mat.use_nodes=True
        tree=mat.node_tree
        shader=tree.nodes.get('Principled BSDF')
        uv=tree.nodes.new('ShaderNodeUVMap')
        uv.uv_map='Soil detail'
        def texture(image, tiled=True):
            tex=tree.nodes.new('ShaderNodeTexImage')
            tex.image=image
            if tiled:tree.links.new(uv.outputs['UV'],tex.inputs['Vector'])
            return tex
        colour=texture(base,not cutout)
        tree.links.new(colour.outputs['Color'],shader.inputs['Base Color'])
        relief=tree.nodes.new('ShaderNodeNormalMap')
        relief.uv_map=uv.uv_map
        relief.inputs['Strength'].default_value=.38
        tree.links.new(texture(normal).outputs['Color'],relief.inputs['Color'])
        tree.links.new(relief.outputs['Normal'],shader.inputs['Normal'])
        tree.links.new(texture(rough).outputs['Color'],shader.inputs['Roughness'])
        if cutout:
            gate=tree.nodes.new('ShaderNodeMath')
            gate.operation='GREATER_THAN'
            gate.inputs[1].default_value=.46
            tree.links.new(colour.outputs['Alpha'],gate.inputs[0])
            tree.links.new(gate.outputs[0],shader.inputs['Alpha'])
        return mat

    verts,faces=[],[]
    for idx,(tx,ty,seed) in enumerate(trees):
        r=random.Random(seed+117);angle=r.random()*math.tau
        w,h=r.uniform(2.4,3.65),r.uniform(2.0,3.18)
        # In the bell garden the soil beds extend out under the lateral branches.
        # Keep the litter below the existing raised path and masonry.
        if tx < 0:
            w *= 1.65
            h *= 1.50
        for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]:
            verts.append((tx+w*u*math.cos(angle)-h*v*math.sin(angle),
                          ty+w*u*math.sin(angle)+h*v*math.cos(angle),.263+.0004*idx))
        faces.append(tuple(idx*4+j for j in range(4)))
    mesh=bpy.data.meshes.new('Dappled garden floor')
    mesh.from_pydata(verts,[],faces);mesh.update()
    uv=mesh.uv_layers.new(name='Leaf litter')
    for loop in mesh.loops:
        uv.data[loop.index].uv=[(0,0),(1,0),(1,1),(0,1)][loop.vertex_index%4]
    detail=mesh.uv_layers.new(name='Soil detail')
    for loop in mesh.loops:
        u,v=uv.data[loop.index].uv
        detail.data[loop.index].uv=(u*512/171,v*512/171)
    mesh.uv_layers.active=uv
    mesh.materials.append(material('Garden soil and fallen leaflets',treebed,True))
    obj=bpy.data.objects.new('Under-canopy leaf litter',mesh)
    obj['gardenFloor']=True
    bpy.context.collection.objects.link(obj)

    # Match the existing walkable soil disk and let the raised crossing and ring show above it.
    x,y,z=garden['x'],-garden['z'],garden['soilFloor']
    radius=garden['outerRadius']
    rim=[(x+radius*math.cos(math.tau*j/96),y+radius*math.sin(math.tau*j/96),z) for j in range(96)]
    mesh=bpy.data.meshes.new('Circular bell planting bed')
    mesh.from_pydata([(x,y,z),*rim],[],[(0,1+j,1+(j+1)%96) for j in range(96)])
    mesh.update()
    detail=mesh.uv_layers.new(name='Soil detail')
    for loop in mesh.loops:
        point=mesh.vertices[loop.vertex_index].co
        detail.data[loop.index].uv=((point.x-x)/2.1,(point.y-y)/2.1)
    mesh.materials.append(material('Bell garden / compacted earth and dry leaves',earth))
    obj=bpy.data.objects.new('Bell garden / scanned soil',mesh)
    obj['gardenFloor']=True
    obj['bellSoil']=True
    bpy.context.collection.objects.link(obj)
