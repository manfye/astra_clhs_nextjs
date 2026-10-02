import * as THREE from 'three';
/** Unplaced architectural study from a locker photo uploaded June 2025; capture date unverified. Dimensions inferred. */
export function makeLockerCorridor(){
 const root=new THREE.Group();root.name='Unplaced locker corridor photo study';
 const cream=new THREE.MeshStandardMaterial({color:'#dfd9c6',roughness:.88}),steel=new THREE.MeshStandardMaterial({color:'#9b9582',roughness:.75,metalness:.15}),blue=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.65,metalness:.2}),dark=new THREE.MeshStandardMaterial({color:'#485559',roughness:.9});
 const box=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);root.add(m);return m;};
 const floorPixels=new Uint8Array(256*64*4);let seed=6129;
 for(let y=0;y<64;y++)for(let x=0;x<256;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const value=Math.round(151+5*Math.sin(x*.084+y*.11)+4*Math.cos(x*.031-y*.06)+(seed>>>29));floorPixels.set([value,value,value-4,255],(y*256+x)*4);}
 const floorTexture=new THREE.DataTexture(floorPixels,256,64);floorTexture.colorSpace=THREE.SRGBColorSpace;floorTexture.generateMipmaps=true;floorTexture.minFilter=THREE.LinearMipmapLinearFilter;floorTexture.magFilter=THREE.LinearFilter;floorTexture.anisotropy=8;floorTexture.needsUpdate=true;
 box(16,.12,3.1,0,-.06,1.25,new THREE.MeshStandardMaterial({map:floorTexture,bumpMap:floorTexture,bumpScale:.006,roughness:.96}));
 box(16,4,.14,0,2,-.36,cream);box(16,.10,3.4,0,4.05,1.3,cream);
 box(15.7,2.12,.43,0,1.06,-.055,dark);
 const doors=new THREE.InstancedMesh(new THREE.BoxGeometry(.39,.394,.035),blue,195),vents=new THREE.InstancedMesh(new THREE.BoxGeometry(.105,.008,.006),dark,585),locks=new THREE.InstancedMesh(new THREE.BoxGeometry(.032,.052,.016),steel,195),matrix=new THREE.Matrix4();
 const heart=['0110110','1111111','0111110','0011100','0001000'];let index=0;
 for(let col=0;col<39;col++)for(let row=0;row<5;row++){
  const x=(col-19)*.4,y=.23+row*.41;doors.setMatrixAt(index,matrix.makeTranslation(x,y,.18));
  const red=col>=3&&col<10&&heart[4-row][col-3]==='1';doors.setColorAt(index,new THREE.Color(red?'#a23e30':'#a1b7c7'));
  locks.setMatrixAt(index,matrix.makeTranslation(x-.13,y+.035,.211));for(let j=0;j<3;j++)vents.setMatrixAt(index*3+j,matrix.makeTranslation(x+.02,y+.095-j*.028,.201));index++;
 }
 for(const m of [doors,vents,locks]){m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();root.add(m);}
 // High louvred openings and repeated curved canopy brackets echo the reference.
 for(let x=-7.5;x<7.5;x+=1.5){box(.08,1.65,.12,x,3.1,-.23,cream);box(1.38,1.45,.04,x+.74,3.12,-.26,dark);for(let y=2.5;y<3.8;y+=.19)box(1.38,.055,.08,x+.74,y,-.20,steel);}
 const ribMaterial=new THREE.MeshStandardMaterial({color:'#a7a28e',roughness:.8});
 for(let x=-7;x<=7;x+=2){
  const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(x,2.5,-.15),new THREE.Vector3(x,3.95,.35),new THREE.Vector3(x,4,2.8));
  root.add(new THREE.Mesh(new THREE.TubeGeometry(curve,24,.022,6,false),ribMaterial));
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.32,.018,6,32),ribMaterial);ring.rotation.y=Math.PI/2;ring.position.set(x,3.56,.9);root.add(ring);
 }
 return root;
}
