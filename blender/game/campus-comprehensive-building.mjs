import {addComprehensiveSolar} from './campus-solar-roof.mjs';
import {addCourtyardCanopy} from './campus-courtyard-canopy.mjs';
import * as THREE from 'three';
import {comprehensiveStudy as study,comprehensiveFacade as facade,comprehensiveBalconies as balconies} from '../../data/comprehensive-building-study.mjs';
import {subtractGeometryBox} from './geometry-cutout.mjs';

/** Illustrative concrete joints/aggregate, not a photographed paving layout. */
function courtyardPavingTexture(){
 const pixels=new Uint8Array(128*128*4);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const joint=x%32===0||y%32===0,grain=((Math.imul(x+7,73856093)^Math.imul(y+11,19349663))>>>0)%9;
  const value=joint?205:241+grain;pixels.set([value,value,value,255],(y*128+x)*4);
 }
 const texture=new THREE.DataTexture(pixels,128,128);texture.name='Courtyard / original concrete paving finish';texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(.5,.5);texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;texture.anisotropy=8;texture.needsUpdate=true;return texture;
}

/** Remove obsolete geometry only within the documented replacement study region. */
export function removeOldComprehensiveCluster(root){
 const b=study.replacementBounds,cut=new THREE.Box3(new THREE.Vector3(b.minX,.56,b.minZ),new THREE.Vector3(b.maxX,28,b.maxZ));
 root.updateMatrixWorld(true);let changed=0;
 const retired=new Set();
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh)return;
  o.geometry.computeBoundingBox();
  const bounds=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
  if(!bounds.intersectsBox(cut))return;
  const geometry=subtractGeometryBox(o.geometry,o.matrixWorld,cut);
  if(geometry){retired.add(o.geometry);o.geometry=geometry;changed++;}
 });
 // Imported meshes can share geometry; dispose only when no live mesh retains it.
 const retained=new Set();root.traverse(o=>{if(o.isMesh)retained.add(o.geometry);});
 for(const g of retired)if(!retained.has(g))g.dispose();
 return changed;
}

