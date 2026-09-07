import * as THREE from 'three';
/** Subtle procedural surface variation; no third-party photographs are used as textures. */
export function detailSurfaces(root:THREE.Object3D){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const ctx=canvas.getContext('2d')!;const pixels=ctx.createImageData(256,256);let seed=731;for(let i=0;i<pixels.data.length;i+=4){seed=(seed*16807)%2147483647;const value=190+Math.floor(seed/2147483647*60);pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=value;pixels.data[i+3]=255;}ctx.putImageData(pixels,0,0);
 const grain=new THREE.CanvasTexture(canvas);grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.repeat.set(5,5);
 const seen=new Set<THREE.Material>();root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const materials=Array.isArray(o.material)?o.material:[o.material];for(const m of materials){if(seen.has(m))continue;seen.add(m);if(m instanceof THREE.MeshStandardMaterial&&!m.map&&!m.transparent&&m.metalness<.5){m.bumpMap=grain;m.bumpScale=.025;m.roughness=.9;m.needsUpdate=true;}}});
 return ()=>grain.dispose();
}
