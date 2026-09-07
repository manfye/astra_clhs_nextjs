import * as THREE from 'three';
import {workshop} from './interiors';
import {frontageColumns,frontClassrooms} from './site-layout';
/** Interpreted from the user's front-on photographs, not surveyed dimensions. */
export function makeFrontage(){
 const root=new THREE.Group();root.name='Photo-inspired three-level front corridors';const {box,mesh,text}=workshop(root);
 const plaster='#eeeadd',trim='#faf5e8',shade='#d2ccba';
 // Genuine open volumes between recessed teaching wall and outer colonnade.
 for(const [left,right] of [[-54,-13],[27,66]]){
  const width=right-left,cx=(left+right)/2;
  for(let level=0;level<3;level++){
   const floor=.4+level*3.8;
   box(width,.2,5,cx,floor,-104.8,shade);
   box(width,.2,5.3,cx,floor+3.65,-104.85,trim);
   box(width,.38,.42,cx,floor+3.4,-107.25,plaster);
   if(level>0){box(width,1.03,.24,cx,floor+.56,-107.22,plaster);box(width,.09,.37,cx,floor+1.12,-107.22,trim);}
   for(let x=left+2.2;x<right-1;x+=4.6){
    // Windows and timber louvres sit more than four metres behind the outer face.
    box(2.4,1.7,.11,x,floor+2.15,-102.4,'#3f5147');
    for(const dx of [-1.2,0,1.2])box(.06,1.8,.17,x+dx,floor+2.15,-102.49,'#bbb9a2');
    for(let y=1.4;y<2.96;y+=.22)box(2.4,.055,.15,x,floor+y,-102.52,'#aaa88e');

   }
   for(const x of frontageColumns.filter(x=>x>=left&&x<=right)){
    box(.48,3.6,.48,x,floor+1.8,-107,trim);box(.66,.15,.66,x,floor+.09,-107,plaster);
    box(.64,.24,.56,x,floor+3.3,-107,plaster);
    if(level===2){box(.28,1,.33,x,12.05,-107.03,trim);}
   }
  }
  // Flat parapet and stepped cornice replace the unsupported pitched front roof.
  box(width,.8,.28,cx,12.22,-107.2,plaster);box(width+.3,.12,.55,cx,12.65,-107.2,trim);
  for(const x of [left+.35,right-.35]){box(.1,11.4,.12,x,6,-106.8,'#b8b6a5');}
 }

 // Each ground-floor bay is a separate furnished room, entered from the corridor.
 for(const [i,{x,doorX}] of frontClassrooms.entries()){
  box(4.6,.16,9.6,x,.42,-97.5,'#c8c5b3');
  box(4.6,.18,9.6,x,4.12,-97.5,plaster);
  box(3.55,3.6,.15,x-.475,2.2,-102.3,plaster);
  box(1.05,.85,.18,doorX,3.6,-102.3,plaster);
  for(const side of [-1,1])box(.15,3.6,9.6,x+side*2.3,2.2,-97.5,plaster);
  box(4.6,3.6,.15,x,2.2,-92.7,plaster);
  box(.08,2.65,.9,x+2.12,1.83,-101.75,'#8b8067');
  const sign=text(i===9?'DISCIPLINE ROOM':'CLASSROOM '+String(i+1).padStart(2,'0'),i===9?1.85:1.45,.32,doorX,3.36,-102.43,'#eee9d7','#35503d');sign.rotation.y=Math.PI;
  if(i===9){
   // Interpretive office furnishings; the room identity was supplied by the user.
   box(2,.09,.85,x,1.2,-96.5,'#897759');
   for(const dx of [-.85,.85])box(.14,.75,.75,x+dx,.8,-96.5,'#605e4c');
   box(.6,.55,.7,x-.6,.8,-96.5,'#77745d');
   box(.58,.06,.52,x,.9,-95.5,'#3c5147');box(.58,.65,.08,x,1.23,-95.22,'#3c5147');
   for(const dx of [-.27,.27])box(.05,.45,.4,x+dx,.65,-95.5,'#424c43');
   for(const dx of [-.6,.6]){
    box(.48,.06,.48,x+dx,.88,-98,'#486154');
    box(.48,.45,.07,x+dx,1.1,-98.22,'#486154');
    for(const leg of [-.19,.19])box(.04,.44,.38,x+dx+leg,.65,-98,'#424c43');
   }
   box(.85,2.1,.55,x-1.55,1.5,-93.15,'#999f91');
   for(const y of [.9,1.45,2]){box(.76,.025,.04,x-1.55,y,-93.45,'#6a7768');box(.17,.04,.05,x-1.55,y+.2,-93.48,'#d6d4c2');}
   box(1.4,1,.07,x+.65,2.35,-92.85,'#9f8a62');
   for(const dx of [.25,.85])box(.4,.6,.02,x+dx,2.35,-92.9,'#ede9dc');
   const title=text('DISCIPLINE ROOM',2.3,.4,x,3.25,-92.9,'#304c39',plaster);title.rotation.y=Math.PI;
   box(.6,.035,.4,x+.45,1.27,-96.5,'#dad9c9');
   box(.5,.08,1.4,x,3.9,-97.5,'#fff2ce');
   continue;
  }
  box(3.45,1.5,.06,x,2.35,-92.81,'#69725f');box(3.3,1.35,.06,x,2.35,-92.86,'#e9ede2');box(3.4,.08,.1,x,1.65,-92.87,'#666e5f');
  for(const z of [-99.5,-97.5,-95.5])for(const dx of [-.9,.9]){
   box(.95,.06,.6,x+dx,1.17,z,'#596052');
   for(const lx of [-.38,.38])for(const lz of [-.22,.22])box(.04,.72,.04,x+dx+lx,.78,z+lz,'#424c43');
   box(.43,.06,.43,x+dx,.88,z-.65,'#2b8092');
   box(.43,.42,.05,x+dx,1.1,z-.85,'#2b8092');
   for(const lx of [-.17,.17])box(.035,.43,.35,x+dx+lx,.64,z-.65,'#424c43');
  }
  box(1.6,.06,.7,x,1.2,-93.8,'#797662');for(const dx of [-.65,.65])box(.07,.75,.55,x+dx,.8,-93.8,'#515949');
  box(.5,.08,1.4,x,3.9,-97.5,'#fff2ce');
 }
 // Broad Art Deco central frontage; the existing clock tower rises through its centre.
 const center=new THREE.Group();center.position.set(7,0,-105.2);center.rotation.y=Math.PI;root.add(center);const c=workshop(center);
 for(const side of [-1,1])c.box(15.8,11.55,5.3,side*12.1,6.15,0,plaster);
 for(const side of [-1,1])for(const x0 of [6.4,11.6,16.8]){
  const x=side*x0;
  for(const y of [6.05,9.85]){
   c.box(3.65,2.05,.12,x,y,2.72,'#25554a');
   for(const dx of [-1.82,-.6,.6,1.82])c.box(.065,2.1,.2,x+dx,y,2.79,'#203a34');
   for(const dy of [-1.025,0,1.025])c.box(3.7,.065,.2,x,y+dy,2.8,'#203a34');
   c.box(4,.16,.62,x,y-1.13,2.83,trim);
  }
  c.box(3.5,3,.3,x,1.9,2.79,shade);c.box(1.1,2.65,.15,x,1.76,3,'#48564b');
  for(const dx of [-1.95,1.95])c.box(.24,3.6,.5,x+dx,2.2,2.97,trim);
 }
 for(const x of [-20,-14.2,-9,9,14.2,20]){
  c.box(.36,8,.38,x,8.2,2.85,trim);c.box(.64,.18,.5,x,12.25,2.85,trim);
  c.box(.65,3.8,.5,x,2.25,3,plaster);
  for(const dx of [-.2,0,.2])c.box(.04,1,.08,x+dx,.97,3.28,trim);
 }
 for(const side of [-1,1])for(const y of [4.25,8.05,12.1]){c.box(15.8,.22,.65,side*12.1,y,2.93,trim);c.box(15.8,.1,.42,side*12.1,y-.22,2.85,shade);}
 for(const side of [-1,1])c.box(15.8,.75,.28,side*12.1,12.43,2.67,plaster);
 for(const side of [-1,1])for(const y of [12.35,12.58])c.box(15.8,.055,.35,side*12.1,y,2.75,trim);
 // Small air-conditioning units, floodlights and planted entrance pots.
 for(const x of [-17,17]){c.box(.9,.65,.45,x,11.48,2.93,'#bdbeb1');for(let y=11.25;y<11.7;y+=.09)c.box(.7,.035,.03,x,y,3.18,'#767e72');}
 for(const x of [-16,-10,10,16]){c.box(.28,.14,.35,x,7.95,3.5,'#65695e');}
 for(const x of [-16,-12,-8,8,12,16]){c.mesh(new THREE.CylinderGeometry(.38,.25,.55,20),'#a48a6b',x,.65,3.9);c.mesh(new THREE.SphereGeometry(.5,16,14),'#516b36',x,1.4,3.9);}
 // Low, traversable ground promenade; upper slabs remain visual architecture only.
 box(140,.12,8,7,.3,-111.6,'#bdb8a7');
 for(let x=-62;x<77;x+=2.2)box(1.1,.1,.28,x,.36,-115.6,Math.round((x+62)/2.2)%2?'#545443':'#c9ac50');
 return root;
}