/** Five-storey exterior and open court. Interior layouts are not reconstructed. */
export function addComprehensiveBuilding(root){
 const group=new THREE.Group();group.name='Comprehensive building / approximate 2022 exterior';
 const white=new THREE.MeshStandardMaterial({name:'Photo study / comprehensive plaster',color:'#e8e7de',roughness:.84});
 const grey=new THREE.MeshStandardMaterial({color:'#7b8384',roughness:.82});
 const yellow=new THREE.MeshStandardMaterial({color:'#d5ae38',roughness:.78});
 const glazing=new THREE.MeshStandardMaterial({name:'Photo study / comprehensive glazing',color:'#314b58',roughness:.3,metalness:.18,envMapIntensity:.45});
 const courtGlazing=glazing.clone();courtGlazing.name='Photo study / courtyard sky-tinted glazing';courtGlazing.color.set('#50778b');courtGlazing.roughness=.28;courtGlazing.envMapIntensity=.8;
 const windowSteel=new THREE.MeshStandardMaterial({color:'#637780',roughness:.65,metalness:.12});
 const concrete=new THREE.MeshStandardMaterial({name:'Comprehensive roof concrete',color:'#b6b6a9',roughness:.96});
 // Closed polygons are clipped before extrusion so the roof step has capped ends.
 const cutPoint=(a,b)=>{const t=(study.upperMaxX-a[0])/(b[0]-a[0]);return [study.upperMaxX,a[1]+(b[1]-a[1])*t];};
 function clipPolygon(points){
  const result=[];
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length],insideA=a[0]<=study.upperMaxX,insideB=b[0]<=study.upperMaxX;
   if(insideA)result.push(a);
   if(insideA!==insideB)result.push(cutPoint(a,b));
  }
  return result;
 }
 function segment(points,edge,floor){
  let a=points[edge],b=points[(edge+1)%points.length];
  if(floor>=study.lowerFloors){
   if(a[0]>study.upperMaxX&&b[0]>study.upperMaxX)return null;
   if(a[0]>study.upperMaxX)a=cutPoint(a,b);
   else if(b[0]>study.upperMaxX)b=cutPoint(a,b);
  }
  return [a,b];
 }
 const southA=study.outline[facade.edge],southB=study.outline[(facade.edge+1)%study.outline.length];
 const southDx=southB[0]-southA[0],southDz=southB[1]-southA[1],southLength=Math.hypot(southDx,southDz);
 function southPoint(t,inset=0){return [southA[0]+southDx*t-southDz/southLength*inset,southA[1]+southDz*t+southDx/southLength*inset];}
 const balconyOutline=study.outline.flatMap((p,i)=>i===facade.edge?[p,southPoint(balconies.start),southPoint(balconies.start,balconies.depth),southPoint(balconies.end,balconies.depth),southPoint(balconies.end)]:[p]);
 function ring(y,depth,material,court=study.courtyard,upper=false,outer=study.outline){
  const shapes=[];
  if(upper){
   // Four non-overlapping wing strips keep the courtyard notch open at the step.
   for(let i=0;i<study.outline.length;i++){
    const j=(i+1)%study.outline.length,points=clipPolygon([study.outline[i],study.outline[j],court[j],court[i]]);
    if(points.length>=3)shapes.push(new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z))));
   }
  }else{
   const shape=new THREE.Shape(outer.map(([x,z])=>new THREE.Vector2(x,-z)));
   shape.holes.push(new THREE.Path(court.map(([x,z])=>new THREE.Vector2(x,-z)).reverse()));shapes.push(shape);
  }
  const geometry=new THREE.ExtrudeGeometry(shapes,{depth,bevelEnabled:false});geometry.rotateX(-Math.PI/2);geometry.translate(0,y,0);
  const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;
 }
 const batches=new Map();
 function box(key,material,size,x,y,z,angle=0){
  if(!batches.has(key))batches.set(key,{material,size,transforms:[]});
  const matrix=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle),new THREE.Vector3(1,1,1));
  batches.get(key).transforms.push(matrix);
 }
 // Floor slabs, pale masonry and deeply coloured glazing form a restrained grid.
 for(let floor=0;floor<study.floors;floor++){
  const y=study.base+floor*study.floorHeight;
  const outer=balconies.floors.includes(floor)?balconyOutline:study.outline;
  ring(y+.23,.72,white,study.courtyard,floor>=study.lowerFloors,outer); // Start above the slab: avoid coincident vertical faces.
  ring(y+.95,study.floorHeight-.95,white,study.galleryBack,floor>=study.lowerFloors,outer);
 }
 for(let floor=0;floor<=study.floors;floor++)ring(study.base+floor*study.floorHeight,.23,concrete,study.courtyard,floor>study.lowerFloors);
 for(let edge=0;edge<study.outline.length;edge++){
  for(let floor=0;floor<study.floors;floor++){
  const ends=segment(study.outline,edge,floor);if(!ends)continue;
  const [a,b]=ends;
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length;
  // Polygon is clockwise in the ground plane: exterior normal is right of edge.
  const nx=uz,nz=-ux,angle=-Math.atan2(dz,dx),bays=Math.max(1,Math.round(length/5.5)),step=length/bays;
   const y=study.base+floor*study.floorHeight;
   const hasBalcony=edge===facade.edge&&balconies.floors.includes(floor);
   const bandSpans=hasBalcony?[[0,balconies.start],[balconies.end,1]]:[[0,1]];
   for(const [start,end] of bandSpans){const mid=(start+end)/2;box(`band-${edge}-${floor>=study.lowerFloors?'upper':'lower'}-${start}-${end}`,grey,[length*(end-start),.85,.14],a[0]+dx*mid+nx*.08,y+1,a[1]+dz*mid+nz*.08,angle);}
   for(let bay=0;bay<bays;bay++){
    const t=(bay+.5)/bays,x=a[0]+dx*t,z=a[1]+dz*t;
    if(hasBalcony&&(bay+1)/bays>balconies.start&&bay/bays<balconies.end)continue;
    box(`glass-${edge}-${floor>=study.lowerFloors?'upper':'lower'}`,glazing,[step-.65,2.15,.12],x+nx*.09,y+2.55,z+nz*.09,angle);
    box(`mullion-${edge}-${floor>=study.lowerFloors?'upper':'lower'}`,white,[.07,2.2,.18],x+nx*.18,y+2.55,z+nz*.18,angle);
    for(const offset of [-.25,.25])box(`fine-window-divisions-${edge}`,windowSteel,[.04,2.12,.17],x+ux*(step-.65)*offset+nx*.18,y+2.55,z+uz*(step-.65)*offset+nz*.18,angle);
    box(`window-transoms-${edge}-${floor>=study.lowerFloors?'upper':'lower'}`,windowSteel,[step-.65,.04,.17],x+nx*.18,y+3.10,z+nz*.18,angle);
    // Projected masonry surrounds put the glass behind a shadow-casting reveal.
    // Depths are interpretive; omit bays concealed by the upper charcoal panel.
    const concealed=edge===facade.edge&&y>=facade.darkBottom&&(56-x)/112>=facade.darkStart&&(56-x)/112<=facade.darkEnd;
    if(!concealed){
     const half=(step-.65)/2;
     for(const side of [-1,1])box(`window-jamb-${edge}-${floor>=study.lowerFloors?'upper':'lower'}`,white,[.20,2.55,.44],x+ux*side*half+nx*.22,y+2.55,z+uz*side*half+nz*.22,angle);
     for(const height of [1.375,3.725])box(`window-head-sill-${edge}-${floor>=study.lowerFloors?'upper':'lower'}`,white,[step-.45,.20,.50],x+nx*.25,y+height,z+nz*.25,angle);
    }
   }
  }
 }
 // Distinct photographed south-frontage composition, replacing generic stripes.
 {
  const a=study.outline[facade.edge],b=study.outline[(facade.edge+1)%study.outline.length];
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),nx=dz/length,nz=-dx/length,angle=-Math.atan2(dz,dx);
  const place=(key,material,size,t,y,offset=.32)=>box(key,material,size,a[0]+dx*t+nx*offset,y,a[1]+dz*t+nz*offset,angle);
  const balconyWidth=(balconies.end-balconies.start)*length,balconyMid=(balconies.start+balconies.end)/2;
  for(const floor of balconies.floors){
   const y=study.base+floor*study.floorHeight;
   place('western yellow balcony parapets',yellow,[balconyWidth,.82,.30],balconyMid,y+.68,.08);
   place('western balcony recessed glazing',glazing,[balconyWidth-.6,2.1,.12],balconyMid,y+2.5,-balconies.depth+.09);
   for(const t of [balconyMid-.015,balconyMid+.015])place('western balcony glazing mullions',white,[.08,2.16,.16],t,y+2.5,-balconies.depth+.16);
  }
  const width=(facade.yellowEnd-facade.yellowStart)*length,height=facade.yellowTop-facade.yellowBottom,mid=(facade.yellowStart+facade.yellowEnd)/2;
  for(const t of [facade.yellowStart,facade.yellowEnd])place('yellow frame uprights',yellow,[.65,height,.62],t,(facade.yellowBottom+facade.yellowTop)/2);
  for(const y of [facade.yellowBottom,facade.yellowTop])place('yellow frame crossbars',yellow,[width+.65,.70,.62],mid,y);
  const dark=new THREE.MeshStandardMaterial({color:'#4d5559',roughness:.82});
  place('upper charcoal frontage',dark,[(facade.darkEnd-facade.darkStart)*length,facade.darkTop-facade.darkBottom,.28],(facade.darkStart+facade.darkEnd)/2,(facade.darkBottom+facade.darkTop)/2,.38);
  const blue=new THREE.MeshStandardMaterial({color:'#326fa3',roughness:.8});
  place('lower blue accent',blue,[.6,7.3,.3],facade.blueAt,8.15,.35);
 }
 // Court paving covers obsolete ground markings without altering source terrain.
 const courtShape=new THREE.Shape(study.courtyard.map(([x,z])=>new THREE.Vector2(x,-z)));
 const courtGeometry=new THREE.ExtrudeGeometry(courtShape,{depth:.12,bevelEnabled:false});courtGeometry.rotateX(-Math.PI/2);courtGeometry.translate(0,.48,0);
 const pavingMap=courtyardPavingTexture(),pavingMaterial=new THREE.MeshStandardMaterial({name:'Photo study / courtyard concrete paving',color:'#c5c4b7',map:pavingMap,bumpMap:pavingMap,bumpScale:.004,roughness:.97});
 const courtFloor=new THREE.Mesh(courtGeometry,pavingMaterial);courtFloor.receiveShadow=true;courtFloor.name='courtyard paving';group.add(courtFloor);
 for(let edge=0;edge<study.galleryBack.length;edge++)for(let floor=0;floor<study.floors;floor++){
  const ends=segment(study.galleryBack,edge,floor);if(!ends)continue;
  const [a,b]=ends,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),angle=-Math.atan2(dz,dx),nx=-dz/length,nz=dx/length;
  const bays=Math.max(1,Math.round(length/6));
  for(let i=0;i<bays;i++){
   const t=(i+.5)/bays,x=a[0]+dx*t+nx*.08,z=a[1]+dz*t+nz*.08,y=study.base+floor*study.floorHeight+2.35;
   const windowWidth=length/bays-.8;
   box(`court-glass-${edge}-${floor>=study.lowerFloors?'upper':'lower'}`,courtGlazing,[windowWidth,1.7,.10],x,y,z,angle);
   box(`court-mullion-${edge}`,white,[.07,1.74,.16],x+nx*.06,y,z+nz*.06,angle);
   for(const offset of [-.25,.25])box(`court-window-divisions-${edge}`,windowSteel,[.04,1.68,.16],x+dx/length*windowWidth*offset+nx*.06,y,z+dz/length*windowWidth*offset+nz*.06,angle);
   box(`court-window-transoms-${edge}-${floor>=study.lowerFloors?'upper':'lower'}`,windowSteel,[windowWidth,.04,.16],x+nx*.06,y+.43,z+nz*.06,angle);
  }
 }
 // Courtyard gallery rails and recesses are visible from above; upper access stays closed.
 for(let edge=0;edge<study.courtyard.length;edge++){
  for(let floor=0;floor<study.floors;floor++){
   const ends=segment(study.courtyard,edge,floor);if(!ends)continue;
   const [a,b]=ends,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),angle=-Math.atan2(dz,dx);
   const y=study.base+floor*study.floorHeight;
   box(`court-rail-${edge}-${floor>=study.lowerFloors?'upper':'lower'}`,grey,[length,.16,.20],(a[0]+b[0])/2,y+.98,(a[1]+b[1])/2,angle);
   if(floor>0){
    for(const height of [1.17,1.36])box(`court-fine-rail-${edge}-${floor>=study.lowerFloors?'upper':'lower'}`,windowSteel,[length,.045,.065],(a[0]+b[0])/2,y+height,(a[1]+b[1])/2,angle);
    const uprights=Math.ceil(length/1.4);
    for(let i=0;i<=uprights;i++)box('court-rail-uprights',windowSteel,[.035,.48,.035],a[0]+dx*i/uprights,y+1.12,a[1]+dz*i/uprights);
   }
   const bays=Math.max(1,Math.round(length/6));
   for(let i=0;i<bays;i++){
    const t=i/bays;
    box('court-columns',white,[.28,3.77,.28],a[0]+dx*t,y+2.115,a[1]+dz*t);
   }
  }
 }
 for(const [name,b] of batches){const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(...b.size),b.material,b.transforms.length);b.transforms.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);}
 addCourtyardCanopy(group);addComprehensiveSolar(group);root.add(group);return group;
}


/** Use reflections of this courtyard's galleries and roof in its sheltered windows. */
export function installCourtReflection(group,panorama){
 panorama.mapping=THREE.EquirectangularReflectionMapping;
 panorama.colorSpace=THREE.SRGBColorSpace;
 const glass=group.children.find(mesh=>mesh.name.startsWith('court-glass-')).material;
 glass.envMap=panorama;
 glass.color.set('#677570');glass.roughness=.085;glass.metalness=.46;
 glass.envMapIntensity=2.2;glass.needsUpdate=true;
}
