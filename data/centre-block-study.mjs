/** Central front block, proportioned from the official frontage photograph.
 * One photo pixel is taken as about 82 mm, calibrated on the model's existing
 * wing height. Every value is an estimate from photographs, not a survey.
 * See references/online/2026-12-24-photo-rebuild.md.
 */
export const centreBlock={
 x:7,front:-107.9,back:-102.56,base:.4,
 half:12,towerHalf:2.9,portalHalf:1.8,
 // Region of the earlier, wider study that this block replaces.
 oldMinX:-13.2,oldMaxX:27.2,
 storeys:[4.55,8.1],wingTop:12.66,shoulderTop:13.05,parapetTop:14.8,raisedHalf:9.2,
 middleWindows:{y:[5.66,7.4],spans:[[3.35,5.55],[6.1,8.2],[9.4,11.15]]},
 upperWindows:{y:[9.2,10.9],spans:[[3.2,4.5],[5,6.3],[6.8,8.1],[9.65,10.95]]},
 groundPiers:[[2.9,3.35],[5.35,5.95],[8.45,9.25],[11.1,12]],
 towerWindows:{offsets:[1.2],width:.96,rows:[[5.8,7.5],[9.3,10.95],[12.95,14.6]]},
 louvres:{y:[15.75,16.4],offsets:[-1.6,-.96,-.32,.32,.96,1.6]},
 // Half-width and top of each tower stage.
 crown:[[2.9,17.25],[2.3,17.75],[1.85,19],[1.45,19.45]],
 clock:{y:17.75,scale:.72},bells:{offset:2.36,y:17.62},
 letters:{top:14.2,step:1.45,scale:.86},
};
// Walking collision for the same block: masonry each side of the portal, then the
// back wall and two columns of each open gallery bay beside it.
const {x:X,half,portalHalf,back}=centreBlock;
const span=(x0,x1,z0,z1)=>({x:+((x0+x1)/2).toFixed(3),z:+((z0+z1)/2).toFixed(3),w:+(x1-x0).toFixed(3),d:+(z1-z0).toFixed(3)});
export const centreBlockObstacles=[
 span(X-half,X-portalHalf,-107.9,-102.3),span(X+portalHalf,X+half,-107.9,-102.3),
 span(-13,X-half,back-.2,-102.3),span(X+half,27,back-.2,-102.3),
 ...[-13,-9.1,19.2,23.1].map(x=>({x,z:-107.34,w:.36,d:.36})),
];
