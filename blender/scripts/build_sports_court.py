"""Painted concrete, transparent backboard fittings and roof steel for the modelled courts."""
from math import atan2,cos,sin,pi
from pathlib import Path
from tempfile import TemporaryDirectory
import bpy
import numpy as np
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'blender/game/school/sports-court.glb'
OUT.parent.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
angle=atan2(16.12,43.12)
width,depth=46.05,37.66
def world(x,y,z):
    return (-22.91+cos(angle)*x+sin(angle)*z,-132.31+sin(angle)*x-cos(angle)*z,y)

def material(name,color,roughness,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    s=m.node_tree.nodes.get('Principled BSDF')
    s.inputs['Base Color'].default_value=(*color,1)
    s.inputs['Roughness'].default_value=roughness
    s.inputs['Metallic'].default_value=metal
    return m

def noise(x,y,nx,ny,seed):
    rng=np.random.default_rng(seed)
    grid=rng.random((ny+1,nx+1)).astype('f')
    fx=x*nx;fy=y*ny
    ix=fx.astype(int);iy=fy.astype(int)
    a=fx-ix;b=fy-iy
    a=a*a*(3-2*a);b=b*b*(3-2*b)
    return ((1-a)*grid[iy,ix]+a*grid[iy,ix+1])*(1-b)+((1-a)*grid[iy+1,ix]+a*grid[iy+1,ix+1])*b

def court_map():
    h,w=1664,2048
    v,u=(np.indices((h,w),dtype='f')+.5)/np.array([h,w],dtype='f')[:,None,None]
    x=(u-.5)*width;z=(.5-v)*depth
    patch=.5*noise(u,v,19,13,41)+.30*noise(u,v,54,43,42)+.20*noise(u,v,173,139,43)
    grain=np.random.default_rng(47).normal(0,2.5,x.shape)
    concrete=np.clip(171+32*(patch-.5)+grain,0,255)
    rgb=np.stack((concrete*.99,concrete,concrete*.98),axis=-1)
    for center in [-9,9]:
        side=np.abs(x);across=np.abs(z-center)
        court=(side<13.52)&(across<7.02)
        surround=(side<14.08)&(across<7.52)
        key=(side>7.69)&(across<2.4)
        color=np.where(key[:,:,None],[145,98,96],[86,119,141])
        # Traffic across the key and the perimeter reveals connected areas of pale aggregate.
        scrub=noise(u,v,35,30,104)
        path=np.exp(-((side-11.5)/2.2)**2)*np.exp(-(across/3.5)**2)
        wear=np.clip(.18+(patch-.35)*2.4+(scrub-.5)*.46+.26*path,0,.95)
        painted=color*(1-wear[:,:,None])+rgb*wear[:,:,None]+grain[:,:,None]
        rgb=np.where(surround[:,:,None],painted,rgb)
        d=np.minimum(np.abs(side-13.5),np.abs(across-7))
        d=np.minimum(d,side)
        d=np.minimum(d,np.abs(np.hypot(x,z-center)-1.8))
        d=np.minimum(d,np.where(across<2.4,np.abs(side-7.7),99))
        d=np.minimum(d,np.where(side>=7.7,np.abs(across-2.4),99))
        d=np.minimum(d,np.where(side<=7.7,np.abs(np.hypot(side-7.7,across)-1.8),99))
        d=np.minimum(d,np.where(side<=13.34,np.abs(np.hypot(side-13.34,across)-1.25),99))
        d=np.minimum(d,np.abs(np.hypot(side-13.34,across)-6.25))
        paint=(np.clip((.041-d)/.023,0,1)*(1-.5*wear)*court)[:,:,None]
        rgb=rgb*(1-paint)+(216+grain[:,:,None])*paint
    data=np.ones((h,w,4),dtype='f');data[:,:,:3]=np.clip(rgb/255,0,1)
    return data

court=material('Sports court • worn acrylic over concrete',(1,1,1),.86)
with TemporaryDirectory() as temp:
    pixels=court_map();h,w,_=pixels.shape
    image=bpy.data.images.new('Original court paint',w,h,alpha=False)
    image.colorspace_settings.name='Non-Color';image.pixels.foreach_set(pixels.ravel())
    image.filepath_raw=str(Path(temp)/'court.jpg');image.file_format='JPEG';image.save()
    tex=bpy.data.images.load(image.filepath_raw);tex.pack()
    n=court.node_tree.nodes.new('ShaderNodeTexImage');n.image=tex
    court.node_tree.links.new(n.outputs['Color'],court.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    mesh=bpy.data.meshes.new('Mapped court surface')
    mesh.from_pydata([world(x,.412,z) for x,z in [(-width/2,depth/2),(width/2,depth/2),(width/2,-depth/2),(-width/2,-depth/2)]],[],[(0,1,2,3)])
    mesh.update();uv=mesh.uv_layers.new()
    for i,coord in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[i].uv=coord
    obj=bpy.data.objects.new('Two covered basketball courts',mesh);bpy.context.collection.objects.link(obj);mesh.materials.append(court)

steel=material('Canopy • galvanised channels',(.29,.31,.29),.64,.36)
edge=material('Backboard • powder coated white',(.76,.74,.67),.68,.10)
dark=material('Backboard • weathered grey plate',(.27,.29,.27),.80,.12)
cord=material('Hoop • braided net',(.70,.68,.60),.94)
parts={}
def beam(mat,start,end,thickness,breadth=None):
    p,q=(Vector(world(*v)) for v in [start,end])
    along=(q-p).normalized()
    axis=Vector((0,0,1)) if abs(along.z)<.8 else Vector((1,0,0))
    wide=along.cross(axis).normalized()*(breadth or thickness)/2
    tall=along.cross(wide).normalized()*thickness/2
    verts,faces=parts.setdefault(mat,([],[]));base=len(verts)
    verts.extend(center+wide*a+tall*b for center in [p,q] for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)])
    faces.extend(tuple(base+i for i in quad) for quad in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
for cz in [-9,9]:
    for side in [-1,1]:
        post=side*15.6;board=side*13.7;front=board-side*.089;rim=board-side*.36
        for z in [cz-.295,cz+.295]:beam(edge,(front,3.08,z),(front,3.53,z),.038)
        for y in [3.08,3.53]:beam(edge,(front,y,cz-.31),(front,y,cz+.31),.038)
        for dz in [-.81,.81]:
            beam(steel,(post,3.15,cz),(board+side*.14,3.97,cz+dz),.046)
        beam(dark,(board+side*.48,4.02,cz),(board+side*.48,4.46,cz),.075)
        beam(dark,(board+side*.48,4.49,cz-.27),(board+side*.48,4.49,cz+.27),.31,.08)
        for i in range(12):
            for sign in [-1,1]:
                last=None
                for row in range(5):
                    a=(i+row*sign*.5)*2*pi/12;r=.224-.084*row/4
                    pt=(rim+r*cos(a),3.02-.098*row,cz+r*sin(a))
                    if last:beam(cord,last,pt,.007)
                    last=pt
for z in [-17,-14,-11,-8,-5,-2,2,5,8,11,14,17]:
    y=11.4-abs(z)*2.4/19-.16
    beam(steel,(-23.45,y,z),(23.45,y,z),.10,.075)
for x in [-22,-13.2,-4.4,4.4,13.2,22]:
    for z in [-18,18]:
        beam(steel,(x,8.22,z),(x,9.22,z*.87),.085)
# The court photo shows an open triangular truss inside the roof edge.
# Align every bent with the existing post bays and stop short of the roof skin.
for x in [-22,-13.2,-4.4,4.4,13.2,22]:
    for sign in [-1,1]:
        for bay in range(9):
            za=18*sign*bay/9
            zb=18*sign*(bay+1)/9
            top_a=11.4-abs(za)*2.4/19-.24
            top_b=11.4-abs(zb)*2.4/19-.24
            under_a=top_a-.64
            under_b=top_b-.64
            beam(steel,(x,top_a,za),(x,top_b,zb),.09,.09)
            beam(steel,(x,under_a,za),(x,under_b,zb),.10,.085)
            beam(steel,(x,under_a,za),(x,top_b,zb),.051,.047)
            if bay%2==0:
                beam(steel,(x,under_a,za),(x,top_a,za),.046)
for mat,(vertices,faces) in parts.items():
    mesh=bpy.data.meshes.new(mat.name);mesh.from_pydata(vertices,[],faces);mesh.update()
    obj=bpy.data.objects.new(mat.name,mesh);bpy.context.collection.objects.link(obj);mesh.materials.append(mat)
bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',export_animations=False,export_image_format='AUTO',
                          export_draco_mesh_compression_enable=True,export_draco_position_quantization=16)
