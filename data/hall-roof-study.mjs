// Photo-informed finish on the existing approximate hall envelope, not a survey.
// Source: LE NAM roofing catalogue, printed page 15; capture date unknown.
export const hallRoofStudy={centerX:7,minZ:-94.5,maxZ:-47.5,halfWidth:13,eaveY:12.337,ridgeY:15.771,seamSpacing:.6};
// Existing front corridor spans. Pale sheeting is fitted above their retained slab.
export const frontageRoofStudy=[{minX:-54,maxX:-13},{minX:-13,maxX:27},{minX:27,maxX:66}].map(span=>({...span,minZ:-106.8,maxZ:-92.5,surfaceY:12.36}));
