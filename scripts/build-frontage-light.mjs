/**
 * Measures how open the space is around each point of a grid through the central front block, by
 * drawing small pictures of the distances in all six directions. The viewer shades corners, stairs
 * and the entrance with it. Needs the site running: CAMPUS_TEST_URL, port 3000 by default.
 * Run again after changing the central block.
 */
import fs from 'node:fs';
import {chromium} from 'playwright-core';
import {centreLight} from '../blender/game/campus-gallery-light.mjs';
const base=process.env.CAMPUS_TEST_URL??'http://localhost:3000',browser=await chromium.launch({channel:'chrome',args:process.platform==='darwin'?['--use-angle=metal']:[]});
try{
 const page=await browser.newPage({viewport:{width:1000,height:700}});page.setDefaultTimeout(0);let hooked=false;
 await page.route('**/campus-viewer.mjs',async route=>{const reply=await route.fetch(),body=(await reply.text()).replace(/campus:([\w$]+)\.scene,camera:/g,(m,campus)=>{hooked=true;return `campus:(globalThis.__campus=${campus}.scene),camera:`;});await route.fulfill({response:reply,body});});
 await page.route('**/api/campus-notes?**',route=>route.fulfill({json:{notes:[],cursor:null}}));
 await page.goto(base+'/campus/index.html?view=near');await page.locator('#walk:enabled').waitFor();await page.waitForTimeout(8000);
 if(!hooked)throw new Error('The viewer no longer exposes its model to this script');
 const result=await page.evaluate(async({min,size,step})=>{
  const T=await import('three'),near=new T.Box3(new T.Vector3(...min).subScalar(12),new T.Vector3(...min.map((v,i)=>v+size[i]*step)).addScalar(12)),box=new T.Box3();
  // One plain copy of every solid surface nearby. Small loose parts and glass let light through.
  const corners=[],p=new T.Vector3(),m=new T.Matrix4();__campus.updateMatrixWorld(true);
  __campus.traverseVisible(o=>{
   if(!o.isMesh||[o.material].flat().some(m=>m.transparent||m.transmission>0||m.alphaTest>0))return;
   const g=o.geometry,position=g.attributes.position,count=g.index?.count??position.count;
   for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
    m.copy(o.matrixWorld);if(o.isInstancedMesh){const one=new T.Matrix4();o.getMatrixAt(k,one);m.multiply(one);}
    const flip=m.determinant()<0;
    for(let i=0;i<count;i+=3){
     const tri=[0,flip?2:1,flip?1:2].map(j=>p.fromBufferAttribute(position,g.index?g.index.getX(i+j):i+j).applyMatrix4(m).toArray());
     box.setFromPoints(tri.map(t=>new T.Vector3(...t)));if(box.intersectsBox(near))corners.push(...tri.flat());
    }
   }
  });
  const solid=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(corners,3)),new T.ShaderMaterial({side:T.DoubleSide,
   vertexShader:'varying vec3 at;void main(){vec4 w=modelViewMatrix*vec4(position,1.);at=w.xyz;gl_Position=projectionMatrix*w;}',
   fragmentShader:'varying vec3 at;void main(){gl_FragColor=vec4(min(length(at)/8.,1.),gl_FrontFacing?1.:0.,0.,1.);}'}));
  solid.frustumCulled=false;const scene=new T.Scene();scene.add(solid);
  const px=16,across=60,down=60,perBatch=across*down/6,target=new T.WebGLRenderTarget(px*across,px*down),renderer=new T.WebGLRenderer({antialias:false}),camera=new T.PerspectiveCamera(90,1,.02,400),pixels=new Uint8Array(px*across*px*down*4);
  renderer.autoClear=false;renderer.setClearColor(new T.Color(1,1,1),0);
  // Each picture's edge pixels cover less of the surroundings than its middle.
  const cover=new Float32Array(px*px);for(let j=0;j<px;j++)for(let i=0;i<px;i++){const x=(i+.5)/px*2-1,y=(j+.5)/px*2-1;cover[j*px+i]=(1+x*x+y*y)**-1.5;}
  const total=size[0]*size[1]*size[2],open=new Float32Array(total),wrong=new Uint8Array(total),faces=[[0,0],[0,1],[0,2],[0,3],[1,0],[-1,0]];camera.rotation.order='YXZ';target.scissorTest=true;
  const smooth=t=>t*t*(3-2*t);
  for(let from=0;from<total;from+=perBatch){
   const until=Math.min(total,from+perBatch);
   renderer.setRenderTarget(target);target.viewport.set(0,0,px*across,px*down);target.scissor.copy(target.viewport);renderer.setRenderTarget(target);renderer.clear();
   for(let v=from;v<until;v++){
    camera.position.set(min[0]+(v%size[0]+.5)*step,min[1]+((Math.floor(v/size[0])%size[1])+.5)*step,min[2]+(Math.floor(v/size[0]/size[1])+.5)*step);
    faces.forEach(([up,turn],f)=>{const slot=(v-from)*6+f;camera.rotation.set(up*Math.PI/2,turn*Math.PI/2,0);target.viewport.set(slot%across*px,Math.floor(slot/across)*px,px,px);target.scissor.copy(target.viewport);renderer.setRenderTarget(target);renderer.render(scene,camera);});
   }
   renderer.readRenderTargetPixels(target,0,0,px*across,px*down,pixels);
   for(let v=from;v<until;v++){let sum=0,all=0,back=0;
    for(let f=0;f<6;f++){const slot=(v-from)*6+f,x0=slot%across*px,y0=Math.floor(slot/across)*px;
     for(let j=0;j<px;j++)for(let i=0;i<px;i++){const at=((y0+j)*px*across+x0+i)*4,w=cover[j*px+i];all+=w;
      if(!pixels[at+3])sum+=w;else{if(!pixels[at+1])back+=w;sum+=w*.55*smooth(Math.min(1,pixels[at]/255*8/3.2));}}}
    open[v]=sum/all;wrong[v]=back/all>.25?1:0;
   }
   await new Promise(next=>setTimeout(next));
  }
  // Points inside a wall take the light of the free points around them.
  for(let pass=0;pass<4;pass++){const fixed=[];
   for(let v=0;v<total;v++){if(!wrong[v])continue;const x=v%size[0],y=Math.floor(v/size[0])%size[1],z=Math.floor(v/size[0]/size[1]);let sum=0,n=0;
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){const i=x+a,j=y+b,k=z+c;if(i<0||j<0||k<0||i>=size[0]||j>=size[1]||k>=size[2])continue;const q=(k*size[1]+j)*size[0]+i;if(!wrong[q]){sum+=open[q];n++;}}
    if(n)fixed.push([v,sum/n]);}
   for(const [v,value] of fixed){open[v]=value;wrong[v]=0;}}
  return {triangles:corners.length/9,bytes:Array.from(open,v=>Math.round(Math.min(1,v)*255)),lost:wrong.reduce((a,b)=>a+b,0)};
 },centreLight);
 fs.writeFileSync(new URL('../blender/game/frontage/centre-light.bin',import.meta.url),Buffer.from(result.bytes));
 console.log(`${result.bytes.length} points measured against ${result.triangles} triangles; ${result.lost} deep inside solid walls.`);
}finally{await browser.close();}
