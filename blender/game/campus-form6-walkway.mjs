import * as THREE from 'three';
import {form6Walkway,walkwayPosts} from '../../data/form6-walkway-study.mjs';

export function refineForm6Walkway(root){
 // The export keeps the original seven corridor columns and their bases in
 // dedicated material batches. Only those bounded Form 6 batches are hidden.
 const bounds=new THREE.Box3(new THREE.Vector3(-50.2,.39,59.35),new THREE.Vector3(-36.7,3.61,93.95));
 root.updateMatrixWorld(true);
 root.traverse(mesh=>{if(!mesh.isMesh||!['Game / Material_550','Game / Material_551'].includes(mesh.material?.name))return;
  mesh.geometry.computeBoundingBox();if(bounds.containsBox(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld)))mesh.visible=false;
 });
 const group=new THREE.Group();group.name='Photo study / Form 6 covered walkway';group.position.set(form6Walkway.x,0,form6Walkway.z);group.rotation.y=form6Walkway.angle;
 const metal=new THREE.MeshStandardMaterial({color:'#28322d',roughness:.8,metalness:.25}),stone=new THREE.MeshStandardMaterial({color:'#b7b7ad',roughness:.95});
 const columns=new THREE.InstancedMesh(new THREE.BoxGeometry(.085,2.99,.085),metal,walkwayPosts.length);
 const bases=new THREE.InstancedMesh(new THREE.BoxGeometry(.42,.16,.42),stone,walkwayPosts.length),matrix=new THREE.Matrix4();
 walkwayPosts.forEach((p,i)=>{columns.setMatrixAt(i,matrix.makeTranslation(p.x,2.095,p.z));bases.setMatrixAt(i,matrix.makeTranslation(p.x,.52,p.z));});
 columns.name='Walkway / slim dark posts';bases.name='Walkway / low concrete post feet';
 for(const mesh of [columns,bases]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);}
 // Low-contrast procedural cement, not a copied photo or a claim about damage.
 const pixels=new Uint8Array(128*128*4);let seed=29387;
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const cloud=3*Math.sin(x*.071+y*.038)+2*Math.cos(y*.11-x*.023);
  const value=Math.round(188+cloud+(seed>>>29));pixels.set([value,value+1,value,255],(y*128+x)*4);
 }
 const cement=new THREE.DataTexture(pixels,128,128);cement.colorSpace=THREE.SRGBColorSpace;
 cement.generateMipmaps=true;cement.minFilter=THREE.LinearMipmapLinearFilter;cement.magFilter=THREE.LinearFilter;cement.needsUpdate=true;
 const paving=new THREE.MeshStandardMaterial({map:cement,bumpMap:cement,bumpScale:.012,roughness:.96});
 // The darker continuous finish lies beneath narrow joints. Floor collision is unchanged.
 const jointMaterial=new THREE.MeshStandardMaterial({color:'#94978e',roughness:1});
 const slab=new THREE.Mesh(new THREE.PlaneGeometry(3.4,42),jointMaterial);slab.rotation.x=-Math.PI/2;slab.position.set(7.65,form6Walkway.floor,0);slab.name='Walkway / grey paving finish';group.add(slab);
 const panels=new THREE.InstancedMesh(new THREE.BoxGeometry(3.4/3-.008,.003,1.5-.008),paving,84);
 panels.name='Walkway / concrete paving panels';let index=0;
 for(let row=0;row<28;row++)for(let col=0;col<3;col++){
  panels.setMatrixAt(index,matrix.makeTranslation(5.95+(col+.5)*3.4/3,form6Walkway.floor+.0015,-21+(row+.5)*1.5));
  const tint=.94+((row*7+col*11)%13)*.004;
  panels.setColorAt(index++,new THREE.Color(tint,tint,tint));
 }
 const ceiling=new THREE.MeshStandardMaterial({color:'#d7d6c8',roughness:.94});
 const ribs=new THREE.InstancedMesh(new THREE.BoxGeometry(3.5,.065,.07),ceiling,13);ribs.name='Walkway / canopy cross ribs';
 for(let i=0;i<13;i++)ribs.setMatrixAt(i,matrix.makeTranslation(7.65,3.5525,-18+i*3));
 const edgeRails=new THREE.InstancedMesh(new THREE.BoxGeometry(.05,.05,42),metal,2);edgeRails.name='Walkway / canopy edge supports';
 for(let i=0;i<2;i++)edgeRails.setMatrixAt(i,matrix.makeTranslation(i?9:6.3,3.575,0));
 for(const mesh of [panels,ribs,edgeRails]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);}
 root.add(group);return group;
}
