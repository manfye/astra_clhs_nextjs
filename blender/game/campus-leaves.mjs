import * as THREE from 'three';

/** Original branchlet atlas. Four outlines share one material and mip chain. */
export function createLeafSprayMap(){
 const w=176,h=224,width=2*w,height=2*h,pixels=new Uint8Array(width*height*4);
 // Light-coloured transparent margins avoid black fringes in filtered mipmaps.
 for(let i=0;i<pixels.length;i+=4)pixels.set([208,215,177,0],i);
 for(let tile=0;tile<4;tile++){
  const ox=tile%2*w,oy=Math.floor(tile/2)*h;
  let state=1277+tile*53;
  const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  function paint(x,y,alpha,r,g,b){
   if(x<1||x>=w-1||y<1||y>=h-1||alpha<=0)return;
   const i=4*((oy+y)*width+ox+x),old=pixels[i+3]/255,cover=alpha+old*(1-alpha);
   const mix=alpha/cover;
   for(const [j,value] of [r,g,b].entries())pixels[i+j]=Math.min(255,Math.round(pixels[i+j]+(value-pixels[i+j])*mix));
   pixels[i+3]=Math.round(255*cover);
  }
  function stroke(x,y,tx,ty,r,ink,blade=false){
   const dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy),rim=r+1,skew=blade?(rand()-.5)*r*.55:0;
   for(let j=Math.max(1,Math.floor(Math.min(y,ty)-rim));j<=Math.min(h-2,Math.ceil(Math.max(y,ty)+rim));j++){
    for(let i=Math.max(1,Math.floor(Math.min(x,tx)-rim));i<=Math.min(w-2,Math.ceil(Math.max(x,tx)+rim));i++){
     const t=((i+.5-x)*dx+(j+.5-y)*dy)/(len*len);if(t<=0||t>=1)continue;
     const side=((j+.5-y)*dx-(i+.5-x)*dy)/len-skew*Math.sin(Math.PI*t);
     const breadth=blade?r*Math.sin(Math.PI*t)**.73*(1.16-.28*t):r*(1-.52*t);
     const a=THREE.MathUtils.clamp(breadth-Math.abs(side)+.5,0,1);if(!a)continue;
     const vein=blade?Math.max(0,1-Math.abs(side)/.72):0;
     const relief=blade?(side>0?.99:.90)+vein*.12+t*.045:1;
     paint(i,j,a,ink[0]*relief,ink[1]*relief,ink[2]*relief);
    }
   }
  }
  const sway=(tile%2?1:-1)*(10+rand()*9);
  const main=t=>[w*.50+sway*t*t+4*Math.sin(t*3),h*(.045+.89*t)];
  const stem=[160,147,106];
  for(let k=0;k<12;k++)stroke(...main(k/12),...main((k+1)/12),1.6-k*.09,stem);
  for(let k=0;k<5;k++)for(const sign of [-1,1]){
   if((tile+k)%7===3&&sign===1)continue;
   const t=.08+.162*k+(sign===1?.038:0),[x,y]=main(t);
   const reach=(.31+.09*Math.sin(t*Math.PI))*(1-.52*t)*(1+.18*(rand()-.5))*w;
   const rise=(.10+.085*rand())*h;
   const twig=q=>[x+sign*reach*q,y+rise*(q+.25*Math.sin(Math.PI*q))];
   for(let j=0;j<5;j++)stroke(...twig(j/5),...twig((j+1)/5),.92-j*.09,stem);
   for(let j=0;j<5;j++)for(const flank of [-1,1]){
    const q=.13+j*.153+.03*flank,[bx,by]=twig(q),len=(11+8*rand())*(1-.23*q);
    const ang=Math.atan2(rise,sign*reach)+flank*(.70+.42*rand());
    const tone=.83+.16*rand();
    stroke(bx,by,bx+Math.cos(ang)*len,by+Math.sin(ang)*len,(2.9+rand()*1.7)*(1-.15*q),
     [231*tone,244*tone,(197+rand()*23)*tone],true);
   }
   const [ex,ey]=twig(.88),[fx,fy]=twig(1.04);
   stroke(ex,ey,fx,fy,3.1,[219,232,196],true);
  }
  stroke(...main(.91),...main(1.03),3.5,[227,236,194],true);
 }
 const tex=new THREE.DataTexture(pixels,width,height);
 tex.name='Branchlet atlas / four compound sprays';tex.colorSpace=THREE.SRGBColorSpace;
 tex.generateMipmaps=true;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;
 tex.anisotropy=4;tex.needsUpdate=true;return tex;
}

