# Uniformed student game asset

**Current model:** `student-game.glb` is now sculpted by `node scripts/build-student.mjs` (about 38,000 triangles, 4 materials, vertex colours, no textures). It keeps the original skeleton and idle movement. The Blender files, preview image and notes below describe the earlier version, and rebuilding from Blender would replace the new figure.

Original generic student, approximately 1.71 m tall, facing glTF +Z. This is an anatomical modeling study, not a scan or a real person's likeness.

- `student-character.blend`: editable 14 mesh batches, 16-bone skeleton, vertex weights, breathing and head-and-arm idle animation and studio camera.
- `student-game.glb`: rigged game asset, approximately 1.2 MB / 33,111 triangles. Standard PBR materials and an embedded fabric normal texture.
- `student-preview.png`: Blender Cycles inspection render.
- `validation.json`: structural checks of the actual exported GLB.
- `integration-validation.json`: checks the character placed in the new detailed campus master, including full vertex weight coverage.

White short-sleeved shirt, collar, chest pocket, placket, buttons and seams; green shorts and belt; shaped limbs, fingers, face and short hair; white socks and black school shoes. Swept hair locks, shaped eyelids and lips, pupil highlights, pocket stitching and a pen clip refine the close mirror view. Skin volumes are joined and smoothed to remove separate limb caps. The body is rigged with segment weights; vigorous shoulder, knee and elbow deformation needs dedicated cleanup before action animation. This is not a production-finished photoreal character.

Rebuild with Blender background mode and `blender/scripts/build_student_character.py`. This regenerates the standalone assets. Then run `blender/scripts/integrate_student_character.py` to create `../../chung-ling-campus-character.blend` from the preserved surfaces master. The integration script refuses to replace that master unless `-- --replace-generated` is explicitly supplied; preserve any manual edits first.

The combined campus preview loads the character separately, animates its idle and shows it only through the live mirror. It was visually checked in the local browser. The user-facing website has not been changed or deployed by this asset pass.
