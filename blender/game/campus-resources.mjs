/** Dispose shared scene resources once, including nested material textures. */
export function disposeObject(root,releasedTextures=new Set()){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geometries.add(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[])materials.add(m);});
 for(const m of materials){for(const v of Object.values(m))if(v?.isTexture)textures.add(v);m.dispose();}
 for(const g of geometries)g.dispose();for(const t of textures)if(!releasedTextures.has(t)){releasedTextures.add(t);t.dispose();}
}
/** A failed optional resource can be retried, without parallel duplicate loads. */
export function optionalTask(run,onError=()=>{}){
 let pending=null,done=false,attempted=false;
 return {get attempted(){return attempted;},get done(){return done;},get pending(){return !!pending;},load(){if(done)return Promise.resolve();if(pending)return pending;attempted=true;pending=Promise.resolve().then(run).then(()=>{done=true;}).catch(onError).finally(()=>{pending=null;});return pending;}};
}
