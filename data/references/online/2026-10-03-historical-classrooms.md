# Historical classroom evidence — inspected 3 October 2026

Source: Nick Chan, [Back To Chung Ling High School on 020710](https://nickchan.net/back-to-chung-ling-high-school-on-020710/), published 6 July 2010, describing a return to his former school. This is historical evidence, not present-day room verification.

Direct photographs were successfully displayed in the Codex browser after the web reader returned cache misses:

- https://farm5.static.flickr.com/4098/4760186245_a914ed9a56_z.jpg — dark classroom interior with individual wooden desktops on narrow legs, blue chairs, a suspended ceiling fan, ceiling beams/grid, upper horizontal ventilation louvres and lower glazed louvres. Lower walls appear dark; exact paint colour cannot be established from the underexposed photograph. Desk count and exact room dimensions cannot be recovered reliably.
- https://farm5.static.flickr.com/4100/4760820420_59d5b33446_z.jpg — close-up of a blue `2TA4` room sign with white lettering on grey metal door/transom framing, horizontal louvres beside the doorway, and a light wall surround. The photograph does not establish where this classroom sits in the current model.

## Model comparison and decision

`blender/scripts/build_fine_campus.py` already generates ceiling fans, fluorescent diffusers and furniture in the front classroom bays. `blender/scripts/build_campus.py` already supplies blue chairs, wooden desktops and fans in the approximate Form 6 interiors. These photos corroborate the broad historical furniture vocabulary only; they do not validate those modeled room assignments, quantities or dimensions. Do not add duplicate fans, transfer the 2TA4 label to an arbitrary bay, or recolour every classroom from one dark photograph.

No photo was packaged in public assets. Photographs remain copyright their owner; no open reuse licence was established. This pass adds inspected architectural references and a specific unresolved room-location lead. No geometry changed.
