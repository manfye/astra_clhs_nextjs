"""Bake a local reflection panorama from the viewer's actual comprehensive court."""
import json
from math import cos, sin, pi
from pathlib import Path
import subprocess

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT=Path(__file__).resolve().parents[2]
# Preserve all generated slab cutouts, panels and instances. The coordinates
# and colours are Three.js world space, which we also use for the ray bake.
source="""
import * as THREE from 'three';
import {addComprehensiveBuilding} from './blender/game/campus-comprehensive-building.mjs';
const root=new THREE.Group();addComprehensiveBuilding(root);root.updateMatrixWorld(true);
const meshes=[];
root.traverse(o=>{
 if(!o.isMesh)return;
 const g=o.geometry,mat=o.material,matrix=new THREE.Matrix4();
 const positions=Array.from(g.attributes.position.array),indices=g.index?Array.from(g.index.array):null;
 const transforms=[];
 for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
  matrix.identity();if(o.isInstancedMesh)o.getMatrixAt(i,matrix);
  transforms.push(matrix.premultiply(o.matrixWorld).toArray());
 }
 meshes.push({positions,indices,transforms,color:mat.color.toArray(),transparent:mat.transparent});
});console.log(JSON.stringify(meshes));
"""
meshes=json.loads(subprocess.check_output(['node','--input-type=module','-e',source],cwd=ROOT))
vertices,faces,labels=[],[],[]
for idx,mesh in enumerate(meshes):
    p=np.array(mesh['positions']).reshape(-1,3)
    p=np.column_stack((p,np.ones(len(p))))
    indices=np.arange(len(p)) if mesh['indices'] is None else np.array(mesh['indices'])
    for transform in mesh['transforms']:
        start=len(vertices)
        vertices.extend((p@np.array(transform).reshape(4,4))[:,:3].tolist())
        tris=(indices.reshape(-1,3)+start).tolist()
        faces.extend(tris)
        labels.extend([idx]*len(tris))
tree=BVHTree.FromPolygons(vertices,faces,all_triangles=True)
w,h=512,256
image=np.ones((h,w,4),dtype=np.float32)
origin=Vector((-16,9,-.8))
sun=Vector((-.42,.83,-.36)).normalized()
for y in range(h):
    latitude=((y+.5)/h-.5)*pi
    for x in range(w):
        # Three.js equirectangular sampling uses atan(z,x) for longitude.
        longitude=((x+.5)/w-.5)*2*pi
        direction=Vector((cos(latitude)*cos(longitude),sin(latitude),cos(latitude)*sin(longitude)))
        point,normal,face,_=tree.ray_cast(origin,direction,150)
        if face is None:
            color=np.array([.69,.79,.88])*(.82+.18*max(0,direction.y))
        else:
            mesh=meshes[labels[face]]
            if normal.dot(direction)>0:normal=-normal
            visible=tree.ray_cast(point+normal*.03,sun,90)[0] is None
            exposure=.32+.18*max(0,normal.y)+.22*max(0,point.y)/21
            if visible:exposure+=.82*max(0,normal.dot(sun))
            color=np.array(mesh['color'])*exposure
            if mesh['transparent']:color=.48*color+.52*np.array([.65,.74,.80])
        image[y,x,:3]=np.clip(np.where(color<.0031308,12.92*color,1.055*color**(1/2.4)-.055),0,1)
out=ROOT/'blender/game/academic/court-reflection.jpg'
out.parent.mkdir(exist_ok=True)
texture=bpy.data.images.new('Covered court reflection',w,h,alpha=False)
texture.colorspace_settings.name='Non-Color'
texture.pixels.foreach_set(image.ravel())
texture.filepath_raw=str(out)
texture.file_format='JPEG'
texture.save()
print(f'Baked court panorama from {len(faces)} model triangles')
