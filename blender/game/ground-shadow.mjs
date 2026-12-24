import * as THREE from 'three';

export function groundShadow(){
 const n=64,rgba=new Uint8Array(n*n*4);
 for(let v=0;v<n;v++)for(let u=0;u<n;u++){
  const r=((u+.5)/n-.5)**2+((v+.5)/n-.5)**2;
  const a=Math.max(0,1-4*r);
  // Black, so it darkens even the darkest floor.
  rgba.set([0,0,0,Math.round(178*a*a)],(v*n+u)*4);
 }
 const t=new THREE.DataTexture(rgba,n,n);t.magFilter=THREE.LinearFilter;t.needsUpdate=true;
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1.25,.89),
  new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));
 mesh.rotation.x=-Math.PI/2;mesh.position.set(.035,.021,.035);return mesh;
}
