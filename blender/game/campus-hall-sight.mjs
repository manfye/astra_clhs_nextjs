/** Skips drawing what the hall's walls hide. Objects change only while a frame is drawn. */
/** Standing area of the hall, clear of its doorways. */
export const hallZone={x0:-4.2,x1:18.2,z0:-96,z1:-54,top:3};
export const inHallZone=({x,y,z})=>x>hallZone.x0&&x<hallZone.x1&&z>hallZone.z0&&z<hallZone.z1&&y<hallZone.top;
export function createHallSight(scene,hidden){
 const names=new Set(hidden);let list=[],age=0,inside=false;
 return {
  /** True in the frame that first looks from outside again. */
  leaving:camera=>inside&&!inHallZone(camera.position),
  /** Draw one frame. */
  draw(camera,render){
   inside=inHallZone(camera.position);
   if(!inside){list=[];age=0;render();return;}
   // Campus details can still arrive while somebody stands inside.
   if(age--<=0){list=[];scene.traverse(o=>{if(o.isMesh&&!o.children.length&&names.has(o.name))list.push(o);});age=60;}
   const off=list.filter(o=>o.visible);for(const o of off)o.visible=false;
   try{render();}finally{for(const o of off)o.visible=true;}
  }};
}
