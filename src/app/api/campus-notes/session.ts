import {createHash, createHmac, randomUUID, timingSafeEqual} from 'node:crypto';
import {get, list, put} from '@vercel/blob';

const limit=3;
const cookieName='campus_notes_session';
const privateFiles={access:'private',contentType:'application/json',addRandomSuffix:false} as const;
const sessionHeaders={'Cache-Control':'private, no-store'};
const token=()=>process.env.CAMPUS_NOTES_BLOB_READ_WRITE_TOKEN!;
const signature=(id:string)=>createHmac('sha256',token()).update('campus-notes-session/'+id).digest('hex');
const sessionKey=(id:string)=>createHash('sha256').update(id).digest('hex');
const slotPath=(key:string,slot:number)=>`guest-notes/v2/${key}/${slot}.json`;

type Note={id:string,area:string,spot:string,date:string,text:string,name:string,year:string,x:number,y:number,z:number,wall?:{nx:number,nz:number}};

export function readSession(request:Request){
  const value=request.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  const match=value?.match(/^([0-9a-f-]{36})\.([0-9a-f]{64})$/);
  return match&&timingSafeEqual(Buffer.from(match[2]),Buffer.from(signature(match[1])))?sessionKey(match[1]):null;
}

async function occupied(key:string){
  const page=await list({token:token(),prefix:'guest-notes/v2/'+key+'/',limit});
  return page.blobs;
}

export async function sessionStatus(request:Request){
  const key=readSession(request);
  if(key)return Response.json({remaining:limit-(await occupied(key)).length},{headers:sessionHeaders});
  const id=randomUUID();
  const secure=new URL(request.url).protocol==='https:'||process.env.VERCEL==='1';
  return Response.json({remaining:limit},{headers:{...sessionHeaders,
    'Set-Cookie':cookieName+'='+id+'.'+signature(id)+'; Path=/api/campus-notes; HttpOnly; SameSite=Strict'+(secure?'; Secure':'')}});
}

// The landmark index is prepared first. A private, create-only note in one of
// three fixed slots both commits the post and consumes its allowance atomically.
// An interrupted or competing index write cannot publish an extra note.
export async function publish(key:string,note:Note){
  for(let attempt=0;attempt<=limit;attempt++){
    const slots=await occupied(key);
    const saved=await Promise.all(slots.map(async slot=>{
      const file=await get(slot.url,{token:token(),access:'private',useCache:false});
      if(file?.statusCode!==200)throw Error('Note could not be read');
      return await new Response(file.stream).json() as Note;
    }));
    const duplicate=saved.find(n=>n.id===note.id);
    if(duplicate){
      const same=duplicate.text===note.text&&duplicate.name===note.name&&duplicate.year===note.year&&duplicate.x===note.x&&duplicate.z===note.z&&
        duplicate.wall?.nx===note.wall?.nx&&duplicate.wall?.nz===note.wall?.nz&&(!note.wall||duplicate.y===note.y);
      return same?Response.json({note:duplicate,remaining:limit-slots.length}):Response.json({error:'This note has already been pinned.'},{status:409});
    }
    if(slots.length>=limit)return Response.json({remaining:0,error:'You’ve pinned all 3 notes for this session.'},{status:429});
    const slot=[1,2,3].find(i=>!slots.some(b=>b.pathname===slotPath(key,i)))!;
    const pathname=slotPath(key,slot);
    await put(`memories/v1/${note.area}/s-${key}-${slot}.json`,'{}',{...privateFiles,token:token(),allowOverwrite:true});
    try{
      await put(pathname,JSON.stringify(note),{...privateFiles,token:token(),allowOverwrite:false});
      return Response.json({note,remaining:limit-slots.length-1},{status:201});
    }catch(err){
      // Retry only if a concurrent post or an interrupted success took this slot.
      if(!(await occupied(key)).some(b=>b.pathname===pathname))throw err;
    }
  }
  throw Error('Session is busy');
}

export async function readPostedNote(entry:{url:string,pathname:string},area:string){
  const pointer=entry.pathname.split('/').pop()?.match(/^s-([a-f0-9]{64})-([123])\.json$/);
  const url=pointer?new URL('/'+slotPath(pointer[1],Number(pointer[2])),entry.url).href:entry.url;
  const file=await get(url,{access:'private',token:token()});
  if(file?.statusCode!==200)return null;
  const note=await new Response(file.stream).json();
  return note.area===area?note:null;
}
