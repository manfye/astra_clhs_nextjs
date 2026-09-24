/** Camera poses and safe ground-floor starts; all positions are approximate. */
export const destinations = [
 {id:'wide',name:'Whole campus',position:[230,230,-330],target:[0,6,-20],spawn:[7,-119]},
 {id:'gate',name:'Front gate',position:[-48,5,-226],target:[-48,2,-205],spawn:[-48,-210]},
 {id:'near',name:'Clock-tower frontage',position:[7,7,-140],target:[7,8,-105],spawn:[7,-119]},
 {id:'middle',name:'Inside dewan',position:[7,2,-91],target:[7,4,-55],spawn:[7,-91]},
 {id:'mirror-view',name:'Mirror foyer',position:[7,2.08,-104],target:[7,2.15,-100.19],spawn:[7,-104]},
 {id:'bell-view',name:'Bell courtyard',position:[-30,2.08,-77],target:[-30,5,-70],spawn:[-30,-77]},
 {id:'cars-view',name:'Form 6 car park',position:[-2,5.5,70],target:[-16,1.3,77],spawn:[-2,70]},
 {id:'field-view',name:'Football field',position:[44,2.16,-164],target:[59,1.6,-164],spawn:[44,-164]},
 {id:'court-view',name:'Basketball court',position:[-28.78,1.9,124.9],target:[-38.55,3.05,128.55],spawn:[-28.78,124.9]},
];
export const tourStops=['gate','near','middle','bell-view'];
export function nearestDestination(x,z){return destinations.slice(1).reduce((best,d)=>Math.hypot(x-d.spawn[0],z-d.spawn[1])<Math.hypot(x-best.spawn[0],z-best.spawn[1])?d:best);}
