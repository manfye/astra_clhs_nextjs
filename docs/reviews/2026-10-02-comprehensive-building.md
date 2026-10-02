# Comprehensive building exterior pass

Replaced the obsolete low-rise cluster in the main browser runtime with an approximate five-storey exterior. Source: `data/references/online/2026-10-02-comprehensive-building.md`; location observations remain separately attributed in `data/comprehensive-building-location.json`. Original OSM features and IDs are preserved. This changes the runtime, not the Blender master or classic fallback.

The new massing includes a courtyard void, white grid, grey bands, blue-grey glazing and yellow accents. Dimensions, courtyard shape and repeated bay counts are inferred. A selectable exterior viewpoint is available. It is not an as-built reconstruction: the south edge is simplified, the heritage walkway and roof equipment/covering remain unfinished, and interiors are closed. No new upper-floor access is offered.

Only two legacy solid polygons are replaced. Existing connected rooms lie north of the replacement region. Shared imported geometry is retained if another mesh still uses it. Runtime tree placement exclusion is passed explicitly by the campus viewer; generic vegetation remains reusable. Geometry and materials use the existing disposal path.

Validation: typecheck, production build, navigation suite, main runtime navigation check (27 room entrances/exits), viewer suite and new focused comprehensive-building test passed. The latter covers obsolete polygon selection, exterior spawn, wall collision, open courtyard ray test, retained shared geometry and disposal. Desktop browser destination/render inspected. A vegetation fixture initially failed because exclusion was applied unconditionally; explicit caller configuration resolved it. No deployment or device performance proof.
