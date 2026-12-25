/**
 * What the two ball games share: a flick on the scene, a small score display, and sliders and keys
 * for anyone who would rather not flick.
 */
const shots=5;

/** Turn the traced points of a flick into a direction, a speed and a bend. Null when it was not one. */
export function readFlick(points,height){
 if(points.length<2)return null;
 const first=points[0],last=points.at(-1),dx=last.x-first.x,dy=first.y-last.y,length=Math.hypot(dx,dy);
 if(dy<height*.05||length<24)return null;
 // Only the end counts towards the speed, so a slow start does not spoil a quick release.
 const recent=points.find(p=>last.t-p.t<=160)??first,from=recent===last?points.at(-2):recent;
 const speed=Math.hypot(last.x-from.x,last.y-from.y)/height/Math.max(.016,(last.t-from.t)/1000);
 let bend=0;
 for(const p of points){const off=((p.x-first.x)*dy+(p.y-first.y)*dx)/length;if(Math.abs(off)>Math.abs(bend))bend=off;}
 return {dx,dy,speed,bend:bend/length};
}

export function createFlickGame({canvas,audio,title,className='',hint,touchHint,sliders,shootLabel,againLabel='Play again',bestKey,bestLabel,verdict,onAim,onTrace,onFlick,onShoot,onExit}){
 const events=new AbortController(),on=(target,type,run,options)=>target.addEventListener(type,run,{signal:events.signal,...options});
 const panel=document.createElement('section');panel.className=('penalty-panel '+className).trim();panel.hidden=true;panel.setAttribute('aria-label',title);
 panel.innerHTML=`<header><strong>${title}</strong><button class="penalty-exit" type="button">Exit<span class="key-hint"> · Esc</span></button></header>
 <div class="shot-board"><span class="shot-pips" aria-hidden="true">${'<i></i>'.repeat(shots)}</span><p class="penalty-score" aria-live="polite"></p></div>
 <p class="shot-hint"></p>
 <p class="shot-call" aria-hidden="true"></p><svg class="shot-trace" aria-hidden="true"><path/></svg>
 <div class="shot-foot"><h2 class="shot-verdict" aria-live="polite" hidden></h2><p class="shot-hint shot-best" hidden></p><button class="shot-again" type="button" hidden>${againLabel}</button>
 <details class="shot-sliders"><summary>Use sliders</summary><div class="penalty-ranges">${sliders.map(s=>`<label>${s.label} <output></output><input aria-label="${s.name}" type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${s.value}"></label>`).join('')}</div><button class="penalty-shoot" type="button">${shootLabel}</button></details></div>`;
 document.body.append(panel);
 const get=s=>panel.querySelector(s),ranges=[...panel.querySelectorAll('input')],outputs=[...panel.querySelectorAll('output')],pips=[...panel.querySelectorAll('.shot-pips i')];
 const shoot=get('.penalty-shoot'),again=get('.shot-again'),call=get('.shot-call'),trace=get('.shot-trace path'),hintLine=get('.shot-hint'),bestLine=get('.shot-best'),verdictLine=get('.shot-verdict');
 let state={phase:'ready'},pointer=null,points=[],best=0;
 try{best=Number(localStorage.getItem(bestKey))||0;}catch{/* Storage is optional. */}
 const values=()=>ranges.map(input=>Number(input.value)),free=()=>['ready','result'].includes(state.phase);
 const show=()=>ranges.forEach((input,i)=>{outputs[i].textContent=sliders[i].format(Number(input.value));});
 const aim=()=>{show();onAim(...values());};
 function set(list){list.forEach((value,i)=>{ranges[i].value=value;});show();}
 const touch=matchMedia('(pointer: coarse)').matches;hintLine.textContent=touch?touchHint:hint;
 const drop=()=>{pointer=null;points=[];trace.removeAttribute('d');};
 on(canvas,'pointerdown',event=>{
  if(panel.hidden||pointer!==null||event.button>0||!free())return;
  event.preventDefault();pointer=event.pointerId;points=[{x:event.clientX,y:event.clientY,t:event.timeStamp}];
  try{canvas.setPointerCapture(pointer);}catch{/* The pointer may already have gone. */}
 });
 on(canvas,'pointermove',event=>{
  if(event.pointerId!==pointer)return;
  for(const e of event.getCoalescedEvents?.().length?event.getCoalescedEvents():[event])points.push({x:e.clientX,y:e.clientY,t:e.timeStamp});
  trace.setAttribute('d','M'+points.map(p=>p.x.toFixed(1)+' '+p.y.toFixed(1)).join('L'));
  const flick=readFlick(points,canvas.clientHeight);if(flick)onTrace(flick);
 });
 on(canvas,'pointerup',event=>{
  if(event.pointerId!==pointer)return;
  points.push({x:event.clientX,y:event.clientY,t:event.timeStamp});const flick=readFlick(points,canvas.clientHeight);drop();
  if(flick&&free())onFlick(flick);else aim();
 });
 on(canvas,'pointercancel',event=>{if(event.pointerId===pointer){drop();aim();}});
 for(const input of ranges)on(input,'input',aim);
 on(shoot,'click',onShoot);on(again,'click',onShoot);on(get('.penalty-exit'),'click',onExit);
 return {panel,set,aim,
  open(){panel.hidden=false;audio?.game(get('header'));canvas.focus({preventScroll:true});aim();},
  close(){drop();panel.hidden=true;audio?.game(null);},
  /** Show a controller's state. `score` is its running total and `text` says it in words. */
  update(next,score,text){
   const before=state.phase;state=next;
   get('.penalty-score').textContent=text;pips.forEach((pip,i)=>{pip.className=i in state.results?state.results[i]?'in':'out':'';});
   const finished=state.phase==='finished',flying=state.phase==='flying';
   const former=best;if(finished&&before!=='finished'&&score>best){best=score;try{localStorage.setItem(bestKey,String(best));}catch{/* Storage is optional. */}}
   if(state.phase!==before){
    call.classList.remove('shown');
    if(state.call&&!flying){call.textContent=state.call;call.dataset.good=state.results.at(-1)?'on':'';void call.offsetWidth;call.classList.add('shown');}
   }
   bestLine.hidden=verdictLine.hidden=!finished;
   if(finished&&before!=='finished'){verdictLine.textContent=verdict(score);bestLine.textContent=bestLabel(score,best,former);}
   // The advice returns once after the first try, when the result has faded.
   hintLine.classList.toggle('quiet',flying||state.shots>1);hintLine.classList.toggle('late',state.phase==='result');
   again.hidden=!finished;shoot.disabled=flying;shoot.textContent=finished?againLabel:flying?'Ball in flight…':shootLabel;for(const input of ranges)input.disabled=flying;
  },
  /** Arrow keys nudge the aim and Space plays, wherever the focus is, except in a control that needs them. */
  key(event){
   if(event.target?.closest?.('button,input,summary'))return false;
   if(event.code==='Space'){if(!event.repeat)onShoot();return true;}
   const step={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[1,1],ArrowDown:[1,-1]}[event.code];
   if(!step||!free())return false;
   const input=ranges[step[0]];input.value=Number(input.value)+step[1]*Number(input.step)*2;aim();return true;
  },
  dispose(){events.abort();panel.remove();}};
}

/** Let a loose ball fall, bounce and roll. Units are metres and seconds. */
export function rollBall(p,v,dt,floor,bounce=.55){
 for(let left=Math.min(dt,.1);left>0;left-=1/120){
  const step=Math.min(left,1/120);v.y-=9.81*step;p.addScaledVector(v,step);
  if(p.y<floor){p.y=floor;v.y=Math.abs(v.y)<.5?0:-v.y*bounce;v.x*=.86;v.z*=.86;}
 }
}