/** Curved sprays follow arching branch tips; close sprays retain three curved sections; smaller sprays use two.
 * Level 4 is a loose shell for phones, meant to be drawn around a solid core. */
export function createCanopyLeaves(lod,gltfUvs=false){
 const count=[2400,960,320,128,112][lod],positions=[],colors=[],indices=[],uv=[],normals=[];
 const sections=lod===0?3:2;
 let seed=80926;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const up=new THREE.Vector3(0,1,0),direction=new THREE.Vector3(),across=new THREE.Vector3();
 const tips=Array.from({length:21},(_,i)=>{
  const a=i*2.39996+.52*random(),h=2*(i+.5)/21-1,r=(.50+.19*random())*Math.sqrt(1-h*h);
  return {x:Math.cos(a)*r,y:h*.67,z:Math.sin(a)*r,angle:a,tone:random()};
 });
 const point=new THREE.Vector3(),normal=new THREE.Vector3();
 for(let i=0;i<count;i++){
  const tip=tips[i%tips.length],angle=tip.angle+(random()-.5)*2.65;
  const end=random(),cross=(random()-.5)*.30;
  const center=new THREE.Vector3(tip.x+Math.cos(angle)*.25*end-Math.sin(angle)*cross,
   tip.y+.19*Math.sin(end*Math.PI)-.13*end+(random()-.5)*.30,
   tip.z+Math.sin(angle)*.25*end+Math.cos(angle)*cross).multiplyScalar(.96);
  direction.set(Math.cos(angle),(random()-.55)*.99,Math.sin(angle)).normalize();
  across.crossVectors(direction,up).normalize().applyAxisAngle(direction,(random()-.5)*1.90);
  const stretch=(2400/count)**.43;
  const length=(.13+.082*random())*stretch,width=length*(.27+.12*random());
  const exposure=THREE.MathUtils.clamp(.35+center.y*.42+end*.20+tip.tone*.15,0,1);
  const tint=random(),young=random()<.09;
  const rgb=[.080+.235*exposure**1.7+.051*tint+(young?.065:0),
   .135+.267*exposure**1.4+.032*tint,.043+.062*exposure+.022*tint];
  const tile=Math.floor(random()*4),start=positions.length/3,camber=.06+.11*random();
  const depthShade=.65+.35*THREE.MathUtils.smoothstep(Math.hypot(center.x,center.z)+center.y*.45,.13,.72);
  for(let k=0;k<=sections;k++)for(const side of [-1,1]){
   const t=k/sections,span=width*(.65+.35*Math.sin(t*Math.PI));
   point.copy(center).addScaledVector(direction,(t-.50)*length).addScaledVector(across,side*span);
   point.y+=length*(.10*Math.sin(t*Math.PI)-camber*t*t);
   positions.push(point.x,point.y,point.z);
   // Broad crown normals soften the papery faceting of individually lit cards.
   normal.set(center.x*.76+direction.x*.20, .72+center.y*.66+side*across.y*.15,center.z*.76+direction.z*.20).normalize();
   normals.push(normal.x,normal.y,normal.z);
   const lit=(.84+.20*t+.04*side)*depthShade;
   colors.push(...rgb.map(v=>v*lit));
   const v=(Math.floor(tile/2)+t)/2;
   uv.push((tile%2+(side+1)/2)/2,gltfUvs?1-v:v);
  }
  for(let k=0;k<sections;k++){const a=start+2*k;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);geometry.computeBoundingSphere();return geometry;
}

/** All procedural crown meshes use the packed glTF's top-origin texture coordinates. */
export function applyLeafScans(material,packed){
 if(!packed?.map)return false;
 for(const slot of ['map','normalMap','roughnessMap']){
  material[slot]=packed[slot]??null;
  if(material[slot])material[slot].anisotropy=4;
 }
 material.normalScale.copy(packed.normalScale);
 material.roughness=1;
 material.needsUpdate=true;return true;
}

/** Use crown normals on both sides and let a little directional light through the thin blades. */
export function lightLeafSprays(material){
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
   '#include <normal_fragment_begin>\n normal *= faceDirection;')
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
     float backlight = max(dot(-normal,directionalLights[0].direction),0.0);
     float againstSun = max(dot(-geometryViewDir,directionalLights[0].direction),0.0);
     reflectedLight.indirectDiffuse += diffuseColor.rgb * directionalLights[0].color
       * vec3(0.92,1.0,0.63) * (0.028 + backlight * (0.040 + 0.072 * againstSun));
    #endif`);
 };
 material.customProgramCacheKey=()=>'campus-leaf-light-v1';
 return material;
}
