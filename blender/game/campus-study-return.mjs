// Carry this visitor's camera in a local URL fragment. Standalone study URLs
// still work with their ordinary campus link, including when storage is blocked.
export function readStudyPose(hash){
 const params=new URLSearchParams(hash.replace(/^#/,''));
 const values=params.get('pose')?.split(',');
 const place=params.get('place'),mode=params.get('mode');
 if(!place||!['walk','orbit'].includes(mode)||values?.length!==6||
    !values.every(v=>v.trim()!==''&&Number.isFinite(Number(v))&&Math.abs(Number(v))<=15000))return null;
 const coordinates=values.map(Number);
 const eye=coordinates.slice(0,3),target=coordinates.slice(3);
 if(Math.hypot(...eye.map((v,i)=>v-target[i]))<.005)return null;
 return {place,walking:mode==='walk',eye,target};
}

export function studyPoseHash(place,walking,eye,target){
 return '#'+new URLSearchParams({place,mode:walking?'walk':'orbit',pose:[...eye,...target].map(n=>n.toFixed(4)).join(',')});
}

export function setStudyReturnLink(anchor){
 if(!readStudyPose(location.hash))return;
 anchor.hash=location.hash;
 anchor.textContent='← Back to your campus spot';
 anchor.addEventListener('click',event=>{
  if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  const navigation=window.navigation;
  if(!navigation?.canGoBack||!navigation.currentEntry)return;
  const previous=navigation.entries()[navigation.currentEntry.index-1];
  if(!previous?.url||previous.getState()?.studyDeparture!==anchor.hash)return;
  const campus=new URL(anchor.href),source=new URL(previous.url);
  if(source.origin!==campus.origin||source.pathname!==campus.pathname)return;
  event.preventDefault();
  const {committed,finished}=navigation.back();
  void Promise.all([committed,finished]).catch(error=>{
   if(error.name!=='AbortError')location.assign(anchor.href);
  });
 });
}
