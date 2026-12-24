/** Zombie escape rules: weapons, player health and the director. No rendering or DOM. */
export const weapons={
 rifle:{name:'Pulse rifle',damage:34,head:3,interval:.105,magazine:30,reserve:120,reload:1.65,automatic:true,pellets:1,
  spread:.011,aimSpread:.0016,bloom:.0045,maxBloom:.03,range:70,falloff:32,kick:.0125,pickup:30},
 scatter:{name:'Scatter blaster',damage:17,head:1.6,interval:.82,magazine:6,reserve:24,reload:2.2,automatic:false,pellets:9,
  spread:.055,aimSpread:.034,bloom:0,maxBloom:0,range:32,falloff:8,kick:.05,pickup:6},
};
export const meleeRules={damage:70,reach:2.1,interval:.75};

/** Both weapons share one trigger. `update` reports what happened since the last frame. */
export function createArsenal(){
 const slots=Object.fromEntries(Object.entries(weapons).map(([id,w])=>[id,{id,magazine:w.magazine,reserve:w.reserve}]));
 let current='rifle',cooldown=0,reloading=0,swapping=0,bloom=0,melee=0,held=false,pressed=false;
 const slot=()=>slots[current],rule=()=>weapons[current];
 function reload(){
  if(reloading||swapping||slot().magazine===rule().magazine||!slot().reserve)return false;
  reloading=rule().reload;return true;
 }
 return {
  get current(){return current;},get rule(){return rule();},get magazine(){return slot().magazine;},get reserve(){return slot().reserve;},
  get reloading(){return reloading>0;},get reloadProgress(){return reloading?1-reloading/rule().reload:0;},
  get swapping(){return swapping;},get meleeing(){return melee;},get empty(){return Object.values(slots).every(s=>!s.magazine&&!s.reserve);},
  get lowReserve(){return Object.values(slots).reduce((n,s)=>n+(s.magazine+s.reserve)/weapons[s.id].magazine,0)<1.6;},
  spread(aiming,moving){return (aiming?rule().aimSpread:rule().spread*(moving?1.6:1))+bloom*(aiming?.35:1);},
  hold(value){if(value&&!held)pressed=true;held=value;},reload,
  swap(id){
   id??=current==='rifle'?'scatter':'rifle';
   if(id===current||!slots[id])return false;
   current=id;swapping=.42;reloading=0;bloom=0;pressed=false;return true;
  },
  melee(){if(melee>0)return false;melee=meleeRules.interval;reloading=0;return true;},
  collect(){for(const s of Object.values(slots))s.reserve=Math.min(weapons[s.id].reserve*1.5,s.reserve+weapons[s.id].pickup);},
  resupply(){for(const s of Object.values(slots))s.reserve=Math.max(s.reserve,weapons[s.id].reserve);},
  /** @returns {('shot'|'empty'|'reload'|'loaded')[]} */
  update(dt){
   const events=[],w=rule(),s=slot();
   cooldown=Math.max(0,cooldown-dt);swapping=Math.max(0,swapping-dt);melee=Math.max(0,melee-dt);bloom=Math.max(0,bloom-dt*.05);
   if(reloading){
    reloading=Math.max(0,reloading-dt);
    if(!reloading){const n=Math.min(w.magazine-s.magazine,s.reserve);s.magazine+=n;s.reserve-=n;events.push('loaded');}
   }
   // A tap can end before the next frame, and one during the pump waits for it: both still fire.
   if((held||pressed)&&!cooldown&&!swapping&&!reloading&&melee<.35&&(w.automatic||pressed)){
    if(s.magazine){s.magazine--;cooldown=w.interval;bloom=Math.min(w.maxBloom,bloom+w.bloom);events.push('shot');}
    else if(s.reserve){if(reload())events.push('reload');}
    else if(pressed)events.push('empty');
    pressed=false;
   }else if(reloading||swapping)pressed=false;
   return events;
  },
 };
}

export function damageAt(weapon,distance,head){
 const w=weapons[weapon],far=Math.max(.35,1-Math.max(0,distance-w.falloff)/(w.range-w.falloff)*.65);
 return w.damage*far*(head?w.head:1);
}

/** Health returns after a few quiet seconds, so retreating is always worth trying. */
export function createHealth(max=100){
 let value=max,quiet=0;
 return {get value(){return value;},max,
  hurt(amount){value=Math.max(0,value-amount);quiet=0;return value===0;},
  heal(amount){value=Math.min(max,value+amount);},
  update(dt){quiet+=dt;if(value>0&&quiet>5)value=Math.min(max,value+dt*9);},
 };
}

export const undead={
 walker:{health:100,speed:1.25,damage:12,scale:1,reach:1.35,windup:.5,score:50},
 runner:{health:65,speed:3.35,damage:9,scale:.95,reach:1.3,windup:.36,score:75},
 brute:{health:460,speed:1.45,damage:30,scale:1.34,reach:1.75,windup:.75,score:250},
};
/** Three rescues, then the last stand at the beacon. */
export const stages=[
 {alive:6,interval:2.3,runners:0,brutes:0},
 {alive:9,interval:1.7,runners:.22,brutes:.05},
 {alive:12,interval:1.35,runners:.32,brutes:.08},
 {alive:14,interval:1.15,runners:.34,brutes:.1},
 {alive:18,interval:.75,runners:.4,brutes:.12},
];
export function chooseKind(stage,random){
 const {runners,brutes}=stages[stage],r=random();
 return r<brutes?'brute':r<brutes+runners?'runner':'walker';
}
