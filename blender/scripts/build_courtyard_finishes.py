"""Bake original courtyard PBR swatches for the school's existing walking surfaces."""
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'blender/game/academic/courtyard-finishes.glb'
OUT.parent.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = np.random.default_rng(276946663)

def weather(x, y):
    """Overlapping periodic fields at different scales across a whole court."""
    return (.50*np.sin(2*np.pi*(2*x+y)+.8*np.cos(4*np.pi*y))
            + .32*np.cos(2*np.pi*(3*y-x)+1.2*np.sin(4*np.pi*x))
            + .18*np.sin(2*np.pi*(5*x+4*y)))

def bake(name, size, finish, directory):
    y, x = (np.indices((size,size),dtype=float)+.5)/size
    mottling = weather(x,y)
    grit = rng.normal(0,1,x.shape)
    if finish == 'soil':
        value = 9*mottling+4*grit+2*np.cos(24*np.pi*x+8*np.sin(12*np.pi*y))
        rgb = np.array([152,132,101])+value[:,:,None]
        relief = .06*grit
        rough = np.full_like(x,.96)
    else:
        # Interlocking shoulders put two opposing notches in each side joint.
        # The garden's lighter rectangular path has simple staggered joints.
        rows, cols = (112,66) if finish=='clay' else (87,52)
        v = y*rows
        row = np.floor(v).astype(int)
        offset = .14*np.clip((.32-np.abs((v%1)-.5))*9,0,1) if finish=='clay' else 0
        u = x*cols + (row%2)*.5 + offset
        col = np.floor(u).astype(int)
        edge = np.minimum(np.minimum(u%1,1-u%1),np.minimum(v%1,1-v%1)*cols/rows)
        bevel = np.clip((edge-.006)/.072,0,1)
        tile = rng.uniform(-1,1,(rows,cols))[row%rows,col%cols]
        base = np.array([154,120,109] if finish=='clay' else [156,148,132])
        seam = np.array([85,77,70] if finish=='clay' else [113,106,94])
        variation = 10*tile + 8*mottling + 2.3*grit
        rgb = seam+(base+variation[:,:,None]-seam)*(.24+.76*bevel[:,:,None])
        damp = np.clip((-mottling-.24)*1.6,0,1)
        rgb -= damp[:,:,None]*np.array([16,13,10])
        relief = bevel + .035*grit
        rough = np.clip(.93-.33*damp+.025*tile,.52,.97)
    gy,gx = np.gradient(relief)
    normal = np.stack((-gx*.95,-gy*.95,np.ones_like(gx)),axis=-1)
    normal /= np.linalg.norm(normal,axis=-1,keepdims=True)
    def texture(label, data, is_color):
        image = bpy.data.images.new(name+' '+label,size,size,alpha=False)
        # Feed the raw JPEG encoder display-space samples; tag the saved colour
        # map correctly when reloading it into the material.
        image.colorspace_settings.name = 'Non-Color'
        rgba = np.ones((size,size,4), dtype=np.float32)
        rgba[:,:,:3] = np.clip(data,0,1)
        image.pixels.foreach_set(rgba.ravel())
        path = directory/(name+' '+label+'.jpg')
        image.filepath_raw = str(path)
        image.file_format = 'JPEG'
        image.save()
        loaded = bpy.data.images.load(str(path))
        loaded.colorspace_settings.name = 'sRGB' if is_color else 'Non-Color'
        loaded.pack()
        return loaded
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    shader = nodes.get('Principled BSDF')
    for label, data, socket in [('Albedo',rgb/255,'Base Color'),('Roughness',rough[:,:,None],'Roughness'),('Normal',.5+.5*normal,'Normal')]:
        image = nodes.new('ShaderNodeTexImage')
        image.image = texture(label,data,socket=='Base Color')
        if socket=='Normal':
            n = nodes.new('ShaderNodeNormalMap')
            links.new(image.outputs['Color'],n.inputs['Color'])
            links.new(n.outputs['Normal'],shader.inputs[socket])
        else:
            links.new(image.outputs['Color'],shader.inputs[socket])
    bpy.ops.mesh.primitive_plane_add()
    obj=bpy.context.object
    obj.name=name
    obj.data.materials.append(mat)

with TemporaryDirectory() as folder:
    for name,size,finish in [('Amphitheatre clay',1024,'clay'),('Bell path',768,'stone'),('Bell soil',512,'soil')]:
        bake(name,size,finish,Path(folder))
    bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',export_animations=False,
                              export_image_format='JPEG',export_jpeg_quality=88)
print(f'Courtyard material library exported ({OUT.stat().st_size:,} bytes)')
