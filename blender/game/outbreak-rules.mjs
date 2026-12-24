/** Zombie escape rules: weapons, player health and the director. No rendering or DOM. */
export const weapons={
 rifle:{name:'Pulse rifle',damage:34,head:3,interval:.105,magazine:30,reserve:120,reload:1.65,automatic:true,pellets:1,
  spread:.011,aimSpread:.0016,bloom:.0045,maxBloom:.03,range:70,falloff:32,kick:.0125,pickup:30,zoom:.62},
 scatter:{name:'Scatter blaster',damage:17,head:1.6,interval:.82,magazine:6,reserve:24,reload:2.2,automatic:false,pellets:9,
  spread:.055,aimSpread:.034,bloom:0,maxBloom:0,range:32,falloff:8,kick:.05,pickup:6,warm:true,push:3.4,zoom:.78},
 // Found as drops around the school, or chosen at the hall.
 repeater:{name:'Rotary repeater',note:'90 rounds, very fast',damage:24,head:2,interval:.058,magazine:90,reserve:180,reload:2.7,automatic:true,pellets:1,
  spread:.026,aimSpread:.012,bloom:.002,maxBloom:.024,range:55,falloff:24,kick:.0065,pickup:45,warm:true,zoom:.8},
 launcher:{name:'Burst launcher',note:'Explodes, keep your distance',damage:0,head:1,interval:.85,magazine:4,reserve:12,reload:2.4,automatic:false,pellets:0,
  spread:.004,aimSpread:.001,bloom:0,maxBloom:0,range:60,falloff:60,kick:.055,pickup:2,warm:true,zoom:.8,shell:{speed:27,radius:4.4,damage:330}},
 rail:{name:'Rail rifle',note:'Passes through a whole line',damage:260,head:2.5,interval:1.05,magazine:5,reserve:20,reload:2.1,automatic:false,pellets:1,
  spread:.006,aimSpread:0,bloom:0,maxBloom:0,range:95,falloff:95,kick:.045,pickup:4,pierce:true,zoom:.4},
};
/** Weapons that have to be found. */
export const special=['repeater','launcher','rail'];
export const meleeRules={damage:70,reach:2.1,interval:.75};

