/**
 * A chalkboard that is really wiped. Chalk lives in a bitmap; the felt duster drags a little
 * of it along, lifts the rest over a few passes and leaves a dusty film behind.
 */
const chalkFont='Chalkduster,"Bradley Hand","Segoe Print","Chalkboard SE","Comic Sans MS",cursive';
const felt={width:92,height:38},spacing=5,cleanShare=.3;

export function installChalkboard({board,rows,heading,farewell,duster,signal,onRow,onClean}){
 const on=(target,type,fn)=>target.addEventListener(type,fn,{signal});
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 const [film,chalk,air]=['film','chalk','air'].map(name=>{const c=document.createElement('canvas');c.className='chalk-layer chalk-'+name;c.setAttribute('aria-hidden','true');board.append(c);return c;});
 board.append(duster);
 const f=film.getContext('2d'),c=chalk.getContext('2d',{willReadFrequently:true}),d=air.getContext('2d');
 let width=0,height=0,ratio=1,lines=[],pointer=null,last=null,travel=0,raf=0,previous=0,sweep=null,writing=null,specks=[],checked=0,message=null;
 let seed=11;const random=()=>{seed=seed*16807%2147483647;return seed/2147483647;};

 function grain(size,paint){const g=document.createElement('canvas');g.width=size[0];g.height=size[1];paint(g.getContext('2d'),...size);return g;}
 /** Felt touches the board unevenly, which leaves fine streaks along the stroke. */
 const lift=grain([felt.width,felt.height],(g,w,h)=>{
  for(let y=0;y<h;y++)for(let x=0;x<w;x+=2){
   const edge=Math.min(1,(Math.min(x,w-x)+1)/7)*Math.min(1,(Math.min(y,h-y)+1)/5);
   g.fillStyle=`rgba(0,0,0,${(.05+.1*Math.abs(Math.sin(y*2.7)*Math.sin(x*.9))+.035*random())*edge})`;g.fillRect(x,y,2,1);
  }
 });
 const powder=grain([felt.width,felt.height],(g,w,h)=>{
  for(let y=0;y<h;y++)for(let x=0;x<w;x+=2){
   const edge=Math.min(1,(Math.min(x,w-x)+1)/14)*Math.min(1,(Math.min(y,h-y)+1)/9);
   g.fillStyle=`rgba(222,230,214,${.006*edge*(.35+random())})`;g.fillRect(x,y,2,1);
  }
 });

 function write(g,text,x,y,size,tilt=0){
  g.save();g.translate(x,y);g.rotate(tilt);g.font=size+'px '+chalkFont;g.textBaseline='middle';g.fillStyle='#f1f2e6';
  g.fillText(text,0,0);g.globalAlpha=.35;g.fillText(text,.6,.5);
  // The board's tooth breaks up the stroke.
  const w=g.measureText(text).width;g.globalAlpha=1;g.globalCompositeOperation='destination-out';
  for(let i=0;i<w*size*.09;i++){g.globalAlpha=.25+random()*.6;g.fillRect(random()*w,(random()-.5)*size*1.3,.5+random()*1.3,.5+random()*.8);}
  g.restore();
 }
 const box=node=>{const r=node.getBoundingClientRect(),b=board.getBoundingClientRect();return {x:r.left-b.left-board.clientLeft,y:r.top-b.top-board.clientTop,w:r.width,h:r.height};};
 function amount(line){
  const {x,y,w,h}=line.area,data=c.getImageData(Math.max(0,x*ratio),y*ratio,Math.max(1,w*ratio),Math.max(1,h*ratio)).data;
  let sum=0;for(let i=3;i<data.length;i+=16)sum+=data[i];return sum;
 }
 function size(){
  width=board.clientWidth;height=board.clientHeight;ratio=Math.min(2,devicePixelRatio||1);
  for(const layer of [film,chalk,air]){layer.width=width*ratio;layer.height=height*ratio;layer.getContext('2d').setTransform(ratio,0,0,ratio,0,0);}
  // Yesterday's lessons never wash out completely.
  f.lineCap='round';
  for(let i=0;i<16;i++){
   const y=random()*height,x=random()*width*.7;f.strokeStyle=`rgba(222,230,214,${.012+random()*.025})`;f.lineWidth=16+random()*30;
   f.beginPath();f.moveTo(x,y);f.quadraticCurveTo(x+90,y-24+random()*48,x+130+random()*160,y+random()*18);f.stroke();
  }
 }
 function draw(){
  if(!board.clientWidth)return;
  size();lines=[];seed=11;
  if(message){show(message,1);park();return;}
  const h=box(heading);write(c,heading.textContent,h.x,h.y+h.h/2,24,-.012);
  c.strokeStyle='rgba(241,242,230,.55)';c.lineWidth=1.6;c.beginPath();c.moveTo(h.x,h.y+h.h+3);c.quadraticCurveTo(h.x+60,h.y+h.h+1,h.x+142,h.y+h.h+4);c.stroke();
  rows.forEach((row,i)=>{
   const [day,job]=row.children,a=box(day),b=box(job);
   if(row.disabled)return;
   write(c,day.textContent,a.x,a.y+a.h/2,17,.01);write(c,job.textContent,b.x,b.y+b.h/2,21,[.008,-.01,.006][i%3]);
   c.font='21px '+chalkFont;
   const line={row,area:{x:a.x-2,y:Math.min(a.y,b.y)-5,w:Math.min(width-a.x,b.x-a.x+c.measureText(job.textContent).width+6),h:Math.max(a.h,b.h)+10}};
   line.full=amount(line);lines.push(line);
  });
  park();
 }
 function park(){duster.classList.add('resting');duster.style.transform=`translate(${width-felt.width-26}px,${height-12}px)`;}
 function hold(x,y,angle=0){duster.classList.remove('resting');duster.style.transform=`translate(${x-felt.width/2}px,${y-felt.height/2}px) rotate(${angle}rad)`;}

 function stamp(x,y,dx,dy){
  const w=felt.width,h=felt.height,left=x-w/2,top=y-h/2;
  // Smear first: a trace of the chalk under the felt moves with it.
  c.globalAlpha=.16;c.drawImage(chalk,(left-dx)*ratio,(top-dy)*ratio,w*ratio,h*ratio,left,top,w,h);c.globalAlpha=1;
  c.globalCompositeOperation='destination-out';c.drawImage(lift,left,top);c.drawImage(lift,left,top);c.globalCompositeOperation='source-over';
  f.globalCompositeOperation='destination-out';f.globalAlpha=.3;f.drawImage(lift,left,top);f.globalAlpha=1;f.globalCompositeOperation='source-over';f.drawImage(powder,left,top);
 }
 function rub(x,y){
  if(!last){last={x,y};return;}
  const dx=x-last.x,dy=y-last.y,length=Math.hypot(dx,dy);
  if(length<spacing)return;
  const steps=Math.floor(length/spacing),ux=dx/length*spacing,uy=dy/length*spacing;
  for(let i=0;i<steps;i++){last.x+=ux;last.y+=uy;stamp(last.x,last.y,ux,uy);}
  travel+=length;
  if(!still.matches)for(let i=0;i<Math.min(5,length/9)&&specks.length<90;i++)specks.push({x:x+(random()-.5)*felt.width,y:y+felt.height*.45,vx:(random()-.5)*16,vy:12+random()*26,r:.5+random()*1.1,life:.7+random()*.8});
 }
 function judge(){
  for(const line of [...lines])if(amount(line)<line.full*cleanShare)finish(line);
 }
 function finish(line){
  lines=lines.filter(l=>l!==line);line.row.disabled=true;onRow(line.row);
  if(lines.length||message)return;
  message=[...farewell.childNodes].map(n=>n.textContent.trim()).filter(Boolean);
  // Let go of the duster so the next stroke does not wipe the message as it appears.
  if(pointer){if(board.hasPointerCapture(pointer.id))board.releasePointerCapture(pointer.id);pointer=null;last=null;park();}
  onClean();
  // Leftover ghosts fade a little so the message stays readable.
  c.globalCompositeOperation='destination-out';c.fillStyle='rgba(0,0,0,.72)';c.fillRect(0,0,width,height);c.globalCompositeOperation='source-over';
  if(still.matches)show(message,1);else writing={time:-.35,art:lettering(message),drawn:0};
  wake();
 }
 function lettering(text){
  const art=document.createElement('canvas');art.width=width*ratio;art.height=height*ratio;const g=art.getContext('2d');g.scale(ratio,ratio);
  let size=27;g.font=size+'px '+chalkFont;const room=width-56,longest=Math.max(...text.map(t=>g.measureText(t).width));size=Math.min(size,size*room/longest);
  text.forEach((line,i)=>write(g,line,30+i*8,height*.4+i*size*1.75,i?size*.86:size,-.03));return art;
 }
 function show(text){c.drawImage(lettering(text),0,0,width,height);}
 /** Reveal the message left to right, one line at a time, as if it were being written. */
 function scribe(dt){
  writing.time+=dt;const t=Math.min(2,Math.max(0,writing.time/.95)),line=Math.min(1,Math.floor(t)),split=height*.51;
  for(let i=0;i<=line;i++){
   const to=(i<line||t>=2?1:t-line)*width,from=writing.at?.[i]??0;if(to<=from)continue;
   const y=i?split:0,h=i?height-split:split;c.drawImage(writing.art,from*ratio,y*ratio,(to-from)*ratio,h*ratio,from,y,to-from,h);
   (writing.at??=[0,0])[i]=to;
  }
  if(t>=2)writing=null;
 }
 function wake(){if(!raf&&!signal.aborted){previous=performance.now();raf=requestAnimationFrame(tick);}}
 function tick(now){
  raf=0;if(signal.aborted)return;const dt=Math.min(.05,(now-previous)/1000);previous=now;
  if(sweep){
   sweep.time+=dt;const {area}=sweep.line,t=Math.min(1,sweep.time/sweep.span),leg=t*3,k=Math.floor(leg)%2?1-leg%1:leg%1,x=area.x+area.w*(t===1?1:k),y=area.y+area.h/2+Math.sin(t*19)*5;
   hold(x,y,Math.sin(t*19)*.08);rub(x,y);
   if(t===1){const {line}=sweep;sweep=null;last=null;if(lines.includes(line))finish(line);if(!pointer)park();}
  }
  if(writing)scribe(dt);
  d.clearRect(0,0,width,height);
  specks=specks.filter(p=>(p.life-=dt)>0&&p.y<height);
  for(const p of specks){p.vy+=70*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;d.fillStyle=`rgba(236,240,226,${Math.min(.75,p.life)})`;d.beginPath();d.arc(p.x,p.y,p.r,0,7);d.fill();}
  if(sweep||writing||specks.length)raf=requestAnimationFrame(tick);
 }
 /** A tap, Enter or a screen reader wipes one whole line. */
 function wipe(row){
  const line=lines.find(l=>l.row===row);if(!line||sweep)return;
  last=null;sweep={line,time:0,span:still.matches?.05:.75};wake();
 }
 const at=event=>{const b=board.getBoundingClientRect();return [event.clientX-b.left-board.clientLeft,event.clientY-b.top-board.clientTop];};
 on(board,'pointerdown',event=>{
  if(!event.isPrimary||event.button!==0||sweep||writing)return;
  board.setPointerCapture(event.pointerId);const [x,y]=at(event);
  pointer={id:event.pointerId,row:event.target.closest('button')};last={x,y};travel=0;hold(x,y);
 });
 on(board,'pointermove',event=>{
  if(event.pointerId!==pointer?.id)return;
  for(const step of event.getCoalescedEvents?.().length?event.getCoalescedEvents():[event]){const [x,y]=at(step);const tilt=last?Math.max(-.22,Math.min(.22,(y-last.y)*.02)):0;hold(x,y,tilt);rub(x,y);}
  wake();if(event.timeStamp-checked>140){checked=event.timeStamp;judge();}
 });
 const release=event=>{
  if(event.pointerId!==pointer?.id)return;
  const {row}=pointer;pointer=null;last=null;
  if(event.type==='pointerup'&&travel<8&&row)wipe(row);else{judge();park();}
 };
 on(board,'pointerup',release);on(board,'pointercancel',release);
 on(board,'click',event=>{const row=event.target.closest('button');if(row)wipe(row);});
 const observer=new ResizeObserver(()=>{if(board.clientWidth&&(board.clientWidth!==width||board.clientHeight!==height)){sweep=writing=null;draw();}});observer.observe(board);
 signal.addEventListener('abort',()=>{cancelAnimationFrame(raf);observer.disconnect();},{once:true});
 return {reset(){sweep=writing=message=null;specks=[];for(const row of rows)row.disabled=false;draw();}};
}
