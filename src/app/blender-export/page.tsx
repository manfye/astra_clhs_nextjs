'use client';
import './export.css';
import {useRef,useState} from 'react';

export default function BlenderExport(){
 const host=useRef<HTMLDivElement>(null),working=useRef(false);
 const [busy,setBusy]=useState(false),[status,setStatus]=useState('');
 async function run(){
  if(working.current||!host.current)return;
  working.current=true;setBusy(true);setStatus('Building the campus snapshot…');
  let scene:ReturnType<typeof import('../../components/scene').createScene>|undefined;
  try{
   const {createScene}=await import('../../components/scene');
   if(!host.current)return;
   scene=createScene(host.current,()=>{});
   const binary=await scene.exportBlender();
   setStatus('Saving geometry and textures…');
   const response=await fetch('/api/blender-export',{method:'POST',body:binary,headers:{'Content-Type':'model/gltf-binary'}});
   if(!response.ok)throw new Error(await response.text());
   setStatus('Snapshot saved to blender/source/current-campus.glb.');
  }catch(error){setStatus(error instanceof Error?error.message:'The export could not finish. Try again.');}
  finally{scene?.dispose();working.current=false;setBusy(false);}
 }
 return <main className="export-page">
  <a href="/">← Campus explorer</a>
  <h1>School model for Blender</h1>
  <p>Download the full campus with its textures in one compressed GLB.</p>
  <a className="model-download" href="/campus/chung-ling-school.glb" download>Download school model</a>
  {process.env.NODE_ENV==='development'&&<section>
   <h2>Local scene snapshot</h2><button onClick={run} disabled={busy}>{busy?'Exporting…':'Export current scene'}</button>
   <p role="status">{status}</p><div ref={host} hidden={!busy} className="export-viewport"/>
  </section>}
 </main>;
}
