import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {libraryStudy as layout} from '../../data/library-study.mjs';
/** Freestanding library study; not a measured room inside the campus shell. */
export function makeLibraryStudy(){
 const root=new THREE.Group();root.name='Library / approximate photo study';
 const mat=(color,roughness=.8)=>new THREE.MeshStandardMaterial({color,roughness});
 const white=mat('#e6e4da'),blue=mat('#8dbcc8'),yellow=mat('#e0c96f'),wood=mat('#b7986c'),black=mat('#24282b'),steel=mat('#d1d3cb'),glass=mat('#263e40',.28),screen=mat('#385965',.4);
 // Original woven mesh mask: thin threads, with mipmaps to avoid distant shimmer.
 const weavePixels=new Uint8Array(64*64*4);
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const thread=x%8<2||y%8<2,value=thread?190:35;
  weavePixels.set([value,value,value,255],(y*64+x)*4);
 }
 const weave=new THREE.DataTexture(weavePixels,64,64);weave.wrapS=weave.wrapT=THREE.RepeatWrapping;weave.repeat.set(5,4);
 weave.generateMipmaps=true;weave.minFilter=THREE.LinearMipmapLinearFilter;weave.magFilter=THREE.LinearFilter;weave.needsUpdate=true;
 const meshBack=new THREE.MeshStandardMaterial({color:'#22272a',roughness:1,alphaMap:weave,transparent:true,depthWrite:false,side:THREE.DoubleSide});
 const batches=new Map();
 function box(name,material,size,x,y,z,angle=0,scale=[1,1,1]){
  if(!batches.has(name))batches.set(name,{material,size,matrices:[]});
  batches.get(name).matrices.push(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle),new THREE.Vector3(...scale)));
 }
 // Warm plank flooring with restrained grain, generated rather than copied from a photo.
 const pixels=new Uint8Array(512*512*4);let seed=731;
 for(let z=0;z<512;z++)for(let x=0;x<512;x++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const plank=Math.floor(x/32),joint=x%32<1||((z+(plank%3)*63)%192<1),v=joint?-20:5*Math.sin(plank*7)+3*Math.sin(z*.14+plank)+((seed>>>29)-3);
  pixels.set([181+v,171+v,151+v,255],(z*512+x)*4);
 }
 const floorTexture=new THREE.DataTexture(pixels,512,512);floorTexture.colorSpace=THREE.SRGBColorSpace;floorTexture.generateMipmaps=true;floorTexture.minFilter=THREE.LinearMipmapLinearFilter;floorTexture.anisotropy=8;floorTexture.wrapS=floorTexture.wrapT=THREE.RepeatWrapping;floorTexture.repeat.set(5,5);floorTexture.needsUpdate=true;
 box('plank floor',new THREE.MeshStandardMaterial({map:floorTexture,roughness:.78}),[12,.12,22],0,-.06,0);
 box('ceiling',white,[12,.12,22],0,3.56,0);box('yellow ceiling strip',yellow,[7.5,.10,22],-1.65,3.46,0);
 box('rear wall',white,[12,3.5,.15],0,1.75,-11);
 // Left glazed partition and pale blue supports; right side admits daylight.
 for(const z of [-1,3,7]){
  box('left glazed partition',glass,[.08,2.5,3.65],-5.9,1.65,z);
  for(const y of [.4,.75,1.05,2.95])box('partition horizontal frames',black,[.12,.035,3.7],-5.84,y,z);
  box('partition mullions',black,[.13,2.6,.055],-5.83,1.65,z);
 }
 for(const z of layout.columnZ)for(const x of [-5.65,2.8])box('blue columns',blue,[.48,3.5,.48],x,1.75,z);
 for(let z=-10;z<=10;z+=2){
  box('right window mullions',black,[.08,2.3,.06],5.94,2,z);
  box('right window sills',white,[.35,.10,1.96],5.87,.8,z+.98);
 }
 box('right low wall',white,[.15,.8,22],6,.4,0);box('right window head',white,[.20,.55,22],6,3.23,0);
 // Long reading tables and black armchairs echo the photographed foreground.
 function chair(x,z,angle=0,colour=black,prefix='reading'){
  const place=(name,size,dx,y,dz,material=colour)=>box(prefix+' '+name,material,size,x+dx*Math.cos(angle)+dz*Math.sin(angle),y,z-dx*Math.sin(angle)+dz*Math.cos(angle),angle);
  place('seat',[.48,.07,.48],0,.46,0);
  if(prefix==='reading'){
   place('mesh back',[.425,.32,.012],0,.75,.22,meshBack);
   for(const side of [-1,1])place('back side frame',[.027,.39,.04],side*.23,.75,.22);
   for(const y of [.56,.94])place('back cross frame',[.48,.028,.045],0,y,.22);
  }else place('back',[.48,.43,.035],0,.75,.22);
  for(const side of [-1,1]){place('arm',[.035,.035,.44],side*.27,.68,.02);place('arm upright',[.03,.24,.03],side*.27,.56,.14);for(const dz of [-.17,.19])place('legs',[.035,.45,.035],side*.20,.225,dz,black);}
 }
 for(const z of layout.tableZ){
  box('reading table tops',wood,[6.9,.065,.95],-1.4,.77,z);
  for(const x of [-4.55,-1.4,1.75])for(const dz of [-.35,.35])box('reading table legs',steel,[.055,.74,.055],x,.37,z+dz);
  for(let x=-4.25;x<=1.5;x+=1.1){chair(x,z+.86);chair(x,z-.86,Math.PI);}
 }
 // Rear shelving: open cubbies, muted book spines, and a continuous lower plinth.
 box('shelf back',wood,[8.6,2.7,.08],-1.25,1.35,-10.83);
 for(let x=-5.55;x<=3.1;x+=1.075)box('shelf uprights',wood,[.055,2.7,.38],x,1.35,-10.62);
 for(let y=.15;y<=2.7;y+=.5)box('shelf boards',wood,[8.6,.055,.38],-1.25,y,-10.62);
 const bookColours=['#817c69','#8b5350','#526b70','#b1a488','#657053'].map(c=>mat(c));
 // Book heights and widths vary within shared batches; contents are illustrative.
 function book(index,x,y,z,angle=0){
  const height=.24+(index%5)*.025,width=.055+(index%3)*.013;
  box('book '+index%5,bookColours[index%5],[.10,.31,.22],x,y+height/2,z,angle,[width/.10,height/.31,1]);
 }
 for(let row=0;row<5;row++)for(let bay=0;bay<8;bay++)for(let n=0;n<8;n++){
  book(row*64+bay*8+n,-5.47+bay*1.075+n*.103,.1775+row*.5,-10.59);
 }
 // Photo shows timber shelves replacing the glazing toward the far-left end.
 for(const [start,end] of layout.leftShelfRuns){
  const length=end-start,centre=(start+end)/2;
  box('left shelf back '+start,wood,[.07,2.7,length],-5.91,1.35,centre);
  for(let y=.15;y<=2.7;y+=.5)box('left shelf boards '+start,wood,[.38,.055,length],-5.75,y,centre);
  const bays=Math.ceil(length/1.05),span=length/bays;
  for(let bay=0;bay<=bays;bay++)box('left shelf uprights',wood,[.38,2.7,.045],-5.75,1.35,start+bay*span);
  for(let row=0;row<5;row++)for(let bay=0;bay<bays;bay++)for(let n=0;n<7;n++){
   book(17+row*49+bay*7+n,-5.69,.1775+row*.5,start+bay*span+.10+n*.095,Math.PI/2);
  }
 }
 // Window-side computer counter and blue chairs visible at the right of the photo.
 box('computer counter',wood,[1.05,.055,19],4.85,.77,-.5);
 for(const z of layout.computerZ){
  box('computer screens',screen,[.035,.42,.63],5.13,1.15,z);
  box('monitor stands',black,[.055,.18,.07],5.13,.88,z);box('monitor feet',black,[.3,.035,.32],5.13,.81,z);
  box('keyboard',black,[.25,.025,.46],4.62,.81,z);chair(3.85,z,-Math.PI/2,blue,'computer');
 }
 // Recessed downlights and cassette air conditioning, without animated lighting.
 const lightMat=new THREE.MeshStandardMaterial({color:'#fff3d4',emissive:'#fff1cd',emissiveIntensity:1.2});
 const downlights=new THREE.InstancedMesh(new THREE.CylinderGeometry(.09,.09,.025,12),lightMat,28),lampMatrix=new THREE.Matrix4();
 let lampIndex=0;
 for(const x of [-4.5,-.5,2,5])for(let z=-9;z<=9;z+=3)downlights.setMatrixAt(lampIndex++,lampMatrix.makeTranslation(x,3.395,z));
 downlights.name='Library / recessed downlights';downlights.instanceMatrix.needsUpdate=true;downlights.computeBoundingSphere();root.add(downlights);
 for(const z of [6,-2,-9]){
  box('AC cassette',white,[1.1,.08,1.1],-1.65,3.34,z);box('AC grille',steel,[.78,.025,.78],-1.65,3.285,z);
  for(let dx=-.3;dx<=.3;dx+=.1)box('AC grille slats',black,[.018,.012,.7],-1.65+dx,3.267,z);
 }
 for(const [name,b] of batches){const mesh=new THREE.InstancedMesh(/ (seat|back)$/.test(name)?new RoundedBoxGeometry(...b.size,3,.015):new THREE.BoxGeometry(...b.size),b.material,b.matrices.length);b.matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);}
 return root;
}
