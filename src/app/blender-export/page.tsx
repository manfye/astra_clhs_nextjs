'use client';
import {useRef,useState} from 'react';
import {createScene} from '../../components/scene';
export default function BlenderExport(){
 const host=useRef<HTMLDivElement>(null);const [status,setStatus]=useState('Ready to export current campus for Blender.');
 async function run(){
  if(!host.current)return;
  setStatus('Building complete campus snapshot…');
  const api=createScene(host.current,()=>{});
  try{
   const binary=await api.exportBlender();
   setStatus('Saving geometry and textures…');
   const response=await fetch('/api/blender-export',{method:'POST',body:binary,headers:{'Content-Type':'model/gltf-binary'}});
   if(!response.ok)throw new Error(await response.text());
   setStatus('Saved: blender/source/current-campus.glb');
  }catch(error){setStatus(String(error));}finally{api.dispose();}
 }
 return <main style={{padding:24}}><h1>Blender campus snapshot</h1><p role="status">{status}</p><button onClick={run} style={{padding:16}}>Export current campus</button><div ref={host} style={{width:800,height:500,maxWidth:'100%'}}/></main>;
}
