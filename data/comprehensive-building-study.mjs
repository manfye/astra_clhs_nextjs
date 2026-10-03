/** Photo/aerial-informed replacement study; every coordinate and height is inferred.
 * Source assessment: references/online/2026-10-02-comprehensive-building.md.
 * Original OSM ways 991613590/991613591 remain preserved in osm-campus.json.
 */
export const comprehensiveStudy={
 sourceOsmIds:[991613590,991613591],floors:5,floorHeight:4,base:.5,
 // Page 33 shows the charcoal western volume above the yellow-framed wing.
 // The single-storey step and its position are an interpretive fit, not a survey.
 lowerFloors:4,upperMaxX:2.24,
 outline:[[-56,-19],[56,-19],[56,-7],[-56,24]],
 courtyard:[[-44,-8],[16,-8],[16,-2],[-44,10]],
 galleryBack:[[-46,-10],[18,-10],[18,-.5],[-46,12.5]],
 replacementBounds:{minX:-63.5,maxX:65.5,minZ:-23,maxZ:25.5},
};
export function inReplacementArea(x,z){const b=comprehensiveStudy.replacementBounds;return x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ;}
export function isReplacedSolid(p){return p.length>3&&p.every(([x,z])=>inReplacementArea(x,z));}

// South-side heritage walkway, fitted approximately to the photographed frontage.
const span=Math.hypot(112,31),ux=112/span,uz=-31/span;
export const heritageWalkway={start:6,end:span-6,width:3.2,floor:.5,angle:Math.atan2(31,112)};
export function heritagePoint(t,offset){return {x:-56+ux*t-uz*offset,z:24+uz*t+ux*offset};}
export function heritageLocal(x,z){const dx=x+56,dz=z-24;return {t:dx*ux+dz*uz,offset:-dx*uz+dz*ux};}
export function heritageOpening(t){return Math.abs(t-span/2)<2||t<10||t>span-10;}
export const heritagePosts=Array.from({length:19},(_,i)=>8+i*(span-16)/18).filter(t=>Math.abs(t-span/2)>2);
export const heritageBalusters=Array.from({length:Math.floor((span-12)/.45)},(_,i)=>6+i*.45).filter(t=>!heritageOpening(t)&&heritagePosts.every(p=>Math.abs(p-t)>.32));
export const heritageObstacles=[...heritagePosts.map(t=>({...heritagePoint(t,3),w:.44,d:.44})),...heritageBalusters.map(t=>({...heritagePoint(t,3),w:.3,d:.3}))];
export function heritageFloorAt(x,z){const p=heritageLocal(x,z);return p.t>=6-1e-8&&p.t<=span-6+1e-8&&p.offset>=-1e-8&&p.offset<=3.4+1e-8?.5:null;}

// Approximate partial courtyard cover observed in aerial imagery; capture date unknown.
export const courtyardCanopy={roofY:16.95,supportY:16.73,rise:.65,minX:-20,maxX:16,northZ:-8,southIntercept:1.2,southSlope:-.2};

// Inferred composition from issue 37 page 33, not measured façade dimensions.
export const comprehensiveFacade={edge:2,yellowStart:.08,yellowEnd:.36,yellowBottom:4.5,yellowTop:16.5,darkStart:.48,darkEnd:.98,darkBottom:16.5,darkTop:20.5,blueAt:.58};
// Western recessed yellow balconies visible in the same exterior photograph.
export const comprehensiveBalconies={start:.88,end:.97,depth:2.2,floors:[1,2,3]};

// Two western roof banks observed in aerial imagery; installation documented April 2023.
// Individual module count, tilt, dimensions and supporting deck are interpretive.
export const comprehensiveSolar={
 roofY:20.73,deck:[[-44,-8],[-20,-8],[-20,5.2],[-44,10]],
 startX:-47,columns:24,spacingX:1.15,rowsZ:[-16.4,-7.2],
 modulesDeep:3,spacingZ:2.12,width:1.08,length:2.04,tilt:.07,
};
