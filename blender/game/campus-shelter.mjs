import * as THREE from 'three';
import {disposeObject} from './campus-resources.mjs';

export function schoolShelterSurfaces(root){
 const materials=new Set();
 root.traverse(o=>{
  for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){
   if(m.isMeshStandardMaterial&&!m.transparent&&!m.transmission&&!m.schoolShelter)materials.add(m);
  }
 });
 return materials;
}

/** Diffuse sky access baked from the assembled school. The sun stays dynamic. */
export function installSchoolShelter(materials,library){
 const swatch=library.getObjectByProperty('isMesh',true);
 const atlas=swatch?.material?.map;
 const layout=swatch?.userData;
 if(!atlas||!layout?.counts||!layout.spacing||!layout.origin||!layout.columns){
  disposeObject(library);throw new Error('Incomplete school shelter atlas');
 }
 const textureSize=new THREE.Vector2(atlas.image.width,atlas.image.height);
 const counts=new THREE.Vector3(...layout.counts),origin=new THREE.Vector3(...layout.origin),spacing=new THREE.Vector3(...layout.spacing);
 if(textureSize.x!==counts.x*layout.columns||textureSize.y!==counts.z*Math.ceil(counts.y/layout.columns)){
  disposeObject(library);throw new Error('School shelter atlas dimensions changed');
 }
 atlas.userData.probes=layout;
 atlas.colorSpace=THREE.NoColorSpace;atlas.minFilter=atlas.magFilter=THREE.LinearFilter;
 atlas.generateMipmaps=false;atlas.needsUpdate=true;
 function apply(m){
  if(m.schoolShelter===atlas)return;
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.schoolShelter=atlas;
  m.customProgramCacheKey=()=>key+'/school-sky-v2';
  m.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer);
   Object.assign(shader.uniforms,{schoolSky:{value:atlas},schoolOrigin:{value:origin},schoolSpacing:{value:spacing},
    schoolCounts:{value:counts},schoolPixels:{value:textureSize},schoolColumns:{value:layout.columns}});
   shader.vertexShader='varying vec3 vSchoolPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec4 schoolPoint=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     schoolPoint=instanceMatrix*schoolPoint;
    #endif
    vSchoolPoint=(modelMatrix*schoolPoint).xyz;`);
   shader.fragmentShader=`varying vec3 vSchoolPoint;
    uniform sampler2D schoolSky;
    uniform vec3 schoolCounts,schoolOrigin,schoolSpacing;
    uniform vec2 schoolPixels;
    uniform float schoolColumns;
    float schoolLayer(vec2 xz,float layer){
     vec2 tile=vec2(mod(layer,schoolColumns),floor(layer/schoolColumns));
     vec2 uv=(tile*schoolCounts.xz+xz+0.5)/schoolPixels;
     return texture2D(schoolSky,vec2(uv.x,1.0-uv.y)).r;
    }
    `+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
    vec3 schoolGrid=(vSchoolPoint-schoolOrigin)/schoolSpacing;
    if(all(greaterThanEqual(schoolGrid.xz,vec2(0.)))&&all(lessThanEqual(schoolGrid,schoolCounts-1.))){
     vec3 grid=clamp(schoolGrid,vec3(0.),schoolCounts-1.);
     float sky=mix(schoolLayer(grid.xz,floor(grid.y)),schoolLayer(grid.xz,min(floor(grid.y)+1.,schoolCounts.y-1.)),fract(grid.y));
     // The front classroom gallery has its own higher-resolution light volume.
     float front=max(abs(vSchoolPoint.x-7.5)-63.5,abs(vSchoolPoint.z+106.25)-5.75);
     float weight=mix(0.20,1.0,smoothstep(-0.3,1.5,front));
     float access=mix(1.,.32+.68*sky,weight);
     // Where little sky is in view, the light left has bounced off cream walls and dry ground.
     vec3 bounce=mix(vec3(1.05,0.995,0.92),vec3(1.),smoothstep(.15,.75,sky));
     reflectedLight.indirectDiffuse*=access*bounce;reflectedLight.indirectSpecular*=access;
    }`);
  };
  m.needsUpdate=true;
 }
 for(const material of materials)apply(material);
 // Materials in the scene now own the atlas.
 swatch.material.map=null;disposeObject(library);
 if(!materials.size){atlas.dispose();return null;}
 return apply;
}
