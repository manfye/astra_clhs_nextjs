/** Restore the original normal images in place, preserving per-material UV transforms. */
export async function loadCampusRelief(scene,url,expectedBytes,disposed){
 const response=await fetch(url);
 if(!response.ok)throw new Error('Could not load the campus surface detail');
 const blob=await response.blob();
 if(blob.size!==expectedBytes)throw new Error('Incomplete campus surface detail');
 if(disposed())return;
 const groups=new Map();
 scene.traverse(mesh=>{
  for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
   const texture=mat?.normalMap,range=texture?.userData.campusRelief;
   if(!range)continue;
   const [offset,size]=range;
   if(!groups.has(offset))groups.set(offset,{size,textures:new Set()});
   groups.get(offset).textures.add(texture);
  }
 });
 await Promise.all(Array.from(groups,async([offset,{size,textures}])=>{
  const obj=URL.createObjectURL(blob.slice(offset,offset+size,'image/webp'));
  try{
   const image=new Image();image.src=obj;await image.decode();
   if(disposed())return;
   for(const texture of textures){
    texture.dispose();texture.image=image;texture.needsUpdate=true;
   }
  }finally{URL.revokeObjectURL(obj);}
 }));
}
