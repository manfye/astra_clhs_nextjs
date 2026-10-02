# Courtyard gallery refinement

Replaced continuous inner walls with recessed galleries, parapets, supporting columns and glazing. Added court paving to cover obsolete grass and ground markings. Dimensions and panel repetition are approximate; the 2022 bulletin supplies architectural character, not measured plans.

A new courtyard camera view exposes these details. Walking still starts safely at the exterior heritage walkway; collision boundaries are unchanged. The ray regression uncovered inward masonry faces oriented incorrectly due to hole winding. The hole order is now explicitly opposite the outer ring. Tests check the visible recessed wall, parapet front and open space above the paved court, alongside previous resource and route assertions.

Typecheck, viewer suite and production build passed. The focused comprehensive-building test and production build were rerun after the paving/glazing changes. Desktop rendered inspection completed. This is a developing approximation, with roof structures and interiors still incomplete.

## Coincident floor-edge correction

The initial courtyard screenshot showed jagged material bands at every floor. A horizontal ray at (−35, 4.62, −5) hit two separate meshes at the same distance: the concrete slab and white parapet occupied the same vertical face. Added a regression that reproduced this (two visible surfaces instead of one), then moved the parapet base above the 0.23 m slab without changing its top height. The test now passes, and the same browser viewpoint shows clean floor edges in `2026-10-02-courtyard-clean-edges.jpg`. Focused geometry/route tests, typecheck and production build passed. Navigation semantics did not change.
