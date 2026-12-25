/**
 * Skips drawing what walls hide from the ground floor. The list was measured beforehand for every
 * patch of ground (scripts/build-campus-sight.mjs). Anything the list does not know is always drawn.
 * Objects change only while a frame is drawn.
 */
export const sightKey=o=>o.userData.sight??o.name;
/** Eye heights on the ground floor. On the stairs, upstairs and from the air everything is drawn. */
export const groundEye={min:1.2,max:2.95};

export function createCampusSight(scene,data){
 const {cell,x0,z0,wide,keys,cells}=data,index=new Map(keys.map((key,i)=>[key,i]));
 const masks=data.masks.map(text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0)));
 let known=[],age=0;
 const maskAt=({x,y,z})=>{
  if(y<groundEye.min||y>groundEye.max)return;
  const cx=Math.floor(x/cell)-x0,cz=Math.floor(z/cell)-z0;
  return cx<0||cx>=wide||cz<0?undefined:masks[cells[cz*wide+cx]];
 };
 return {
  maskAt,
  hides(key,position){const mask=maskAt(position),i=index.get(key);return Boolean(mask&&i!==undefined&&mask[i>>3]&1<<(i&7));},
  /** Draw one frame, leaving out what cannot be seen from here. */
  draw(camera,render){
   const mask=maskAt(camera.position);
   if(!mask){render();return;}
   // Campus details can still arrive during a walk.
   if(age--<=0){known=[];scene.traverse(o=>{if(!o.isMesh||o.children.length)return;const i=index.get(sightKey(o));if(i!==undefined)known.push([o,i]);});age=60;}
   const off=[];for(const [o,i] of known)if(o.visible&&mask[i>>3]&1<<(i&7)){o.visible=false;off.push(o);}
   try{render();}finally{for(const o of off)o.visible=true;}
  }};
}
