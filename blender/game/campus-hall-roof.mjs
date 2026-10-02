import * as THREE from 'three';
import {hallRoofStudy as roof,frontageRoofStudy} from '../../data/hall-roof-study.mjs';
/** Replace only the bounded hall clay-roof batches with pale sheet roofing. */
export function refineHallRoof(root){
 root.updateMatrixWorld(true);
 const bounds=new THREE.Box3(new THREE.Vector3(-6.01,12.3,-94.51),new THREE.Vector3(20.01,15.86,-47.48));
 root.traverse(mesh=>{
  if(!mesh.isMesh||!/^Game \/ Roof \/ fired clay tone [0-4]$/.test(mesh.material?.name??''))return;
  mesh.geometry.computeBoundingBox();if(bounds.containsBox(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld)))mesh.visible=false;
 });
 const group=new THREE.Group();group.name='Photo study / pale Huai Ze Hall roof';
 const rise=roof.ridgeY-roof.eaveY,length=roof.maxZ-roof.minZ,slope=Math.hypot(roof.halfWidth,rise),angle=Math.atan2(rise,roof.halfWidth),z=(roof.minZ+roof.maxZ)/2;
 // Filtered surface detail avoids subpixel seam meshes flickering in overhead views.
 const pixels=new Uint8Array(4*64*4);
 for(let y=0;y<64;y++)for(let x=0;x<4;x++){const value=(y===31||y===32)?224:(y===30||y===33)?244:255;pixels.set([value,value,value,255],(y*4+x)*4);}
 const seams=new THREE.DataTexture(pixels,4,64);seams.wrapS=seams.wrapT=THREE.RepeatWrapping;seams.repeat.set(1,length/roof.seamSpacing);seams.colorSpace=THREE.SRGBColorSpace;seams.generateMipmaps=true;seams.minFilter=THREE.LinearMipmapLinearFilter;seams.magFilter=THREE.LinearFilter;seams.anisotropy=8;seams.needsUpdate=true;
 const material=new THREE.MeshStandardMaterial({color:'#d1d2c8',map:seams,bumpMap:seams,bumpScale:.006,roughness:.7,metalness:.22});
 const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),rotation=new THREE.Quaternion(),scale=new THREE.Vector3(1,1,1);
 const sheets=new THREE.InstancedMesh(new THREE.BoxGeometry(slope,.065,length),material,2);sheets.name='Hall roof / pale metal slopes';
 for(let side=0;side<2;side++){
  const sign=side?1:-1;rotation.setFromAxisAngle(new THREE.Vector3(0,0,1),-sign*angle);
  position.set(roof.centerX+sign*roof.halfWidth/2,(roof.ridgeY+roof.eaveY)/2,z);sheets.setMatrixAt(side,matrix.compose(position,rotation,scale));

 }
 // The retained red triangular end walls sit beneath the replaced roof slopes.
 // Finish only those end faces; the original structural substrate stays intact.
 const endGeometry=new THREE.BufferGeometry(),left=roof.centerX-roof.halfWidth,right=roof.centerX+roof.halfWidth;
 endGeometry.setAttribute('position',new THREE.Float32BufferAttribute([
  left,roof.eaveY,roof.minZ-.055, roof.centerX,roof.ridgeY,roof.minZ-.055, right,roof.eaveY,roof.minZ-.055,
  left,roof.eaveY,roof.maxZ+.055, right,roof.eaveY,roof.maxZ+.055, roof.centerX,roof.ridgeY,roof.maxZ+.055,
 ],3));endGeometry.computeVertexNormals();
 const ends=new THREE.Mesh(endGeometry,new THREE.MeshStandardMaterial({color:'#deded2',roughness:.9,side:THREE.DoubleSide}));ends.name='Hall roof / pale gable end finishes';group.add(ends);
 const cap=new THREE.Mesh(new THREE.BoxGeometry(.24,.095,length+.08),material);cap.name='Hall roof / ridge cap';cap.userData.noCastShadow=true;cap.receiveShadow=true;cap.position.set(roof.centerX,roof.ridgeY+.065,z);
 for(const mesh of [sheets]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);}group.add(cap);root.add(group);addFrontageRoofFinish(root,material);return group;
}

function addFrontageRoofFinish(root,hallMaterial){
 const group=new THREE.Group();group.name='Photo study / pale front corridor roofing';
 for(const span of frontageRoofStudy){
  const width=span.maxX-span.minX,depth=span.maxZ-span.minZ;
  const material=hallMaterial.clone(),texture=hallMaterial.map.clone();
  // Sheet seams run towards the rear edge, perpendicular to the front facade.
  texture.repeat.set(1,width/roof.seamSpacing);texture.rotation=Math.PI/2;texture.needsUpdate=true;
  material.map=material.bumpMap=texture;
  const sheet=new THREE.Mesh(new THREE.BoxGeometry(width,.065,depth),material);
  sheet.name='Front roof / pale sheet finish';sheet.position.set((span.minX+span.maxX)/2,span.surfaceY,(span.minZ+span.maxZ)/2);group.add(sheet);
 }
 root.add(group);return group;
}
