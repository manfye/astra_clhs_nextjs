import {heritagePoint} from '../../data/comprehensive-building-study.mjs';
const heritageStart=heritagePoint(10,1.6),heritageLook=heritagePoint(45,1.6);
import {walkwayPoint} from '../../data/form6-walkway-study.mjs';
const walkwayStart=walkwayPoint(7.65,-19.5),walkwayLook=walkwayPoint(7.65,5);
/** Camera poses and safe ground-floor starts; all positions are approximate. */
export const destinations = [
 {id:'wide',name:'Whole campus',position:[230,230,-330],target:[0,6,-20],spawn:[7,-119]},
 {id:'gate',portraitFov:110,name:'Front gate',position:[-46,5.2,-240],target:[-48,3.8,-215],spawn:[-48,-210],walkTarget:[7,-105]},
 {id:'near',portraitFov:72,name:'Clock-tower frontage',position:[2.5,2.35,-174],target:[7,8.2,-105],spawn:[7,-119]},
 {id:'hills',portraitFov:68,name:'Penang hills from the field',position:[30,3.1,-166],target:[-85,15,-189],spawn:[30,-166]},
 {id:'entrance-detail',name:'Clock-tower entrance',portraitFov:76,position:[16,2,-124],target:[7,4.58,-108.5],spawn:[16,-124]},
 {id:'discipline-room',name:'Discipline Room',position:[29.7,2.08,-101.4],target:[29,1.75,-92],spawn:[29.7,-101.4]},
 {id:'front-stairs',name:'Front staircase · study',noteViewOnly:true,portraitFov:76,position:[-10.6,2.08,-104.9],target:[-3,2.5,-104.2],spawn:[-8.4,-104.9]},
 {id:'first-floor-gallery',name:'First-floor corridor · front block',noteViewOnly:true,floor:4.2,portraitFov:72,position:[-7,5.88,-104.6],target:[-30,5.1,-105.6],spawn:[-7,-104.6]},
 {id:'front-classroom',name:'Front classroom',position:[-42.6,2.09,-101.25],target:[-42.6,1.75,-93.4],spawn:[-42.6,-101.25]},
 {id:'front-gallery',name:'Front classroom gallery',position:[46,1.95,-114],target:[34,2.7,-103.5],spawn:[46,-114]},
 {id:'middle',name:'Inside dewan',position:[7,2,-91],target:[7,4,-55],spawn:[7,-91]},
 {id:'hall-gallery',name:'Hall gallery · 愛吾鍾靈',noteViewOnly:true,portraitFov:82,position:[7,2.16,-63.3],target:[7,4.65,-94.8],spawn:[7,-63.3],walkLookHeight:4.65},
 {id:'mirror-view',name:'Mirror foyer',position:[7,2.08,-104],target:[7,2.15,-100.19],spawn:[7,-104]},
 {id:'memorial-view',portraitFov:72,name:'Memorial · foyer study',position:[7,2.15,-96],target:[7,2.05,-99.7],spawn:[7,-96]},
 {id:'hall-roof',name:'Huai Ze Hall · roof study',position:[55,45,-120],target:[7,9,-73],spawn:[-18,-84]},
 {id:'hall-side',name:'Huai Ze Hall · courtyard side',position:[-32,5,-91],target:[-4,5.8,-74],spawn:[-18,-84]},
 {id:'west-academic',portraitFov:76,name:'West academic courtyard · study',position:[-30,3,-74],target:[-51,7,-57],spawn:[-35,-56]},
 {id:'east-academic',landscapeFov:64,portraitFov:79,name:'East academic courtyard · study',position:[39,3,-61],target:[62,6.1,-48],spawn:[39,-65.6]},
 {id:'academic-roofs',portraitFov:100,name:'Academic roofs & courtyards · study',position:[110,60,-120],target:[5,10,-58],spawn:[39,-65.6]},
 {id:'bell-passage',name:'Passage to bell courtyard',position:[-13.55,2.18,-107],target:[-13.55,2.18,-89],spawn:[-13.55,-104.6]},
 {id:'bell-view',name:'Bell courtyard',portraitFov:64,position:[-46,2.05,-78],target:[-30,6.1,-70],spawn:[-37.4,-73.8],walkLookHeight:5.6},
 {id:'amphitheatre-view',name:'Amphitheatre · historical study',position:[40,3.5,-73],target:[40,1,-59],spawn:[40,-73]},
 {id:'form6-walkway',name:'Form 6 covered walkway · study',position:[walkwayStart.x,2.1,walkwayStart.z],target:[walkwayLook.x,2.05,walkwayLook.z],spawn:[walkwayStart.x,walkwayStart.z]},
 {id:'comprehensive-facade',name:'Comprehensive building · façade',position:[-10,28,110],target:[0,10,2],spawn:[heritageStart.x,heritageStart.z]},
 {id:'comprehensive-court',name:'Comprehensive courtyard · study',position:[-34,14,0],target:[-18,11,-8],spawn:[heritageStart.x,heritageStart.z]},
 {id:'heritage-walkway',name:'Heritage walkway · study',position:[heritageStart.x,2.1,heritageStart.z],target:[heritageLook.x,2.1,heritageLook.z],spawn:[heritageStart.x,heritageStart.z]},
 {id:'comprehensive-view',name:'Comprehensive building · exterior study',position:[-95,40,58],target:[-7,10,0],spawn:[-64,28]},
 {id:'cars-view',name:'Form 6 car park',position:[-2,5.5,70],target:[-16,1.3,77],spawn:[-2,70]},
 {id:'form6-roof',portraitFov:98,name:'Form 6 · roof and windows study',position:[-16,19,106],target:[-56,6,80],spawn:[-2,70]},
 {id:'field-view',name:'Football field',position:[44,2.16,-164],target:[59,1.6,-164],spawn:[44,-164]},
 {id:'court-view',name:'Basketball court',position:[-28.78,1.9,124.9],target:[-38.55,3.05,128.55],spawn:[-28.78,124.9]},
];
// Only public sources are offered in the map. Dates in the labels distinguish
// historical views from later uploads whose capture dates are unknown.
export const referencePhotos=[
 {places:['near','entrance-detail','front-gallery','field-view'],label:'Field and clock tower · school photo',url:'https://wp.clhs.edu.my/wp-content/uploads/2025/04/clhsimage.jpg'},
 {places:['gate'],label:'Main gate photo · July 2022',url:'https://commons.wikimedia.org/wiki/File:Chung_Ling_High_School_gate_(220723).jpg'},
 {places:['east-academic','amphitheatre-view'],label:'Amphitheatre photo · 2006',url:'https://commons.wikimedia.org/wiki/File:CLHS_Amphitheatre.JPG'},
 {places:['bell-view','west-academic'],label:'Bell garden photo · uploaded 2025',url:'https://commons.wikimedia.org/wiki/File:Photo_6246609815967221692_y.jpg'},
 {places:['form6-walkway'],label:'Form 6 corridor photo · uploaded 2025',url:'https://commons.wikimedia.org/wiki/File:Photo_6246609815967221679_y.jpg'},
 {places:['memorial-view'],label:'Memorial photo · uploaded 2025',url:'https://commons.wikimedia.org/wiki/File:Photo_6246609815967221662_y.jpg'},
 {places:['academic-roofs','hall-roof'],label:'School roof photo · catalogue, page 15',url:'https://lenam.com.my/wp-content/uploads/2024/02/LE-NAM_Roofing-Catalogue.pdf#page=15'}
];
export const tourStops=['gate','near','middle','bell-view','amphitheatre-view','form6-walkway'];
const walkingDestinations=destinations.slice(1);
// New camera views must not change the storage area of notes pinned earlier.
export const noteLandmarks=walkingDestinations.filter(d=>!d.noteViewOnly).filter((d,i,all)=>
 all.findIndex(e=>e.spawn[0]===d.spawn[0]&&e.spawn[1]===d.spawn[1])===i);
/** Places on the visitor's own storey. */
export const walkingPlaces=upstairs=>walkingDestinations.filter(d=>(d.floor!==undefined)===upstairs);
export function nearestDestination(x,z,candidates=walkingDestinations){return candidates.reduce((best,d)=>Math.hypot(x-d.spawn[0],z-d.spawn[1])<Math.hypot(x-best.spawn[0],z-best.spawn[1])?d:best);}
