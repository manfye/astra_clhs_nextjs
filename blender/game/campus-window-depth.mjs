/**
 * A dim room behind the glass of rooms that are not modelled. The room is worked out inside the
 * window's own surface, so it moves with the visitor's eye and adds nothing to draw.
 * The rooms are illustrative. Nobody has surveyed them.
 */
const glass=new Map([
 ['Photo study / comprehensive glazing',{base:.73,storey:4,bay:5.5}],
 ['Photo study / courtyard sky-tinted glazing',{base:.73,storey:4,bay:5.5}],
 ['Form 6 / sheltered window glass',{base:.3,storey:3.6,bay:6}],
 ['Shaded glass',{base:.4,storey:3.8,bay:6}],
 ['Shaded upper pane',{base:.4,storey:3.8,bay:6}],
]);
const n=v=>v.toFixed(2);

export function addWindowDepth(root){
 const materials=new Set();
 root.traverse(o=>{for(const m of o.isMesh?[o.material].flat():[])if(m?.isMeshStandardMaterial&&!m.transparent&&glass.has(m.name)&&!m.windowDepth)materials.add(m);});
 for(const material of materials){
  const {base,storey,bay}=glass.get(material.name),prior=material.onBeforeCompile,priorKey=material.customProgramCacheKey;
  material.windowDepth=true;
  material.customProgramCacheKey=function(){return priorKey.call(this)+'/window-depth-v1/'+[base,storey,bay];};
  material.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer);
   shader.vertexShader='varying vec3 vPanePoint;\nvarying vec3 vPaneNormal;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec4 panePoint=vec4(transformed,1.0);vec3 paneNormal=objectNormal;
    #ifdef USE_INSTANCING
     panePoint=instanceMatrix*panePoint;paneNormal=mat3(instanceMatrix)*paneNormal;
    #endif
    vPanePoint=(modelMatrix*panePoint).xyz;vPaneNormal=mat3(modelMatrix)*paneNormal;`);
   shader.fragmentShader='varying vec3 vPanePoint;\nvarying vec3 vPaneNormal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 paneOut=normalize(vPaneNormal);
    if(abs(paneOut.y)<0.35){
     // Right along the wall, up, and into the room.
     vec3 paneAlong=normalize(vec3(paneOut.z,0.0,-paneOut.x)),eyeRay=normalize(vPanePoint-cameraPosition);
     if(dot(eyeRay,paneOut)>0.0)paneOut=-paneOut;
     vec3 ray=vec3(dot(eyeRay,paneAlong),eyeRay.y,max(-dot(eyeRay,paneOut),0.02));
     vec3 room=vec3(${n(bay)},${n(storey)},6.5);
     vec2 bayPoint=vec2(dot(vPanePoint,paneAlong),vPanePoint.y-${n(base)})/room.xy;
     vec2 bayId=floor(bayPoint);vec2 start=(bayPoint-bayId)*room.xy;
     vec2 toSide=(step(0.0,ray.xy)*room.xy-start)/(ray.xy+vec2(equal(ray.xy,vec2(0.0)))*0.0001);
     float reach=min(min(toSide.x,toSide.y),room.z/ray.z);
     vec3 hit=vec3(start,0.0)+ray*reach;
     float mood=fract(sin(dot(bayId,vec2(12.99,78.23)))*4375.5);
     vec3 wall=mix(vec3(0.62,0.60,0.50),vec3(0.52,0.58,0.55),mood)*mix(0.62,1.0,smoothstep(1.12,1.16,hit.y));
     float side=step(toSide.x,min(toSide.y,room.z/ray.z)),level=step(toSide.y,min(toSide.x,room.z/ray.z));
     vec3 seen=wall*mix(0.80,0.62,side);
     vec3 flat_=ray.y>0.0?vec3(0.66,0.66,0.62):vec3(0.34,0.33,0.31);
     // Two rows of unlit tubes run back along the ceiling.
     if(ray.y>0.0){vec2 tube=vec2(abs(abs(hit.x-room.x*0.5)-room.x*0.25),abs(mod(hit.z,2.4)-1.2));flat_*=1.0+0.35*step(tube.x,0.07)*step(tube.y,0.62);}
     seen=mix(seen,flat_,level);
     // Daylight fades with depth, and corners stay darker.
     vec3 gap=min(hit,room-hit);float corner=smoothstep(0.0,1.1,side>0.5?min(gap.y,room.z-hit.z):level>0.5?min(gap.x,room.z-hit.z):min(gap.x,gap.y));
     float daylight=(0.75+0.35*mood)/(1.0+hit.z*hit.z*0.045)*mix(0.72,1.0,corner);
     vec3 light=reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(0.02));
     vec3 inside=seen*light*daylight*mix(vec3(0.62),diffuseColor.rgb/max(max(diffuseColor.r,diffuseColor.g),max(diffuseColor.b,0.02)),0.22)*vec3(1.08,1.0,0.86);
     float clear=1.0-pow(1.0-abs(dot(eyeRay,paneOut)),4.0);
     outgoingLight+=inside*clear*1.9-(reflectedLight.indirectDiffuse*0.75+reflectedLight.directDiffuse*0.6)*clear;
     outgoingLight=max(outgoingLight,vec3(0.0));
    }
    #include <opaque_fragment>`);
  };
  material.needsUpdate=true;
 }
 return materials.size;
}
