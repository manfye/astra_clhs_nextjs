// Broad entrance crowns observed in the July 2022 gate photograph.
// Species, positions, dimensions and branching are interpretive, not surveyed.
export const entranceTrees=Object.freeze([
 {x:-30,z:-206,radius:.6,height:12.7,spread:9,seed:713},
 {x:-66.1,z:-197,radius:.45,height:13.8,spread:8.7,seed:829},
 // Frontage row seen in the 2022 wide view and official frontage photo.
 // Fitted beside the existing drive; exact count, positions and species are inferred.
 {x:-42,z:-119,radius:.38,height:12.1,spread:4.6,seed:1013},
 {x:-28,z:-119,radius:.42,height:13.4,spread:5.1,seed:1031},
 {x:-14,z:-119,radius:.32,height:11.6,spread:4.2,seed:1063},
 {x:28,z:-119,radius:.38,height:13.2,spread:4.9,seed:1091},
 {x:43,z:-119,radius:.35,height:12.3,spread:4.8,seed:1103},
 {x:58,z:-119,radius:.32,height:11.8,spread:4.3,seed:1123},
]);
export const entranceTreeObstacles=entranceTrees.map(t=>({x:t.x,z:t.z,w:t.radius*2,d:t.radius*2}));
