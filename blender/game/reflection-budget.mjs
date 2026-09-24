/** Camera changes always refresh the mirror; only stationary low-detail frames are limited. */
export function createReflectionBudget(){
 let interval=0,last=-Infinity,matrix=null;
 return {
  setQuality(quality){interval=quality==='low'?1000/30:0;last=-Infinity;},
  shouldRender(time,elements){
   const changed=!matrix||elements.some((value,i)=>Math.abs(value-matrix[i])>1e-8);
   if(!changed&&time-last+1e-6<interval)return false;
   matrix=Array.from(elements);last=time;return true;
  },
 };
}
