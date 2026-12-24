import * as THREE from 'three';
import {createCampusSurfaceMap} from './campus-surface-detail.mjs';

/** Static, directional cloud cover. Both the visible sky and its cached reflection use it. */
export function addHighClouds(sky){
 const material=sky.material,texture=createCampusSurfaceMap();
 texture.name='Sky / seamless cloud noise';
 material.cloudMap=texture;
 material.uniforms.cloudMap={value:texture};
 material.fragmentShader='uniform sampler2D cloudMap;\n'+material.fragmentShader.replace(
  'gl_FragColor = vec4( retColor, 1.0 );',
  `// Project onto a high layer. Fade at the horizon where the projection compresses.
   vec2 sheet=direction.xz / max(0.08, direction.y + 0.08);
   sheet=mat2(0.87,-0.5,0.5,0.87)*sheet;
   vec2 warp=texture2D(cloudMap,sheet*0.032).rr;
   vec2 streak=sheet*vec2(0.048,0.14)+warp*0.14;
   float cloud=texture2D(cloudMap,streak).r*0.58
              +texture2D(cloudMap,streak*2.5+0.31).r*0.29
              +texture2D(cloudMap,streak*6.0).r*0.13;
   float cover=smoothstep(0.40,0.73,cloud)*smoothstep(0.008,0.11,direction.y);
   float day=smoothstep(0.35,0.72,vSunDirection.y);
   vec3 clear=retColor*mix(vec3(0.96,0.97,1.0),vec3(0.34,0.62,1.22),day*smoothstep(0.0,0.35,direction.y));
   vec3 vapour=mix(vec3(1.48,1.15,0.93),vec3(1.52,1.65,1.85),day);
   gl_FragColor=vec4(mix(clear,vapour,cover*0.76*(1.0-sundisk)),1.0);`
 );
}

/** The Blender mesh is in real local metres. Give distant slopes their own haze
 * because the campus fog would completely erase terrain beyond 1.2 km. */
export function finishPenangTerrain(root,sky){
 const material=new THREE.ShaderMaterial({
  name:'Penang terrain / hazy distant slopes',
  uniforms:{sunDirection:sky.material.uniforms.sunPosition,landMottle:sky.material.uniforms.cloudMap},
  vertexShader:`
   varying vec3 vLandPosition;
   varying vec3 vLandNormal;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.0);
    vLandPosition=world.xyz;
    vLandNormal=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:`
   uniform vec3 sunDirection;
   uniform sampler2D landMottle;
   varying vec3 vLandPosition;
   varying vec3 vLandNormal;
   void main(){
    vec3 sun=normalize(sunDirection);
    float day=smoothstep(0.35,0.72,sun.y);
    float aspect=dot(normalize(vLandNormal).xz,normalize(sun.xz));
    float light=smoothstep(-0.42,0.42,aspect);
    float mottle=texture2D(landMottle,vLandPosition.xz/1200.0).r;
    vec3 slope=mix(vec3(0.045,0.115,0.075),vec3(0.17,0.29,0.13),light)*(0.90+0.2*mottle);
    float range=length(vLandPosition.xz-cameraPosition.xz);
    float haze=0.08+0.86*(1.0-exp(-range/9500.0));
    vec3 air=mix(vec3(0.94,0.84,0.72),vec3(0.68,0.85,1.00),day);
    vec3 ridge=mix(slope,air,haze);
    float lowland=1.0-smoothstep(12.0,200.0,vLandPosition.y);
    // The coastal plain reads as hazy greenery and rooftops, not as cloud.
    vec3 plain=mix(vec3(0.24,0.31,0.19)*(0.82+0.36*mottle),air,0.16+0.80*(1.0-exp(-range/5200.0)));
    gl_FragColor=vec4(mix(ridge,plain,0.85*lowland),1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const old=new Set();
 root.traverse(mesh=>{
  if(!mesh.isMesh)return;
  old.add(mesh.material);
  mesh.material=material;
  mesh.userData.noCastShadow=true;
 });
 for(const original of old)original.dispose();
}
