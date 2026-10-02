# Stepped comprehensive building silhouette

Re-inspected the full-resolution exterior photograph on Chung Ling Voice issue 37 page 33. It shows the charcoal western volume rising above the yellow-framed eastern wing. The previous uniformly five-storey reconstruction contradicted that silhouette.

The model now keeps five storeys on the west and four on the east. The exact one-storey difference and transition at local x=2.24 are interpretive, not surveyed. Upper floor slabs and walls are generated from clipped, closed wing polygons. This leaves capped ends at the roof step without filling the courtyard notch. Exterior windows, courtyard glazing, rails and columns follow the reduced upper-storey extent. Repeated lower-storey elements still share instanced batches.

The aerial-informed partial canopy now meets the lower roof level, with support height defined in the study data. Its height, materials and relationship to the upper galleries remain inferred. Ground-level collision boundaries and inaccessible upper floors are unchanged.

Validation: typecheck, complete viewer checks, production build and diff whitespace check passed. New ray checks prove distinct 20.73/16.73 roof surfaces, a closed vertical step wall, an open courtyard notch, and canopy visibility from below. Browser inspection covered the facade, oblique overhead exterior and courtyard destinations. Screenshot: `2026-10-02-stepped-comprehensive.jpg`. These are local checks, not deployment proof.

Remaining fidelity work includes the western recessed yellow balconies, ground-level grey volume/parking context and finer facade proportions. Current geometry is an approximate exterior study.
