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
 // A continuous UV field crosses staggered panel joints, so adjacent pieces
 // read as a laid screed floor even before the optional concrete scan loads.
 const paving=new THREE.MeshStandardMaterial({name:'Walkway screed',color:'#e5ce9f',roughness:.83,vertexColors:true});
 const jointMaterial=new THREE.MeshStandardMaterial({color:'#8a8880',roughness:.96});
 const slab=new THREE.Mesh(new THREE.PlaneGeometry(3.4,42),jointMaterial);
 slab.rotation.x=-Math.PI/2;slab.position.set(7.65,form6Walkway.floor,0);
 slab.name='Walkway / grey paving finish';group.add(slab);
 const positions=[],colors=[],indices=[],uv=[];
 for(let row=0;row<28;row++){
  const half=row%2?.5:0;
  for(let col=-1;col<3;col++){
   const low=Math.max(0,col+half),high=Math.min(3,col+half+1);
   if(low>=high)continue;
   const x0=5.95+low*3.4/3+.004,x1=5.95+high*3.4/3-.004;
   const z0=-21+row*1.5+.004,z1=-21+(row+1)*1.5-.004;
   const base=positions.length/3,value=.88+.08*(.5+.5*Math.cos(col*2.94+row*1.71));
   for(const [x,z] of [[x0,z0],[x0,z1],[x1,z1],[x1,z0]]){
    positions.push(x,form6Walkway.floor+.003,z);uv.push(x/2.8,-z/2.8);colors.push(value,value,value);
   }
   indices.push(base,base+1,base+2,base,base+2,base+3);
  }
 }
 const surface=new THREE.BufferGeometry();
 surface.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 surface.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 surface.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 surface.setIndex(indices);surface.computeVertexNormals();
 const panels=new THREE.Mesh(surface,paving);panels.receiveShadow=true;
 panels.name='Walkway / concrete paving panels';group.add(panels);
 const ceiling=new THREE.MeshStandardMaterial({color:'#d7d6c8',roughness:.94});
 const ribs=new THREE.InstancedMesh(new THREE.BoxGeometry(3.5,.065,.07),ceiling,13);ribs.name='Walkway / canopy cross ribs';
 for(let i=0;i<13;i++)ribs.setMatrixAt(i,matrix.makeTranslation(7.65,3.5525,-18+i*3));
 const edgeRails=new THREE.InstancedMesh(new THREE.BoxGeometry(.05,.05,42),metal,2);edgeRails.name='Walkway / canopy edge supports';
 for(let i=0;i<2;i++)edgeRails.setMatrixAt(i,matrix.makeTranslation(i?9:6.3,3.575,0));
 // The reference shows the batten across the path, between the two rows of posts.
 const fittings=7,fixture=new THREE.InstancedMesh(new THREE.BoxGeometry(1.26,.055,.20),
  new THREE.MeshStandardMaterial({color:'#b6b9ae',metalness:.2,roughness:.64}),fittings);
 const diffuser=new THREE.InstancedMesh(new THREE.CylinderGeometry(.022,.022,1.16,8),
  new THREE.MeshStandardMaterial({color:'#efeee5',roughness:.4}),fittings*2);
 fixture.name='Walkway / strip-light housings';diffuser.name='Walkway / paired opal diffusers';
 for(let i=0;i<fittings;i++){
  const z=-18+i*6;
  fixture.setMatrixAt(i,matrix.makeTranslation(7.65,3.493,z));
  for(let j=0;j<2;j++)diffuser.setMatrixAt(i*2+j,matrix.makeRotationZ(Math.PI/2).setPosition(7.65,3.456,z+(j-.5)*.086));
 }
 for(const mesh of [ribs,edgeRails,fixture,diffuser]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);}
 root.add(group);return group;
}
