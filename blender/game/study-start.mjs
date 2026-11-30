import {setStudyReturnLink} from './campus-study-return.mjs';

export async function startStudy(load){
 const back=document.querySelector('header>a'),status=document.getElementById('study-status');
 const reset=document.getElementById('reset-study'),retry=document.getElementById('study-retry');
 setStudyReturnLink(back);
 retry.addEventListener('click',()=>location.reload());
 try{
  await load();
  status.hidden=true;reset.disabled=false;
 }catch(error){
  console.warn('Interior view unavailable',error);
  status.firstElementChild.textContent='The 3D room could not open. Check your connection or try a WebGL-enabled browser.';
  retry.hidden=false;
 }
}
