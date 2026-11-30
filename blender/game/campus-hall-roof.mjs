import * as THREE from 'three';
import {hallRoofStudy as roof,frontageRoofStudy} from '../../data/hall-roof-study.mjs';
// A low trapezoidal rib catches grazing light and breaks the eave silhouette.
// Extrude one cross-section so adjacent pans join without overlapping faces.
function foldedSheets(run,width,thickness){
 const bays=Math.max(1,Math.round(width/roof.seamSpacing)),step=width/bays;
 const section=new THREE.Shape();
 section.moveTo(-width/2,-thickness/2);section.lineTo(-width/2,thickness/2);
 for(let i=0;i<bays;i++){
  const mid=-width/2+(i+.5)*step;
  for(const [offset,rise] of [[-.043,0],[-.019,.030],[.018,.030],[.044,0]]){
   section.lineTo(mid+offset,thickness/2+rise);
  }
 }
 section.lineTo(width/2,thickness/2);section.lineTo(width/2,-thickness/2);section.closePath();
 const g=new THREE.ExtrudeGeometry(section,{depth:run,bevelEnabled:false});
 g.translate(0,0,-run/2);g.rotateY(-Math.PI/2);
 // Subpixel rib faces otherwise alternate between dark and bright pixels in the aerial view.
 // Preserve the folded edge silhouette and soften only the upward-facing rib normals.
 const {position,uv,normal}=g.attributes;
 const n=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
 for(let i=0;i<normal.count;i++){
  n.fromBufferAttribute(normal,i);
  if(n.y>0&&n.y<.99){n.lerp(up,.68).normalize();normal.setXYZ(i,n.x,n.y,n.z);}
 }
 for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/6,position.getZ(i)/(step*8));
 return g;
}

function sheetFinish(){
 const width=192,height=256,data=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=x/width*Math.PI*2,v=y/height*Math.PI*2;
  const pan=Math.floor(y*8/height);
  const fine=((Math.imul(x+11,73856093)^Math.imul(y+9,19349663))>>>0)%7;
  const oxide=3*Math.sin(v*13+.37*Math.sin(u)) +2.3*Math.cos(u+v*4)+1.8*Math.sin(2*u-v);
  const value=Math.round(228+5*Math.sin(pan*2.4)+oxide+fine);
  data.set([value+2,value+1,value-2,255],(y*width+x)*4);
 }
 const texture=new THREE.DataTexture(data,width,height);
 texture.name='Low-sheen coated roof pans';texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=true;
 texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
 texture.anisotropy=8;texture.needsUpdate=true;
 return new THREE.MeshStandardMaterial({name:'Pale folded roof sheet',color:'#dcddd6',map:texture,
  roughness:.74,metalness:.18});
}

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
 const material=sheetFinish();
 const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),rotation=new THREE.Quaternion(),scale=new THREE.Vector3(1,1,1);
 const sheets=new THREE.InstancedMesh(foldedSheets(slope,length,.047),material,2);sheets.name='Hall roof / pale metal slopes';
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
 const cap=new THREE.Mesh(new THREE.BoxGeometry(.29,.085,length+.08),new THREE.MeshStandardMaterial({color:'#c9c9bd',roughness:.71,metalness:.25}));cap.name='Hall roof / ridge cap';cap.userData.noCastShadow=true;cap.receiveShadow=true;cap.position.set(roof.centerX,roof.ridgeY+.065,z);
 // The original slab projects beyond the replacement pitch. Fold the sheet
 // over that edge and return the lip down into the existing galvanised gutter.
 const lip=new THREE.Shape();
 lip.moveTo(-.055,.014);lip.lineTo(.264,-.004);lip.lineTo(.282,-.12);
 lip.lineTo(.261,-.12);lip.lineTo(.244,-.026);lip.lineTo(-.055,-.008);lip.closePath();
 const fascia=new THREE.ExtrudeGeometry(lip,{depth:length,bevelEnabled:false});
 fascia.translate(0,0,-length/2);
 const flash=new THREE.InstancedMesh(fascia,cap.material,2);
 flash.name='Hall roof / folded eave flashing';flash.receiveShadow=true;
 for(const [i,sign] of [-1,1].entries()){
  flash.setMatrixAt(i,new THREE.Matrix4().makeRotationY(i?0:Math.PI)
   .setPosition(roof.centerX+sign*roof.halfWidth,roof.eaveY,z));
 }
 flash.computeBoundingSphere();group.add(flash);
 for(const mesh of [sheets]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);}group.add(cap);root.add(group);addFrontageRoofFinish(root,material);return group;
}

function addFrontageRoofFinish(root,hallMaterial){
 const group=new THREE.Group();group.name='Photo study / pale front corridor roofing';
 for(const span of frontageRoofStudy){
  const width=span.maxX-span.minX,depth=span.maxZ-span.minZ;
  const sheet=new THREE.Mesh(foldedSheets(depth,width,.036),hallMaterial);
  sheet.rotation.y=Math.PI/2;
  sheet.userData.noCastShadow=true;sheet.receiveShadow=true;
  sheet.name='Front roof / pale sheet finish';sheet.position.set((span.minX+span.maxX)/2,span.surfaceY,(span.minZ+span.maxZ)/2);group.add(sheet);
 }
 root.add(group);return group;
}
