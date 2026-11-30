import * as THREE from 'three';
import {entranceTrees} from '../../data/entrance-tree-study.mjs';
import {createCanopyLeaves,createLeafSprayMap,lightLeafSprays} from './campus-leaves.mjs';

export function addEntranceTrees(root){
 const group=new THREE.Group();group.name='Photo study / mature entrance trees';
 const pixels=new Uint8Array(64*256*4);
 for(let y=0;y<256;y++)for(let x=0;x<64;x++){
  const ridge=Math.sin(x*.85+Math.sin(y*.045)*.8)+.5*Math.sin(x*2.7+y*.021);
  const value=Math.round(83+ridge*16);pixels.set([value+8,value+4,value-4,255],(y*64+x)*4);
 }
 const texture=new THREE.DataTexture(pixels,64,256);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;
 const bark=new THREE.MeshStandardMaterial({map:texture,bumpMap:texture,bumpScale:.035,roughness:.94});
 const leafMaterial=new THREE.MeshStandardMaterial({map:createLeafSprayMap(),alphaTest:.28,vertexColors:true,side:THREE.DoubleSide,roughness:.88});
 lightLeafSprays(leafMaterial);
 const clustersPerTree=24;
 const foliageLevels=[1,2].map(lod=>new THREE.InstancedMesh(createCanopyLeaves(lod),leafMaterial,entranceTrees.length*clustersPerTree));
 for(const [i,mesh] of foliageLevels.entries()){mesh.name=`Photo trees / ${i?'distant':'near'} crown clusters`;mesh.count=0;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);}
 const crownMatrices=[],crownColors=[];
 const segments=[],matrix=new THREE.Matrix4(),quaternion=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
 function branch(a,b,r0,r1){segments.push({a,b,r0,r1});}
 for(const tree of entranceTrees){
  let seed=tree.seed;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const phase=random()*Math.PI*2,base=new THREE.Vector3(tree.x,.4,tree.z);
  const fork=base.clone().add(new THREE.Vector3(.48*Math.cos(phase),tree.height*(.28+.11*random()),.48*Math.sin(phase)));
  for(let i=0;i<5;i++){
   const a=phase+i*1.26+(random()-.5)*.45;
   const root=base.clone().add(new THREE.Vector3(Math.cos(a)*tree.radius*1.75,-.13,Math.sin(a)*tree.radius*1.75));
   branch(base.clone().lerp(fork,.16),root,tree.radius*.44,.035);
  }
  branch(base,fork,tree.radius,tree.radius*.62);
  for(let i=0;i<6;i++){
   const angle=phase+i*Math.PI/3+random()*.49,reach=tree.spread*(.41+random()*.27);
   const elbow=base.clone().add(new THREE.Vector3(Math.cos(angle)*reach,tree.height*(.47+.13*random()),Math.sin(angle)*reach));
   const attachment=base.clone().lerp(fork,.42+random()*.57);
   branch(attachment,elbow,tree.radius*(.34+random()*.14),.13);
   for(let j=0;j<3;j++){
    const turn=angle+(j-1)*(.35+.30*random()),r=tree.spread*(.64+random()*.36);
    const tip=base.clone().add(new THREE.Vector3(Math.cos(turn)*r,tree.height*(.60+random()*.35),Math.sin(turn)*r));
    branch(elbow,tip,.14,.027);
    for(const side of [-1,1]){
     const start=elbow.clone().lerp(tip,.53+random()*.19);
     const fan=new THREE.Vector3(-Math.sin(turn)*side,.27,Math.cos(turn)*side);
     const bud=tip.clone().addScaledVector(fan,.75+random()*1.14);bud.y-=random()*.64;
     branch(start,bud,.055,.009);
    }
    const center=tip.clone().add(new THREE.Vector3(0,.4,0));
    quaternion.setFromAxisAngle(up,random()*Math.PI*2);
    // Cluster size follows the crown, so the smaller frontage trees keep gaps.
    const crownScale=tree.spread/6;
    matrix.compose(center,quaternion,new THREE.Vector3((2.8+random())*crownScale,(1.55+random()*1.12)*Math.min(1.25,crownScale),(2.6+random())*crownScale));
    crownMatrices.push(matrix.clone());crownColors.push(new THREE.Color().setHSL(.25+(random()-.5)*.035,.15,.78+random()*.15));
   }
  }
  // Six irregular inner clusters add crown depth around the main forks.
  for(let i=0;i<6;i++){
   const angle=i*Math.PI/3+random()*.6,reach=tree.spread*(.2+random()*.22);
   const center=base.clone().add(new THREE.Vector3(Math.cos(angle)*reach,tree.height*(.77+random()*.18),Math.sin(angle)*reach));
   quaternion.setFromAxisAngle(up,random()*Math.PI*2);
   const width=tree.spread*(.42+random()*.1);
   matrix.compose(center,quaternion,new THREE.Vector3(width,2.2+random()*.9,width*(.8+random()*.25)));
   crownMatrices.push(matrix.clone());crownColors.push(new THREE.Color().setHSL(.24+random()*.035,.15,.76+random()*.14));
  }
 }
 // Tapered branches share one material and are merged into one draw batch.
 const geometries=[];
 for(const {a,b,r0,r1} of segments){
  const control=a.clone().lerp(b,.42);control.y=a.y+(b.y-a.y)*.57;
  const curve=new THREE.CatmullRomCurve3([a,control,b]),rings=r0<.08?4:8,sides=r0<.08?5:10,geometry=new THREE.TubeGeometry(curve,rings,1,sides,false);
  const position=geometry.getAttribute('position'),point=new THREE.Vector3();
  for(let ring=0;ring<=rings;ring++){
   const t=ring/rings,center=curve.getPointAt(t),radius=r0+(r1-r0)*t;
   for(let j=0;j<=sides;j++){const index=ring*(sides+1)+j;point.fromBufferAttribute(position,index).sub(center).multiplyScalar(radius).add(center);position.setXYZ(index,point.x,point.y,point.z);geometry.attributes.uv.setXY(index,j/sides*2*Math.PI*r0,t*curve.getLength());}
  }
  geometry.computeVertexNormals();geometries.push(geometry);
 }
 // Merge directly to keep the branch library independent of the UI/runtime.
 const attributes={position:[],normal:[],uv:[]};
 for(const geometry of geometries){const expanded=geometry.toNonIndexed();for(const name of Object.keys(attributes))attributes[name].push(...expanded.getAttribute(name).array);expanded.dispose();geometry.dispose();}
 const branches=new THREE.BufferGeometry();for(const [name,values] of Object.entries(attributes))branches.setAttribute(name,new THREE.Float32BufferAttribute(values,name==='uv'?2:3));branches.computeBoundingSphere();
 const wood=new THREE.Mesh(branches,bark);wood.name='Entrance trees / tapered branching';group.add(wood);
 group.add(...foliageLevels);root.add(group);
 const levels=new Int8Array(entranceTrees.length).fill(-1);
 group.update=(camera,quality='high')=>{
  let changed=false;
  entranceTrees.forEach((tree,i)=>{
   const distance=Math.hypot(camera.position.x-tree.x,camera.position.y-tree.height*.7,camera.position.z-tree.z);
   const next=quality==='low'?1:distance<(levels[i]===0?42:34)?0:1;
   if(levels[i]!==next){levels[i]=next;changed=true;}
  });
  if(!changed)return false;
  for(let lod=0;lod<2;lod++){
   const batch=foliageLevels[lod];let count=0;
   for(let tree=0;tree<levels.length;tree++)if(levels[tree]===lod)for(let cluster=0;cluster<clustersPerTree;cluster++){
    const i=tree*clustersPerTree+cluster;batch.setMatrixAt(count,crownMatrices[i]);batch.setColorAt(count++,crownColors[i]);
   }
   batch.count=count;batch.instanceMatrix.needsUpdate=true;if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
   if(count){batch.computeBoundingSphere();batch.computeBoundingBox();}
  }
  return true;
 };
 group.update({position:new THREE.Vector3(230,230,-330)});return group;
}
