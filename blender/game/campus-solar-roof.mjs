import * as THREE from 'three';
import {comprehensiveSolar as layout} from '../../data/comprehensive-building-study.mjs';

/** Aerial-informed roof cover and arrays, not a measured engineering layout. */
export function addComprehensiveSolar(root){
 const group=new THREE.Group();group.name='Comprehensive solar roof / approximate 2023 installation';
 const shape=new THREE.Shape(layout.deck.map(([x,z])=>new THREE.Vector2(x,-z)));
 const deckGeometry=new THREE.ExtrudeGeometry(shape,{depth:.23,bevelEnabled:false});
 deckGeometry.rotateX(-Math.PI/2);deckGeometry.translate(0,layout.roofY-.23,0);
 const deck=new THREE.Mesh(deckGeometry,new THREE.MeshStandardMaterial({color:'#b6b6a9',roughness:.96}));
 deck.name='western courtyard roof cover';deck.castShadow=deck.receiveShadow=true;group.add(deck);
 const count=layout.columns*layout.modulesDeep*layout.rowsZ.length;
 const frame=new THREE.InstancedMesh(new THREE.BoxGeometry(layout.width,.075,layout.length),new THREE.MeshStandardMaterial({color:'#a3aaab',metalness:.65,roughness:.4}),count);
 const cells=new THREE.InstancedMesh(new THREE.BoxGeometry(layout.width-.045,.012,layout.length-.045),new THREE.MeshStandardMaterial({color:'#20343c',metalness:.32,roughness:.3}),count);
 frame.name='solar module frames';cells.name='solar module faces';
 const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),layout.tilt),scale=new THREE.Vector3(1,1,1),offset=new THREE.Vector3(0,.045,0).applyQuaternion(q);
 let i=0;
 for(const z0 of layout.rowsZ)for(let row=0;row<layout.modulesDeep;row++)for(let col=0;col<layout.columns;col++){
  const p=new THREE.Vector3(layout.startX+col*layout.spacingX,layout.roofY+.19,z0+row*layout.spacingZ);
  frame.setMatrixAt(i,new THREE.Matrix4().compose(p,q,scale));
  cells.setMatrixAt(i++,new THREE.Matrix4().compose(p.add(offset),q,scale));
 }
 for(const mesh of [frame,cells]){mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);}
 root.add(group);return group;
}
