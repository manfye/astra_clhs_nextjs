import * as THREE from 'three';

/**
 * A net that gives where the ball meets it and swings back. The cords are real geometry, so moving
 * their points is enough. Returns null when no surface under `root` has that name.
 */
export function createNet(root,name,{radius,stiffness,damping,flare=0}){
 const materials=new Set();
 root.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat())if(m.name===name)materials.add(m);});
 if(!materials.size)return null;
 const at={value:new THREE.Vector3()},push={value:new THREE.Vector3()},spread={value:0},reach={value:1/radius**2},way=new THREE.Vector3();
 let depth=0,speed=0;
 for(const m of materials){
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'/net-v1';
  m.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer);Object.assign(shader.uniforms,{netAt:at,netPush:push,netSpread:spread,netReach:reach});
   shader.vertexShader='uniform vec3 netAt,netPush;uniform float netSpread,netReach;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec3 netPoint=(modelMatrix*vec4(transformed,1.)).xyz,netOff=netPoint-netAt;
    netPoint+=(netPush+vec3(netOff.x,0.,netOff.z)*netSpread)*exp(-dot(netOff,netOff)*netReach);
    mvPosition=viewMatrix*vec4(netPoint,1.);gl_Position=projectionMatrix*mvPosition;`);
  };
  m.needsUpdate=true;
 }
 const apply=()=>{push.value.copy(way).multiplyScalar(depth);spread.value=depth*flare;};
 return {
  get depth(){return depth;},
  /** The ball is `amount` metres into the net at a point, both in world space. */
  press(point,direction,amount){at.value.copy(point);way.copy(direction);if(amount>depth){depth=amount;speed=0;}apply();},
  /** The ball passes through and sets the net swinging. */
  kick(point,direction,start){at.value.copy(point);way.copy(direction);speed=start;},
  update(dt){
   if(!depth&&!speed)return false;
   for(let left=Math.min(dt,.1);left>0;left-=1/120){const step=Math.min(left,1/120);speed+=(-stiffness*depth-damping*speed)*step;depth+=speed*step;}
   if(Math.abs(depth)<.002&&Math.abs(speed)<.02)depth=speed=0;
   apply();return true;
  },
  still(){depth=speed=0;apply();}
 };
}
