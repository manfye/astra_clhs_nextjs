// Broad entrance crowns observed in the July 2022 gate photograph.
// Species, positions, dimensions and branching are interpretive, not surveyed.
export const entranceTrees=Object.freeze([
 {x:-30,z:-206,radius:.6,height:12.7,spread:9,seed:713},
 {x:-66.1,z:-197,radius:.45,height:13.8,spread:8.7,seed:829},
]);
export const entranceTreeObstacles=entranceTrees.map(t=>({x:t.x,z:t.z,w:t.radius*2,d:t.radius*2}));
