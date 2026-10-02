# Main gate detail review

Reference and uncertainty: `data/references/online/2026-10-02-gate.md`.

Replaced solid-looking gold leaves with instanced black vertical bars, dark perimeter rails and gold diagonal bands. Added original vector exit and B plaques plus a geometric no-entry disc. The overview frames the full gate on desktop and portrait screens. No new obstacle extends into the existing central route. Legacy source buffers remain owned by the loaded scene and are disposed with it; hidden leaf batches are not rendered.

Validation passed: typecheck, viewer tests, navigation tests, production build and whitespace check. New regression checks isolate gate leaves from matching materials elsewhere, inspect each bar instance's route clearance, and verify material/texture/geometry cleanup. Browser review checked desktop and 390 × 844 portrait framing, entered/exited walking at the gate, and reported no console errors. Saved desktop image: `2026-10-02-gate-details.jpg`. No deployment or physical-device performance claim.
