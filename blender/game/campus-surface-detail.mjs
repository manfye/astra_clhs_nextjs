import * as THREE from 'three';

/** Original procedural finish study; no photographic textures or surveyed wear. */
export function createCampusSurfaceMap(){
 const size=128,pixels=new Uint8Array(size*size*4);
 const hash=(x,y)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return (n>>>0)/4294967295;};
 const smooth=t=>t*t*(3-2*t);
 function noise(x,y,period){
  const ix=Math.floor(x),iy=Math.floor(y),fx=smooth(x-ix),fy=smooth(y-iy);
  const at=(a,b)=>hash((a+period)%period,(b+period)%period);
  const a=THREE.MathUtils.lerp(at(ix,iy),at(ix+1,iy),fx),b=THREE.MathUtils.lerp(at(ix,iy+1),at(ix+1,iy+1),fx);
  return THREE.MathUtils.lerp(a,b,fy);
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const broad=noise(x/size*8,y/size*8,8)*.7+noise(x/size*16,y/size*16,16)*.3;
  pixels.set([Math.round(broad*255),Math.round(hash(x,y)*255),128,255],(y*size+x)*4);
 }
 const texture=new THREE.DataTexture(pixels,size,size);texture.name='Campus / generated finish variation';
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.generateMipmaps=true;
 texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;texture.anisotropy=4;texture.needsUpdate=true;
 return texture;
}

/** World-space colour/roughness detail keeps instanced finishes at a consistent scale. */
export function addCampusSurfaceDetail(material,texture,kind){
 if(material.userData.campusSurfaceDetail)return;
 material.userData.campusSurfaceDetail=kind;
 // A direct material texture property lets disposeObject release the shared map once.
 material.campusSurfaceMap=texture;
 const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey.bind(material);
 const baseKey=previousKey();
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);shader.uniforms.campusSurfaceMap={value:texture};
  shader.vertexShader='varying vec3 vCampusSurfacePosition;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec4 campusPosition = vec4(transformed, 1.0);
   #ifdef USE_INSTANCING
    campusPosition = instanceMatrix * campusPosition;
   #endif
   vCampusSurfacePosition = (modelMatrix * campusPosition).xyz;`);
  shader.fragmentShader='uniform sampler2D campusSurfaceMap;\nvarying vec3 vCampusSurfacePosition;\n'+shader.fragmentShader;
  const turf=kind==='turf';
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec2 campusUV = ${turf?'vCampusSurfacePosition.xz / 48.0':'vec2(vCampusSurfacePosition.x + vCampusSurfacePosition.z, vCampusSurfacePosition.y) / 9.0'};
   float campusMottle = texture2D(campusSurfaceMap, campusUV).r;
   float campusGrain = texture2D(campusSurfaceMap, campusUV * ${turf?'24.0':'36.0'}).g;
   ${turf?`// Combine two non-aligned scales so sun-dried areas break up the repeating bake.
   vec2 rotated = mat2(0.8, -0.6, 0.6, 0.8) * campusUV;
   float tuft = texture2D(campusSurfaceMap, rotated * 7.3).r;
   float campusDry = smoothstep(0.46, 0.72, 0.63 * campusMottle + 0.37 * tuft);
   diffuseColor.rgb *= mix(vec3(0.61, 0.84, 0.56), vec3(0.89, 0.99, 0.67), campusDry * 0.8);
   diffuseColor.rgb *= 0.91 + 0.18 * campusGrain;`:
   'diffuseColor.rgb *= 0.975 + campusMottle * 0.025 + (campusGrain - 0.5) * 0.018;'}
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor = clamp(roughnessFactor + (campusGrain - 0.5) * 0.04, 0.0, 1.0);`);
 };
 material.customProgramCacheKey=()=>`${baseKey}/campus-finish-v3/${kind}`;
 material.needsUpdate=true;
}
