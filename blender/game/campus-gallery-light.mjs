import * as THREE from 'three';

// Samples are in the campus coordinate system. See build_frontage_finish.py.
const size = [128, 32, 24];
const region = new THREE.Box3(new THREE.Vector3(-56, 0, -112), new THREE.Vector3(71, 15.5, -100.5));

/** Apply Blender's local sky-visibility bake to indirect PBR lighting. */
export function installGalleryLight(root, bytes) {
 if (bytes.length !== size[0] * size[1] * size[2]) throw new Error('Incomplete gallery lighting volume');
 const texture = new THREE.Data3DTexture(bytes, ...size);
 texture.name = 'Front galleries / baked sky visibility';
 texture.format = THREE.RedFormat;
 texture.minFilter = texture.magFilter = THREE.LinearFilter;
 texture.needsUpdate = true;

 root.updateMatrixWorld(true);
 const materials = new Set();
 const bounds = new THREE.Box3();
 root.traverse(mesh => {
  if (!mesh.isMesh || !mesh.visible || mesh.isInstancedMesh || mesh.userData.skipGalleryBake) return;
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  if (!bounds.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld).intersectsBox(region)) return;
  for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
   if (material.isMeshStandardMaterial && !material.transmission && !material.galleryVisibility) materials.add(material);
  }
 });
 if (!materials.size) { texture.dispose(); return; }
 for (const material of materials) {
  const prior = material.onBeforeCompile;
  const priorKey = material.customProgramCacheKey();
  // disposeObject discovers textures on materials, including this shared volume.
  material.galleryVisibility = texture;
  const isGalleryWall = material.name === 'Game / Material_401';
  material.customProgramCacheKey = () => priorKey + '/gallery-skylight-v2/' + isGalleryWall;
  material.onBeforeCompile = function(shader, renderer) {
   prior.call(this, shader, renderer);
   shader.uniforms.galleryVisibility = {value: texture};
   shader.vertexShader = 'varying vec3 vGalleryPosition;\n' + shader.vertexShader.replace(
    '#include <project_vertex>', `#include <project_vertex>
     vec4 galleryPoint = vec4(transformed, 1.0);
     #ifdef USE_INSTANCING
      galleryPoint = instanceMatrix * galleryPoint;
     #endif
     vGalleryPosition = (modelMatrix * galleryPoint).xyz;`);
   shader.fragmentShader = 'uniform highp sampler3D galleryVisibility;\nvarying vec3 vGalleryPosition;\n' + shader.fragmentShader.replace(
    '#include <aomap_fragment>', `#include <aomap_fragment>
     vec3 grid = (vGalleryPosition - vec3(-56.0, 0.0, -112.0)) * vec3(1.0, 2.0, 2.0);
     vec3 limits = vec3(127.0, 31.0, 23.0);
     if (all(greaterThanEqual(grid, vec3(0.0))) && all(lessThanEqual(grid, limits))) {
      vec3 edge = min(grid, limits-grid);
      float weight = smoothstep(0.0, 1.5, min(edge.x, edge.z));
      // The bell passage is cut after export. Leave its open route out of the bake.
      float passage = smoothstep(0.8, 2.0, abs(vGalleryPosition.x + 13.55));
      weight *= mix(passage, 1.0, smoothstep(3.4, 4.3, vGalleryPosition.y));
      float sky = texture(galleryVisibility, (grid+0.5)/(limits+1.0)).r;
      float ambient = mix(1.0, 0.40+0.60*sky, weight * smoothstep(0.0, 1.5, limits.y-grid.y));
      reflectedLight.indirectDiffuse *= ambient;
      reflectedLight.indirectSpecular *= ambient;
     }`);
   if (isGalleryWall) {
    // The shared legacy plaster also appears elsewhere. Tint only the field-
    // facing ground-floor wall at its Blender ray-tested depth.
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
     bool sideGallery = (vGalleryPosition.x > -54.5 && vGalleryPosition.x < -5.0)
                     || (vGalleryPosition.x > 19.0 && vGalleryPosition.x < 66.5);
     if (sideGallery && abs(vGalleryPosition.z + 102.375) < 0.03 && vGalleryPosition.y < 4.08) {
      float upperPaint = smoothstep(1.575, 1.59, vGalleryPosition.y);
      diffuseColor.rgb *= mix(vec3(1.24,0.88,0.54),vec3(1.16,1.02,0.83),upperPaint);
     }`);
   }
  };
  material.needsUpdate = true;
 }
}
