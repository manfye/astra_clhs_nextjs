# Performance pass 3 — stationary walking and reflections

## Changes

- Walking no longer keeps the render loop running merely because the mode is open. Held keyboard controls, touch movement, floor-height settling and pointer look wake or maintain the loop as needed. The final stationary frame is retained.
- Bell interactions explicitly wake rendering and keep their six-second animation alive even when walking is exited. Visible mirror animation and active games continue updating.
- Low detail uses a 256 × 256 reflection target without MSAA, versus the existing 512 × 512 four-sample High target. Low stationary reflections refresh at up to 30 Hz; any camera change bypasses the limit immediately. High retains every-frame reflection updates.
- Added mirror-pass counters to the existing rendering diagnostics.

## Evidence

At the football-field destination with walking enabled and no visitor input:

- Before: 37 → 5,609 frames/ticks over 55.616 seconds: **5,572 unnecessary idle frames**.
- After settling: **81 → 81 frames and ticks over 28.942 seconds**. The renderer and animation callbacks both slept.

These are local production-browser observations, not a power-consumption or physical-device FPS benchmark. Optional asset completions and user input may correctly trigger additional frames.

The reflection-budget test produces 30 renders from 60 stationary callbacks over one second in Low detail. Camera changes refresh immediately, and High refreshes every callback. The Low target has 75% fewer pixels; this does not imply a measured 75% reduction in total GPU cost.

## Validation

Passed: production build, typecheck, procedural and detailed navigation checks, lighting checks, viewer regression tests and `git diff --check`.

New tests cover keyboard/touch demand and release, focus loss, idle state, bell wake-up, bell continuation after walk exit, animation completion, mirror activity and departure, and quality invalidation. Browser checks verified stopped stationary walking, Low reflection with the animated student, and bell wake-up followed by walking exit. Geometry, source assets and collision boundaries were unchanged.