/** Every carried weapon shares one trigger. `update` reports what happened since the last frame. */
export function createArsenal(boosts={magazine:1,reserve:1,haste:1}){
 const size=id=>Math.ceil(weapons[id].magazine*boosts.magazine-1e-9),store=id=>Math.ceil(weapons[id].reserve*boosts.reserve-1e-9);
 const fresh=id=>({id,magazine:size(id),reserve:store(id)}),slots={rifle:fresh('rifle'),scatter:fresh('scatter')};
 let current='rifle',cooldown=0,reloading=0,swapping=0,bloom=0,melee=0,held=false,pressed=false,haste=1;
 const quick=()=>haste*boosts.haste,slot=()=>slots[current],rule=()=>weapons[current];
 function reload(){
  if(reloading||swapping||slot().magazine>=size(current)||!slot().reserve)return false;
  reloading=rule().reload/quick();return true;
 }
 return {
  get current(){return current;},get rule(){return rule();},get magazine(){return slot().magazine;},get reserve(){return slot().reserve;},
  get reloading(){return reloading>0;},get reloadProgress(){return reloading?1-reloading/(rule().reload/quick()):0;},get capacity(){return size(current);},
  get swapping(){return swapping;},get meleeing(){return melee;},get empty(){return Object.values(slots).every(s=>!s.magazine&&!s.reserve);},
  get lowReserve(){return Object.values(slots).reduce((n,s)=>n+(s.magazine+s.reserve)/weapons[s.id].magazine,0)<1.6;},
  spread(aiming,moving){return (aiming?rule().aimSpread:rule().spread*(moving?1.6:1))+bloom*(aiming?.35:1);},
  hold(value){if(value&&!held)pressed=true;held=value;},reload,
  swap(id){
   const carried=Object.keys(slots);if(typeof id==='number')id=carried[id];else id??=carried[(carried.indexOf(current)+1)%carried.length];
   if(id===current||!slots[id])return false;
   current=id;swapping=.42;reloading=0;bloom=0;pressed=false;return true;
  },
  /** Change to a carried weapon that can still fire. */
  swapToLoaded(){const other=Object.values(slots).find(s=>s.id!==current&&(s.magazine||s.reserve));return Boolean(other)&&this.swap(other.id);},
  get carried(){return Object.keys(slots);},
  /** Take a found weapon, or refill it when already carried. Returns whether it is new. */
  give(id){const isNew=!slots[id];slots[id]=fresh(id);if(current===id)reloading=0;else this.swap(id);return isNew;},
  melee(){if(melee>0)return false;melee=meleeRules.interval;reloading=0;return true;},
  collect(){for(const s of Object.values(slots))s.reserve=Math.min(store(s.id)*1.5,s.reserve+weapons[s.id].pickup);},
  /** Reload this many times faster for the rest of the round. */
  hasten(times){haste=times;reloading/=times;},
  resupply(){for(const s of Object.values(slots))s.reserve=Math.max(s.reserve,store(s.id));},
  /** @returns {('shot'|'empty'|'reload'|'loaded')[]} */
  update(dt){
   const events=[],w=rule(),s=slot();
   cooldown=Math.max(0,cooldown-dt);swapping=Math.max(0,swapping-dt);melee=Math.max(0,melee-dt);bloom=Math.max(0,bloom-dt*.05);
   if(reloading){
    reloading=Math.max(0,reloading-dt);
    if(!reloading){const n=Math.max(0,Math.min(size(current)-s.magazine,s.reserve));s.magazine+=n;s.reserve-=n;events.push('loaded');}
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
 return {get value(){return value;},get max(){return max;},
  raise(amount){max+=amount;value+=amount;},
  hurt(amount){value=Math.max(0,value-amount);quiet=0;return value===0;},
  heal(amount){value=Math.min(max,value+amount);},
  update(dt){quiet+=dt;if(value>0&&quiet>5)value=Math.min(max,value+dt*9);},
 };
}

export const undead={
 walker:{name:'Walker',health:100,speed:1.25,damage:12,scale:1,reach:1.35,windup:.5,score:50},
 runner:{name:'Runner',health:65,speed:3.35,damage:9,scale:.95,reach:1.3,windup:.36,score:75},
 brute:{name:'Brute',health:460,speed:1.45,damage:30,scale:1.34,reach:1.75,windup:.75,score:250,heavy:true},
 // Drags itself along the floor, below the line of fire.
 crawler:{name:'Crawler',health:60,speed:2.15,damage:10,scale:1,reach:1.35,windup:.4,score:80},
 // Keeps its distance and spits. The glob can be sidestepped.
 spitter:{name:'Spitter',health:90,speed:1.5,damage:11,scale:1.02,reach:1.3,windup:.55,score:110,hint:'It spits from a distance. Sidestep the glob'},
 // Bursts when it dies, hurting everything around it.
 burster:{name:'Burster',health:130,speed:1.35,damage:14,scale:1.08,reach:1.4,windup:.5,score:120,burst:{radius:3.6,damage:210,harm:26},hint:'It explodes when it dies. Shoot it in a crowd'},
 // Its cry makes the others run.
 screamer:{name:'Screamer',health:110,speed:1.9,damage:8,scale:1.06,reach:1.3,windup:.45,score:160,hint:'Its scream speeds up the others. Shoot it first'},
 // A helmet takes the first headshot and a vest softens the rest.
 guard:{name:'Armoured guard',health:170,speed:1.3,damage:16,scale:1.05,reach:1.4,windup:.5,score:150,armour:.6,hint:'Knock the helmet off, then aim for the head'},
 titan:{name:'Titan',health:2300,speed:1.6,damage:36,scale:1.95,reach:2.7,windup:.85,score:1500,heavy:true},
};
/** Three rescues, then the walk to the hall. Whatever the mix leaves over is a walker. */
export const stages=[
 {alive:6,interval:2.3,mix:{crawler:.08}},
 {alive:9,interval:1.7,mix:{runner:.2,brute:.04,crawler:.1,spitter:.08}},
 {alive:12,interval:1.35,mix:{runner:.26,brute:.06,crawler:.1,spitter:.09,burster:.09,guard:.07}},
 {alive:14,interval:1.15,mix:{runner:.28,brute:.07,crawler:.09,spitter:.09,burster:.09,screamer:.06,guard:.09}},
];
/** The defence of the hall. Waves beyond the last one keep growing. */
export const defence={waves:5,rest:15,first:18,beacon:1000,repair:.35};
export function waveRule(wave){
 const n=wave-1,late=Math.min(1,n/4);
 return {count:12+n*6,alive:Math.min(44,11+n*4),interval:Math.max(.25,.8-n*.09),titans:wave%5===0?1:0,
  mix:{runner:.22+late*.14,crawler:.1,brute:n?.04+late*.04:0,spitter:n?.08:0,burster:n?.1:.05,screamer:n>1?.05:0,guard:n>1?.1:n?.05:0}};
}
/** How hard the horde hits, how many come and what a kill is worth. */
export const levels={
 easy:{name:'Easy',harm:.55,crowd:.7,pace:.9,runners:-.12,score:.7},
 normal:{name:'Normal',harm:1,crowd:1,pace:1,runners:0,score:1},
 hard:{name:'Hard',harm:1.4,crowd:1.3,pace:1.12,runners:.1,score:1.6},
};
/** Every survivor helps for the rest of the round. The order changes each time. */
export const helpers=[
 {id:'nurse',name:'School nurse safe',gift:'Health raised to 140'},
 {id:'caretaker',name:'Caretaker safe',gift:'Reloads are 40% faster'},
 {id:'coach',name:'PE teacher safe',gift:'You run 15% faster'},
];
export function chooseKind(mix,random,more=0){
 let r=random();
 for(const [kind,share] of Object.entries(mix)){r-=kind==='runner'?Math.max(0,share+more):share;if(r<0)return kind;}
 return 'walker';
}
