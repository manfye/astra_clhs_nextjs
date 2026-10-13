import * as THREE from 'three';

/** Photo-informed entrance finish fitted to the existing canopy, not measured. */
export function addFrontageCanopyDetails(root){
 const group=new THREE.Group();group.name='Photo study / layered entrance canopy';
 const trim=new THREE.MeshStandardMaterial({name:'Photo study / canopy plaster trim',color:'#e8e5d8',roughness:.88});
 const soffit=new THREE.MeshStandardMaterial({name:'Photo study / recessed canopy plaster soffit',color:'#d3d1c5',roughness:.93});
 // The source canopy is centred at (7, 4.6, -106.2), 9 × 7 m.
 // Add a fine projecting lower lip and a shadowed, inset underside.
 const profiles=[
  {size:[9.18,.08,.14],position:[7,4.43,-109.74]},
  {size:[.14,.08,6.98],position:[2.48,4.43,-106.18]},
  {size:[.14,.08,6.98],position:[11.52,4.43,-106.18]},
 ];
 const edges=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),trim,profiles.length);
 const matrix=new THREE.Matrix4(),rotation=new THREE.Quaternion();
 profiles.forEach((p,i)=>edges.setMatrixAt(i,matrix.compose(new THREE.Vector3(...p.position),rotation,new THREE.Vector3(...p.size))));
 edges.name='Entrance canopy / projecting fascia lip';edges.instanceMatrix.needsUpdate=true;edges.computeBoundingSphere();
 const underside=new THREE.Mesh(new THREE.BoxGeometry(8.65,.035,6.55),soffit);underside.position.set(7,4.405,-106.2);
 underside.name='Entrance canopy / inset soffit';group.add(edges,underside);
 // The historical close-up shows a downpipe beside the tower's left pilaster.
 // Fit it above the retained canopy; its outlet/location below are not inferred.
 const pipeMaterial=new THREE.MeshStandardMaterial({name:'Photo study / painted tower downpipe',color:'#d6d4c5',roughness:.78});
 const path=new THREE.CurvePath();path.add(new THREE.LineCurve3(new THREE.Vector3(3.12,4.94,-107.88),new THREE.Vector3(3.12,14.35,-107.88)));
 path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(3.12,14.35,-107.88),new THREE.Vector3(3.12,14.65,-107.88),new THREE.Vector3(3.12,14.65,-107.7)));
 const pipe=new THREE.Mesh(new THREE.TubeGeometry(path,28,.052,8,false),pipeMaterial);pipe.name='Tower / photo-informed downpipe';group.add(pipe);
 const clips=new THREE.InstancedMesh(new THREE.BoxGeometry(.15,.045,.14),pipeMaterial,4);clips.name='Tower downpipe / wall clips';
 for(const [i,y] of [6,8.6,11.2,13.8].entries())clips.setMatrixAt(i,new THREE.Matrix4().makeTranslation(3.12,y,-107.84));
 clips.instanceMatrix.needsUpdate=true;clips.computeBoundingSphere();group.add(clips);root.add(group);return group;
}

/** Retain the bounded sign location; replace only its faint legacy panel artwork. */
export function refineEntranceLettering(root,texture){
 root.updateMatrixWorld(true);
 const bounds=new THREE.Box3(new THREE.Vector3(2.9,4.2,-109.86),new THREE.Vector3(11.1,5.1,-109.74));
 const old=[];
 root.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh||mesh.material?.name!=='Game / Material_402')return;
  mesh.geometry.computeBoundingBox();
  if(bounds.containsBox(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld)))old.push(mesh);
 });
 if(!old.length)return [];
 if(!texture){
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=154;
  const ctx=canvas.getContext('2d');if(!ctx)return [];
  ctx.fillStyle='#e8e5d8';ctx.fillRect(0,0,1536,154);
  ctx.font='bold 76px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#c6b98e';ctx.fillText('CHUNG LING HIGH SCHOOL',770,80,1440);
  ctx.fillStyle='#70551f';ctx.fillText('CHUNG LING HIGH SCHOOL',768,77,1440);
  texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
 }
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(8,.8),new THREE.MeshStandardMaterial({name:'Photo study / legible bronze entrance sign',map:texture,roughness:.85}));
 sign.name='Entrance / photo-informed school sign';sign.position.set(7,4.65,-109.82);sign.rotation.y=Math.PI;
 for(const mesh of old)mesh.visible=false;root.add(sign);return [sign];
}
