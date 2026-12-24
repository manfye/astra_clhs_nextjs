/** Gold stars that jump out of a beaten zombie and fly to the player. They are only for show. */
import * as THREE from 'three';
export function createMerits(count=48){
 const shape=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.034:.08,a=i*Math.PI/5;shape[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);}shape.closePath();
 const geometry=new THREE.ExtrudeGeometry(shape,{depth:.018,bevelEnabled:false}).center(),material=new THREE.MeshBasicMaterial({color:0xffc83d,toneMapped:false});
 const root=new THREE.InstancedMesh(geometry,material,count);root.name='Merit stars';root.frustumCulled=false;root.count=0;
 const free=Array.from({length:count},()=>({p:new THREE.Vector3(),v:new THREE.Vector3(),age:0,spin:0})),flying=[],dummy=new THREE.Object3D(),way=new THREE.Vector3();
 return {root,get flying(){return flying.length;},
  burst(x,y,z,n,random){for(let i=0;i<n&&free.length;i++){const s=free.pop(),a=random()*Math.PI*2;s.p.set(x,y,z);s.v.set(Math.cos(a)*1.3,2.2+random()*1.2,Math.sin(a)*1.3);s.age=-random()*.12;s.spin=random()*6;flying.push(s);}},
  /** Calls `arrive` for each star that reaches the player. */
  update(dt,camera,arrive){
   for(let i=flying.length-1;i>=0;i--){
    const s=flying[i];s.age+=dt;
    if(s.age<.42)s.v.y-=7*dt;
    else{way.copy(camera.position);way.y-=.35;way.sub(s.p);const d=way.length();if(d<.7||s.age>2.4){flying.splice(i,1);free.push(s);arrive();continue;}s.v.lerp(way.multiplyScalar((8+s.age*16)/d),Math.min(1,dt*9));}
    s.p.addScaledVector(s.v,dt);
   }
   flying.forEach((s,i)=>{dummy.position.copy(s.p);dummy.rotation.set(0,s.spin+s.age*8,0);dummy.scale.setScalar(Math.max(.01,Math.min(1,(s.age+.12)*8)));dummy.updateMatrix();root.setMatrixAt(i,dummy.matrix);});
   root.count=flying.length;root.instanceMatrix.needsUpdate=true;
  },
  reset(){free.push(...flying.splice(0));root.count=0;},dispose(){geometry.dispose();material.dispose();root.dispose();}};
}
