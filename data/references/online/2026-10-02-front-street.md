# Front street context — 2 October 2026

Uses the directly inspected July 2022 gate photo documented in `2026-10-02-gate.md`: [*angys*, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:Chung_Ling_High_School_gate_(220723).jpg). It shows asphalt, dashed road markings, a roadside pavement edge and drainage near the gate. No source photograph is packaged as a texture.

The saved OSM extract `data/osm-campus.json` provides campus/building information but no road centreline. Therefore `data/front-street-study.mjs` explicitly marks this setting approximate and stores its source link separately. The straight 225 m × 16 m strip, two dashed separator rows, pavement widths, drainage spacing and elevation are interpretive. They must not be treated as a surveyed road alignment, lane count or current traffic plan. No street name, directional arrows, traffic simulation or change to the school boundary is asserted.

The surface is aligned to the existing approximate gates. Pavement and kerbs omit both gate openings; low aprons join their current platform levels. The existing school walking boundary remains authoritative, so the exterior road is visual context, not newly accessible ground. OSM attribution and all original IDs/data remain intact.

The procedural asphalt uses deterministic grain and mipmapping. Browser review corrected initial aliasing and a grass gap at the apron join. Further context work requires evidence for the real roadside trees, buildings and pavement arrangement.

## November 2026 daylight and walking review

The July 2022 photograph shows a faded warm-grey street outside the gate. The Blender kit now includes a separate street colour texture. The 384 × 384 map supplies the faded base colour and reuses the driveway's 768 × 768 relief and roughness images. The material covers the exterior road and both adjoining aprons. The campus driveways keep their original finish.

On a copy of the photograph scaled to 1100 × 825, the sunlit road crop starting at (570, 707), 45 × 23 pixels, had median RGB (146, 137, 119). The 45 × 20 pixel road crop at (450, 556) in the fixed 1000 × 680 daylight render changed from (68, 71, 76) to (148, 136, 118). The different lighting and camera exposures make these values visual references, not measured pavement reflectance.

The gate overview faces the entrance from outside. Entering walking mode now starts at the same saved location facing the clock tower. The map links directly to the gate photograph. [Matched explorer views](../../../docs/reviews/2026-11-30-gate-arrival.jpg)
