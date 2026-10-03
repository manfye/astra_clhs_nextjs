// User-identified front-block connection to the bell courtyard, 3 October 2026.
// The passage width and exact alignment within the existing doorway are approximate.
export const bellPassage={minX:-14.15,maxX:-12.95,minZ:-103,maxZ:-89.5,floor:.5,ceiling:3.4};
export function inBellPassage(x,z,inset=0){const p=bellPassage;return x>p.minX+inset&&x<p.maxX-inset&&z>p.minZ&&z<p.maxZ;}
