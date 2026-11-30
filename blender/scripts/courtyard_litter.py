"""A patchy layer of earth, bark fragments and curled fallen leaves beneath garden trees."""
import math
import random
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import numpy as np


def model_leaf_litter(trees):
    n = 512
    rng = np.random.default_rng(1340)
    y, x = np.mgrid[:n, :n]
    def noise(freq):
        grid = rng.random((freq+1, freq+1))
        ix, iy = x*freq/n, y*freq/n
        a, b = ix.astype(int), iy.astype(int)
        u, v = ix-a, iy-b
        u, v = u*u*(3-2*u), v*v*(3-2*v)
        return (1-v)*((1-u)*grid[b,a]+u*grid[b,a+1])+v*((1-u)*grid[b+1,a]+u*grid[b+1,a+1])

    cloud = noise(6)*.61+noise(14)*.39
    grain = rng.random((n,n))
    dirt = .68+.46*cloud+.17*grain+.14*noise(65)
    rgb = np.array([.40,.34,.25])*dirt[:,:,None]
    radius = np.hypot((x-n/2)/(n*.48),(y-n/2)/(n*.44))
    density = np.clip((.95-radius+.67*(cloud-.5))*2.5,0,1)
    # The outer band breaks into scattered flecks and admits the existing turf.
    opacity = np.clip((density+.55*(noise(83)-.5)-.33)*2.1,0,1)
    for _ in range(1450):
        cx, cy = rng.integers(12,n-12,2)
        if rng.random() > density[cy,cx]*.88+.02:continue
        size = rng.uniform(2.2,7.1)
        angle = rng.uniform(0,math.tau)
        half = math.ceil(size)+2
        sy,sx = np.s_[cy-half:cy+half+1],np.s_[cx-half:cx+half+1]
        dx,dy = x[sy,sx]-cx,y[sy,sx]-cy
        u=(dx*math.cos(angle)+dy*math.sin(angle))/size
        v=(-dx*math.sin(angle)+dy*math.cos(angle))/(size*rng.uniform(.24,.46))
        mask=(np.abs(u)<1)&(np.abs(v-.16*(1-u*u)) < 1-u*u)
        tone = rng.uniform(.65,1.22)
        leaf = np.array([.56,.39,.20])*tone + rng.uniform(-.045,.045,3)
        color = leaf*(.90+.15*(v>0)+.13*(np.abs(v)<.18))[:,:,None]
        rgb[sy,sx][mask] = color[mask]
        opacity[sy,sx][mask] = 1
    # Store display-referred colour/coverage directly in a lossless RGBA image.
    import struct,zlib
    data=(np.clip(np.dstack((rgb,opacity)),0,1)*255).astype('uint8')
    def chunk(tag,buf):
        return struct.pack('>I',len(buf))+tag+buf+struct.pack('>I',zlib.crc32(tag+buf))
    png=(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',n,n,8,6,0,0,0))+
         chunk(b'IDAT',zlib.compress(b''.join(b'\0'+row.tobytes() for row in data[::-1])))+chunk(b'IEND',b''))
    mat=bpy.data.materials.new('Garden soil and fallen leaflets')
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    bsdf=nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value=.96
    image=nodes.new('ShaderNodeTexImage')
    with TemporaryDirectory() as temp:
        path=Path(temp)/'Under canopy.png';path.write_bytes(png)
        image.image=bpy.data.images.load(str(path));image.image.pack()
    links=mat.node_tree.links
    links.new(image.outputs['Color'],bsdf.inputs['Base Color'])
    threshold=nodes.new('ShaderNodeMath');threshold.operation='GREATER_THAN'
    threshold.inputs[1].default_value=.46
    links.new(image.outputs['Alpha'],threshold.inputs[0])
    links.new(threshold.outputs[0],bsdf.inputs['Alpha'])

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
    mesh.materials.append(mat)
    obj=bpy.data.objects.new('Under-canopy leaf litter',mesh)
    obj['gardenFloor']=True
    bpy.context.collection.objects.link(obj)
