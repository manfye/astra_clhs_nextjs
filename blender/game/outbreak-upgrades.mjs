/** The loop of a round: fight, earn merits, choose upgrades, fight harder. No rendering or DOM. */
/** Chosen from cards during a round. Every one has three levels. */
export const perks={
 power:{name:'Harder hits',effect:'All damage +15%',add:{damage:.15}},
 eye:{name:'Sharp eye',effect:'Headshot damage +25%',add:{head:.25}},
 hands:{name:'Quick hands',effect:'Reload 20% faster',add:{haste:.2}},
 pouch:{name:'Deep pockets',effect:'Magazines hold 25% more',add:{magazine:.25}},
 lunch:{name:'Canteen lunch',effect:'Maximum health +20, and a full heal',add:{health:20}},
 blazer:{name:'Padded blazer',effect:'Take 12% less damage',add:{guard:-.12}},
 sprint:{name:'Sports day legs',effect:'Move 8% faster',add:{pace:.08}},
 wind:{name:'Second wind',effect:'Every kill restores 2 health',add:{leech:2}},
 lab:{name:'Chemistry club',effect:'Kills have a 10% chance to explode',add:{burst:.1}},
 ice:{name:'Iced Milo rounds',effect:'Shots slow zombies by 15%',add:{slow:.15}},
 bell:{name:'Extra-long bell',effect:'Your bell stuns 1.5 s longer',add:{stun:1.5}},
 prefect:{name:'Head prefect',effect:'Earn 20% more merits',add:{merits:.2}},
};
export const perkLevels=3;
/** Bought with saved merits, and kept for every later round. */
export const locker={
 fitness:{name:'Morning exercise',effect:'Start with +8 health',costs:[40,80,140,220,320],add:{health:8}},
 practice:{name:'Target practice',effect:'All damage +4%',costs:[50,100,170,260,380],add:{damage:.04}},
 bag:{name:'Bigger school bag',effect:'Carry 12% more ammo',costs:[40,80,140,220],add:{reserve:.12}},
 early:{name:'Early bird',effect:'Begin with an upgrade ready',costs:[160,360],add:{ready:1}},
 choice:{name:'Library card',effect:'Choose from four cards, not three',costs:[300],add:{cards:1}},
 key:{name:'Store room key',effect:'Start with the rotary repeater',costs:[500],add:{repeater:1}},
};
export const meritsFor={walker:1,runner:1,crawler:1,spitter:2,burster:2,guard:2,screamer:3,brute:5,titan:25};
/** Each win opens the next threat level: a tougher horde that pays more. */
export const threatLevels=5;
export const underThreat=(level,threat)=>({...level,harm:level.harm*(1+.07*threat+.015*threat**2),crowd:level.crowd*(1+.04*threat),score:level.score*(1+.25*threat),tough:1+.08*threat+.025*threat**2});
/** Merits that fill the bar for the next upgrade. */
export const meritsNeeded=level=>14+level*7;

const plain={damage:1,head:1,haste:1,magazine:1,reserve:1,health:0,guard:1,pace:1,leech:0,burst:0,slow:0,stun:0,merits:1,ready:0,cards:3,repeater:0};
/** Adds up everything owned. */
export function boostsFrom(taken={},owned={}){
 const total={...plain};
 for(const [list,levels] of [[perks,taken],[locker,owned]])for(const [id,{add}] of Object.entries(list))for(const [key,value] of Object.entries(add))total[key]+=value*(levels[id]??0);
 return total;
}
/** Merits and upgrades of one round. `boosts` is one object, updated in place. */
export function createProgress(owned={}){
 const taken={},boosts=boostsFrom(taken,owned);let level=0,filled=0,earned=0,pending=boosts.ready,part=0;
 return {
  taken,boosts,get level(){return level;},get pending(){return pending;},get earned(){return earned;},get share(){return filled/meritsNeeded(level);},
  get count(){return Object.values(taken).reduce((a,b)=>a+b,0);},
  /** Returns how many upgrades this made ready. */
  earn(amount){
   part+=amount*boosts.merits;const whole=Math.floor(part+1e-9);part-=whole;earned+=whole;filled+=whole;let ready=0;
   while(filled>=meritsNeeded(level)){filled-=meritsNeeded(level);level++;ready++;}
   pending+=ready;return ready;
  },
  /** Different cards that can still grow, in a new order each time. */
  deal(random){
   const pool=Object.keys(perks).filter(id=>(taken[id]??0)<perkLevels);
   for(let i=pool.length-1;i>0;i--){const k=Math.floor(random()*(i+1));[pool[i],pool[k]]=[pool[k],pool[i]];}
   return pool.slice(0,boosts.cards);
  },
  take(id){
   if(!pending||!perks[id]||(taken[id]??0)>=perkLevels)return false;
   pending--;taken[id]=(taken[id]??0)+1;Object.assign(boosts,boostsFrom(taken,owned));return true;
  },
  /** Nothing left to choose. */
  forfeit(){pending=0;},
 };
}
/** Saved merits and purchases. Anything unreadable starts afresh. */
export function createLocker(storage,key='clhs.outbreak.locker'){
 const whole=value=>Number.isFinite(value)&&value>0?Math.floor(value):0;let merits=0,open=0,threat=0;const owned={};
 try{const saved=JSON.parse(storage.getItem(key))??{};merits=whole(saved.merits);for(const id of Object.keys(locker))owned[id]=Math.min(locker[id].costs.length,whole(saved.owned?.[id]));open=Math.min(threatLevels,whole(saved.open));threat=Math.min(open,whole(saved.threat));}catch{/* Storage is optional. */}
 const save=()=>{try{storage.setItem(key,JSON.stringify({merits,owned,open,threat}));}catch{/* Storage is optional. */}};
 return {owned,get merits(){return merits;},cost:id=>locker[id].costs[owned[id]??0],
  /** Highest threat level opened, and the one in use. */
  get open(){return open;},get threat(){return threat;},setThreat(value){threat=Math.max(0,Math.min(open,value));save();},
  /** A win at the highest open level opens the next one. */
  won(at){if(at<open||open>=threatLevels)return false;threat=++open;save();return true;},
  add(amount){merits+=whole(amount);save();},
  buy(id){const cost=this.cost(id);if(cost===undefined||cost>merits)return false;merits-=cost;owned[id]=(owned[id]??0)+1;save();return true;}};
}
