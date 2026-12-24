/** Small authoring helpers for building untextured GLBs in Node, without Blender.
 * `npm run optimize:assets` writes the compressed copies that the site serves.
 */
import * as THREE from 'three';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';

// GLTFExporter reads its binary blobs through this browser interface.
globalThis.FileReader??=class{
 async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.();}
};

/** Collect boxes and polygons per material, then emit one mesh for each. */
export class Batches{
 constructor(palette){this.palette=palette;this.parts=new Map();}
 add(name,geometry,tone=1){
  if(!this.palette[name])throw new Error('Unknown finish: '+name);
  const plain=geometry.index?geometry.toNonIndexed():geometry;
  plain.deleteAttribute('uv');
  if(!plain.attributes.normal)plain.computeVertexNormals();
  const count=plain.attributes.position.count;
  plain.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(count*3).fill(tone),3));
  if(!this.parts.has(name))this.parts.set(name,[]);
  this.parts.get(name).push(plain);
 }
 /** Box from its two opposite corners. */
 box(name,x0,x1,y0,y1,z0,z1,tone=1){
  if(x1<=x0||y1<=y0||z1<=z0)throw new Error(`Empty box in ${name}: ${[x0,x1,y0,y1,z0,z1]}`);
  const g=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0);
  g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);this.add(name,g,tone);
 }
 /** Flat polygon with its corners listed counter-clockwise from the visible side. */
 face(name,points,tone=1){
  const position=[];
  for(let i=1;i<points.length-1;i++)position.push(...points[0],...points[i],...points[i+1]);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  this.add(name,g,tone);
 }
 group(name){
  const root=new THREE.Group();root.name=name;
  for(const [finish,list] of this.parts){
   const [color,roughness,metalness=0]=this.palette[finish];
   const material=new THREE.MeshStandardMaterial({name:finish,color,roughness,metalness,vertexColors:true});
   const mesh=new THREE.Mesh(mergeVertices(mergeGeometries(list)),material);mesh.name=name+' / '+finish;root.add(mesh);
  }
  return root;
 }
}

export async function saveGlb(root,file){
 const data=Buffer.from(await new GLTFExporter().parseAsync(root,{binary:true}));
 await mkdir(path.dirname(file),{recursive:true});await writeFile(file,data);
 console.log(`${path.relative(process.cwd(),file)}: ${data.byteLength.toLocaleString()} bytes`);
}
