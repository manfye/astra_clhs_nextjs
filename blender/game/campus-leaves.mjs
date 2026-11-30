import * as THREE from 'three';

/** Original compound-leaf cutout. Each leaflet carries a pale midrib and a shaded flank. */
export function createLeafSprayMap(){
 const width=96,height=160,pixels=new Uint8Array(width*height*4);
 const leaves=[];
 for(let row=0;row<8;row++){
  const base=.045+row*.105;
  for(const side of [-1,1]){
   const s=side<0?base:base+.023;
   const reach=(.075+.37*Math.sin((s+.045)*Math.PI))*(1+.065*Math.sin(row*5+side));
   leaves.push({x:.5,y:s,dx:side*reach,dy:.118+.06*Math.sin(row*2+side),
    width:.039+.033*Math.sin(s*Math.PI),light:.88+.085*Math.cos(row*2.4+side)});
  }
 }
 leaves.push({x:.50,y:.80,dx:.012,dy:.19,width:.075,light:.98});
 for(let iy=0;iy<height;iy++)for(let ix=0;ix<width;ix++){
  const x=(ix+.5)/width,y=(iy+.5)/height;
  let tone=.9,cover=Math.abs(x-.5)<.009&&y>.025&&y<.97?1:0;
  for(const leaf of leaves){
   const length=Math.hypot(leaf.dx,leaf.dy),px=x-leaf.x,py=y-leaf.y;
   const t=(px*leaf.dx+py*leaf.dy)/(length*length);
   if(t<=0||t>=1)continue;
   const across=(py*leaf.dx-px*leaf.dy)/length;
   const edge=leaf.width*Math.sin(t*Math.PI)**.83;
   const occupancy=THREE.MathUtils.clamp((edge-Math.abs(across))*width+.5,0,1);
   if(occupancy<=0)continue;
   cover=Math.max(cover,occupancy);
   tone=leaf.light+(across>0?.045:-.055)+.075*Math.exp(-Math.abs(across)*420);
  }
  const value=Math.round(THREE.MathUtils.clamp(tone,0,1)*255);
  pixels.set([value,Math.min(255,value+4),value-7,Math.round(cover*255)],(iy*width+ix)*4);
 }
 const t=new THREE.DataTexture(pixels,width,height);
 t.name='Compound leaflets and midribs';t.colorSpace=THREE.SRGBColorSpace;
 t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
 t.anisotropy=4;t.needsUpdate=true;return t;
}

/** Approximate broadleaf foliage, not a species identification or surveyed canopy. */
export function createCanopyLeaves(lod){
 const count=lod===0?2400:lod===1?960:lod===2?320:128,positions=[],colors=[],indices=[],uv=[];
 let seed=80926;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const tones=[[.075,.16,.026],[.115,.215,.042],[.18,.29,.065],[.23,.34,.085]];
 const up=new THREE.Vector3(0,1,0),direction=new THREE.Vector3(),across=new THREE.Vector3();
 // Persistent branch-end sprays give the silhouette air gaps at every detail level.
 const sprays=Array.from({length:23},(_,i)=>{
  const a=i*2.39996+.40*random(),h=2*(i+.5)/23-1;
  const reach=(.54+.18*random())*Math.sqrt(1-h*h);
  return {x:Math.cos(a)*reach,y:h*.66,z:Math.sin(a)*reach,angle:a,shade:random()};
 });
 for(let i=0;i<count;i++){
  const spray=sprays[i%sprays.length],azimuth=random()*Math.PI*2,vertical=random()*2-1;
  const radius=Math.cbrt(random()),horizontal=Math.sqrt(1-vertical*vertical)*radius;
  const center=new THREE.Vector3(spray.x+.32*horizontal*Math.cos(azimuth),
   spray.y+vertical*radius*.255,spray.z+.32*horizontal*Math.sin(azimuth));
  const angle=spray.angle+(random()-.5)*2.7;
  direction.set(Math.cos(angle),(random()-.5)*1.2,Math.sin(angle)).normalize();
  // Roll leaves around their midrib so a crown has surface area from eye level.
  across.crossVectors(direction,up).normalize().applyAxisAngle(direction,(random()-.5)*2.5);
  // Fewer, broader sprays conserve projected cover as clusters switch LOD.
  const length=(.045+random()*.042)*Math.sqrt(2400/count),width=length*(.39+random()*.15);
  const exposure=THREE.MathUtils.clamp(.27+center.y*.45+spray.shade*.23+random()*.27,0,.999);
  const tone=tones[Math.floor(exposure*tones.length)],start=positions.length/3;
  // Darker sheltered foliage gives the mass depth under bright hemisphere fill.
  const shelter=.70+.30*THREE.MathUtils.clamp(.45+center.y*.6+radius*.25,0,1);
  const shaded=tone.map(channel=>channel*shelter);
  if(lod>0){
   // Resolve the enlarged low-detail leaf into a terminal leaflet and a pair
   // of lateral leaflets. Each spray keeps the original six-triangle budget.
   for(const side of [-1,0,1]){
    const tip=center.clone().addScaledVector(direction,length*(side===0?1.12:.49))
     .addScaledVector(across,side*width*1.45);
    tip.y-=length*(side===0?.08:.23);
    const stem=center.clone().addScaledVector(direction,-length*(side===0?.25:.80));
    const mid=stem.clone().lerp(tip,.52);
    const lateral=tip.clone().sub(stem).cross(up).normalize()
     .applyAxisAngle(direction,side*.43).multiplyScalar(width*(side===0?.68:.64));
    const index=positions.length/3;
    for(const point of [stem,mid.clone().add(lateral),tip,mid.clone().sub(lateral)]){
     positions.push(point.x,point.y,point.z);colors.push(...shaded);
    }
    uv.push(.5,0,0,.5,.5,1,1,.5);
    indices.push(index,index+1,index+2,index,index+2,index+3);
   }
   continue;
  }
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4,x=Math.cos(a),y=Math.sin(a);
   const p=center.clone().addScaledVector(direction,x*length).addScaledVector(across,y*width);
   // Drooping tips make highlights vary without the former sharp central ridge.
   uv.push(.5+.5*y,.5+.5*x);
   p.y-=x*x*length*.18+Math.abs(y)*width*.16;
   positions.push(p.x,p.y,p.z);colors.push(...shaded);
  }
  for(let j=1;j<7;j++)indices.push(start,start+j,start+j+1);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
 return geometry;
}
