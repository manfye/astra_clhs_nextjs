/** Fingerprints of the models that decide what can be seen from where. */
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const files=['campus/campus-game.glb','frontage/centre-block.glb','school/secondary-facades.glb','school/walk-detail.glb','school/planting.glb','school/air-itam-setting.glb','school/neighbourhood.glb','academic/gallery-details.glb','academic/courtyard-finishes.glb','academic/courtyard-branches.glb','vegetation/placements.json','campus/navigation.json'];
export const sightSources=()=>Object.fromEntries(files.map(file=>[file,createHash('sha256').update(fs.readFileSync(new URL('../blender/game/'+file,import.meta.url))).digest('hex').slice(0,16)]));
