# Lossless web derivatives

These GLBs are generated from `blender/game` for the web viewer. Original assets and Blender sources remain unchanged.

Run `npm run optimize:assets` to regenerate. This optional authoring command requires Python with Pillow and the `cwebp` executable. Normal `dev`/`build` commands do not require either: they use these checked derivatives when both source and derivative SHA-256 hashes match `manifest.json`, and otherwise copy the source asset.

The optimizer uses lossless WebP with `-exact`, preserves texture dimensions and metadata, verifies decoded RGBA equality, deduplicates identical binary chunks, and validates unchanged scene nodes, meshes, materials, accessors, skins, animations and non-image buffer bytes after serializing. Attribute and index streams use lossless meshoptimizer compression when that reduces size. The compressor decodes each changed stream and compares its bytes with the source. WebP images use `EXT_texture_webp`, supported by the bundled Three.js loader. Assets without savings use their original GLBs and have no derivative here.

Do not manually edit these binaries or hashes. Regenerate after source changes. Run `npm run test:performance` to verify the hashes, structural invariants, packaging fallbacks and navigation equivalence benchmark.

Texture encoding reduces transferred/stored bytes, not decoded texture resolution or GPU memory. No measured browser FPS gain is implied.
