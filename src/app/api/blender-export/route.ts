import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
export async function POST(request:Request){
 if(process.env.NODE_ENV!=='development')return new Response('Development export only',{status:403});
 if(!['http://localhost:3000','http://127.0.0.1:3000'].includes(request.headers.get('origin')||''))return new Response('Same-origin export only',{status:403});
 const buffer=await request.arrayBuffer();
 if(buffer.byteLength<12||buffer.byteLength>200_000_000||new DataView(buffer).getUint32(0,true)!==0x46546c67)return new Response('Invalid GLB',{status:400});
 const folder=path.join(process.cwd(),'blender','source');await mkdir(folder,{recursive:true});
 await writeFile(path.join(folder,'current-campus.glb'),Buffer.from(buffer));
 return Response.json({saved:true,bytes:buffer.byteLength});
}
