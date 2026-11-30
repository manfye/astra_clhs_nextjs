// Read the original placements in the same order as the runtime canopy batches.
import {readFileSync} from 'node:fs';
import {campusCrownShapes} from '../game/campus-crown-shapes.mjs';
const data=JSON.parse(readFileSync(new URL('../game/vegetation/placements.json',import.meta.url)));
process.stdout.write(JSON.stringify(campusCrownShapes(data.canopies)));
