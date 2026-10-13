import * as THREE from 'three';

/** Approximate broadleaf foliage, not a species identification or surveyed canopy. */
export function createCanopyLeaves(lod){
 const count=lod===0?2400:lod===1?960:320,positions=[],colors=[],indices=[];
 let seed=80926;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const tones=[[.075,.16,.026],[.115,.215,.042],[.18,.29,.065],[.23,.34,.085]];
 const up=new THREE.Vector3(0,1,0),direction=new THREE.Vector3(),across=new THREE.Vector3();
 for(let i=0;i<count;i++){
  const azimuth=random()*Math.PI*2,vertical=random()*2-1,radius=Math.cbrt(.2+random()*.8);
  const radial=Math.sqrt(1-vertical*vertical);
  // Overlapping lobes create gaps and crown depth inside the retained envelope.
  const lobe=Math.floor(random()*7),phase=lobe*Math.PI/3;
  const center=new THREE.Vector3(radial*Math.cos(azimuth),vertical,radial*Math.sin(azimuth)).multiplyScalar(radius*.67);
  if(lobe<6)center.add(new THREE.Vector3(Math.cos(phase)*.27,.08*Math.sin(phase*2),Math.sin(phase)*.27));
  const angle=azimuth+(random()-.5)*2;
  direction.set(Math.cos(angle),(random()-.5)*1.2,Math.sin(angle)).normalize();
  across.crossVectors(direction,up).normalize();
  const length=(.045+random()*.042)*(lod===0?1:1.25),width=length*(.36+random()*.15);
  const tone=tones[Math.floor(random()*tones.length)],start=positions.length/3;
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4,x=Math.cos(a),y=Math.sin(a);
   const p=center.clone().addScaledVector(direction,x*length).addScaledVector(across,y*width);
   // Drooping tips make highlights vary without the former sharp central ridge.
   p.y-=x*x*length*.16;
   positions.push(p.x,p.y,p.z);colors.push(...tone);
  }
  for(let j=1;j<7;j++)indices.push(start,start+j,start+j+1);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
 return geometry;
}
