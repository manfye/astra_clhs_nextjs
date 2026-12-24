/** Links that carry a campus spot or a score to beat in the URL fragment. Nothing is stored online. */
const short=n=>String(Math.round(n*100)/100);
const turn=Math.PI/180;

/** Walkers share where they stand and face. Overhead views share both ends of the camera. */
export function spotHash({place,walking,eye,target}){
 if(!walking)return '#view='+[place,...eye.map(short),...target.map(short)].join(',');
 const [x,y,z]=target.map((v,i)=>v-eye[i]);
 return '#walk='+[place,...eye.map(short),Math.round(Math.atan2(x,z)/turn),Math.round(Math.atan2(y,Math.hypot(x,z))/turn)].join(',');
}
export function scoreHash(score,batch=''){return '#beat='+[score,...(/^\d{4}$/.test(batch)?[batch]:[])].join(',');}

/** Read an untrusted fragment. Returns a camera pose, a challenge or null. */
export function readShared(hash){
 let parts;
 try{parts=decodeURIComponent(hash??'').match(/^#(walk|view|beat)=([\w.,-]{1,160})$/);}catch{return null;}
 if(!parts)return null;
 const [,kind,list]=parts,values=list.split(',');
 if(kind==='beat'){
  const [score,batch='']=values;
  return values.length<3&&/^\d{1,6}$/.test(score)&&/^(\d{4})?$/.test(batch)?{kind,score:Number(score),batch}:null;
 }
 const place=values.shift();
 if(values.length!==(kind==='walk'?5:6)||!values.every(v=>/^-?\d+(\.\d+)?$/.test(v)&&Math.abs(Number(v))<=15000))return null;
 const n=values.map(Number),eye=n.slice(0,3);
 if(kind==='view')return Math.hypot(...eye.map((v,i)=>v-n[i+3]))<.005?null:{kind,place,walking:false,eye,target:n.slice(3)};
 const yaw=n[3]*turn,pitch=Math.max(-75,Math.min(75,n[4]))*turn;
 return {kind,place,walking:true,eye,target:[eye[0]+Math.sin(yaw)*Math.cos(pitch)*10,eye[1]+Math.sin(pitch)*10,eye[2]+Math.cos(yaw)*Math.cos(pitch)*10]};
}
